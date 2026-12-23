# Déploiement Kubernetes du control plane

Ces ressources déploient l’API centrale et le microservice IA. PostgreSQL et Redis sont prévus comme
services managés externes ; leurs URLs et secrets sont fournis dans le Secret `securlab-runtime`.
Les secrets, les images publiées et le certificat TLS ne sont volontairement pas versionnés.

Prérequis : cluster avec un CNI qui applique les NetworkPolicy, ingress-nginx, un DNS pour
`api.securlab.example`, un certificat TLS dans `securlab-api-tls`, PostgreSQL accessible depuis le
cluster, et Redis accessible depuis le cluster. Remplace le nom d’hôte de l’Ingress et les tags
d’image avant application.

Construire/publier les images de l’API et de l’assistant avec les versions retenues, puis créer le
namespace et le Secret depuis le gestionnaire de secrets de l’environnement. Le Secret doit contenir
`DATABASE_URL`, `JWT_SECRET_KEY`, `AI_SERVICE_TOKEN`, `LLM_API_KEY` et `REDIS_URL`. La même valeur
`AI_SERVICE_TOKEN` doit être montée dans les deux services. Configure `PLATFORM_SECTOR` dans la
ConfigMap pour configurer le service IA de gestion de stocks multi-secteurs.

Le portail React est exposé sur `app.securlab.example`, l’API reste exposée sur
`api.securlab.example`. Le navigateur utilise le proxy same-origin du portail pour joindre l’API.
Le certificat TLS doit couvrir les deux noms DNS.

Exécuter les migrations avant les Deployments :

```bash
kubectl apply -f namespace.yaml
kubectl apply -f configmap.yaml
# Créer securlab-runtime avec votre gestionnaire de secrets.
kubectl apply -f migration-job.yaml
kubectl -n securlab-control wait --for=condition=complete job/securlab-api-migrate-v1 --timeout=180s
kubectl apply -k .
```

Pour une nouvelle migration, publie d’abord l’image API correspondante, change le suffixe de nom du
Job dans `migration-job.yaml`, puis exécute le nouveau Job avant de mettre à jour les Deployments.
Les pods de l’API n’exécutent pas eux-mêmes `alembic upgrade`, ce qui évite les migrations concurrentes
au démarrage des réplicas.

Le compte de service des workloads ne reçoit aucun droit Kubernetes. Ces manifests couvrent les
services control plane seulement : ils ne créent pas de cluster, d’Ingress Controller, de PostgreSQL,
de Redis managé, ni de labs vulnérables.
