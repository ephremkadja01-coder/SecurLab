import asyncio
import time
from dataclasses import dataclass
from uuid import UUID

from fastapi import HTTPException

from app.config import get_settings
from app.models import Lab


@dataclass(frozen=True)
class StartedLab:
    access_url: str


class LabOrchestrator:
    async def start(self, instance_id: UUID, user_id: UUID, lab: Lab, flag: str) -> StartedLab:
        raise NotImplementedError

    async def stop(self, instance_id: UUID, user_id: UUID, lab: Lab) -> None:
        raise NotImplementedError


class DisabledOrchestrator(LabOrchestrator):
    async def start(self, instance_id: UUID, user_id: UUID, lab: Lab, flag: str) -> StartedLab:
        raise HTTPException(status_code=503, detail="Orchestrateur de labs non configuré.")

    async def stop(self, instance_id: UUID, user_id: UUID, lab: Lab) -> None:
        return None


class MockOrchestrator(LabOrchestrator):
    """Development-only adapter; it does not run or isolate a vulnerable target."""

    async def start(self, instance_id: UUID, user_id: UUID, lab: Lab, flag: str) -> StartedLab:
        settings = get_settings()
        return StartedLab(access_url=f"{settings.lab_base_url.rstrip('/')}/{lab.id}?instance={instance_id}")

    async def stop(self, instance_id: UUID, user_id: UUID, lab: Lab) -> None:
        return None


class KubernetesOrchestrator(LabOrchestrator):
    """Creates a restricted lab deployment behind ingress in the user's namespace."""

    def __init__(self) -> None:
        try:
            from kubernetes import client, config
            try:
                config.load_incluster_config()
            except config.ConfigException:
                config.load_kube_config()
            self.core = client.CoreV1Api()
            self.apps = client.AppsV1Api()
            self.networking = client.NetworkingV1Api()
            self.client = client
        except Exception as exc:
            raise RuntimeError("Impossible de charger la configuration Kubernetes.") from exc

    async def start(self, instance_id: UUID, user_id: UUID, lab: Lab, flag: str) -> StartedLab:
        if not lab.image:
            raise HTTPException(status_code=422, detail="Ce lab n'a pas d'image de conteneur configurée.")
        settings = get_settings()
        namespace = settings.k8s_namespace
        name = f"lab-{instance_id.hex}"
        labels = {"app.kubernetes.io/name": "securlab-lab", "securlab.io/instance": instance_id.hex,
                  "securlab.io/user": user_id.hex}
        try:
            await asyncio.to_thread(self._create_resources, namespace, name, labels, lab.image, flag, settings)
            deadline = time.monotonic() + 45
            while time.monotonic() < deadline:
                ready = await asyncio.to_thread(self._deployment_ready, namespace, name)
                if ready:
                    break
                await asyncio.sleep(1)
            else:
                raise HTTPException(status_code=504, detail="Le conteneur du lab n'est pas devenu prêt à temps.")
        except Exception:
            await asyncio.to_thread(self._delete_resources, namespace, name)
            raise
        return StartedLab(access_url=f"https://{name}.{settings.lab_domain}")

    async def stop(self, instance_id: UUID, user_id: UUID, lab: Lab) -> None:
        namespace = get_settings().k8s_namespace
        name = f"lab-{instance_id.hex}"
        await asyncio.to_thread(self._delete_resources, namespace, name)

    def _deployment_ready(self, namespace: str, name: str) -> bool:
        deployment = self.apps.read_namespaced_deployment(name, namespace)
        return bool(deployment.status and (deployment.status.ready_replicas or 0) >= 1)

    def _create_resources(self, namespace, name, labels, image, flag, settings) -> None:
        c = self.client
        container = c.V1Container(
            name="lab", image=image, image_pull_policy="IfNotPresent",
            ports=[c.V1ContainerPort(container_port=8080)],
            env=[c.V1EnvVar(name="SECURLAB_FLAG", value=flag)],
            resources=c.V1ResourceRequirements(
                requests={"cpu": "100m", "memory": "128Mi", "ephemeral-storage": "128Mi"},
                limits={"cpu": "500m", "memory": "512Mi", "ephemeral-storage": "512Mi"}),
            security_context=c.V1SecurityContext(
                run_as_non_root=True, allow_privilege_escalation=False,
                read_only_root_filesystem=True, capabilities=c.V1Capabilities(drop=["ALL"])),
            volume_mounts=[c.V1VolumeMount(name="tmp", mount_path="/tmp")],
        )
        pod_spec = c.V1PodSpec(
            containers=[container], volumes=[c.V1Volume(name="tmp", empty_dir=c.V1EmptyDirVolumeSource())],
            restart_policy="Always", automount_service_account_token=False,
            security_context=c.V1PodSecurityContext(run_as_non_root=True, run_as_user=10001,
                                                    run_as_group=10001, fs_group=10001,
                                                    seccomp_profile=c.V1SeccompProfile(type="RuntimeDefault")),
        )
        deployment = c.V1Deployment(metadata=c.V1ObjectMeta(name=name, labels=labels), spec=c.V1DeploymentSpec(
            replicas=1, selector=c.V1LabelSelector(match_labels=labels),
            template=c.V1PodTemplateSpec(metadata=c.V1ObjectMeta(labels=labels), spec=pod_spec)))
        service = c.V1Service(metadata=c.V1ObjectMeta(name=name, labels=labels), spec=c.V1ServiceSpec(
            type="ClusterIP", selector=labels, ports=[c.V1ServicePort(port=8080, target_port=8080)]))
        host = f"{name}.{settings.lab_domain}"
        tls_secret = f"tls-{name}"
        ingress = c.V1Ingress(metadata=c.V1ObjectMeta(name=name, labels=labels, annotations={
            "cert-manager.io/cluster-issuer": settings.lab_tls_cluster_issuer}), spec=c.V1IngressSpec(
            ingress_class_name="nginx", tls=[c.V1IngressTLS(hosts=[host], secret_name=tls_secret)],
            rules=[c.V1IngressRule(host=host, http=c.V1HTTPIngressRuleValue(
                paths=[c.V1HTTPIngressPath(path="/", path_type="Prefix", backend=c.V1IngressBackend(
                    service=c.V1IngressServiceBackend(name=name, port=c.V1ServiceBackendPort(number=8080))))]))]))
        self.apps.create_namespaced_deployment(namespace, deployment)
        self.core.create_namespaced_service(namespace, service)
        self.networking.create_namespaced_ingress(namespace, ingress)

    def _delete_resources(self, namespace: str, name: str) -> None:
        from kubernetes.client.exceptions import ApiException
        for delete in (
            lambda: self.networking.delete_namespaced_ingress(name, namespace),
            lambda: self.core.delete_namespaced_service(name, namespace),
            lambda: self.apps.delete_namespaced_deployment(name, namespace),
        ):
            try:
                delete()
            except ApiException as exc:
                if exc.status != 404:
                    raise


_kubernetes_orchestrator: KubernetesOrchestrator | None = None


def get_orchestrator() -> LabOrchestrator:
    global _kubernetes_orchestrator
    mode = get_settings().lab_orchestrator
    if mode == "mock":
        return MockOrchestrator()
    if mode == "kubernetes":
        if _kubernetes_orchestrator is None:
            _kubernetes_orchestrator = KubernetesOrchestrator()
        return _kubernetes_orchestrator
    return DisabledOrchestrator()
