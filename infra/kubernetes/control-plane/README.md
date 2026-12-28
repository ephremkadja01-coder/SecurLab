# Déploiement Kubernetes du control plane

Ces ressources déploient l’API centrale et le microservice IA. PostgreSQL et Redis sont prévus comme
services managés externes ; leurs URLs et secrets sont fournis dans le Secret `securlab-runtime`.
Les secrets, les images publiées et le certificat TLS ne sont volontairement pas versionnés.

Prérequis : cluster avec un CNI qui applique les NetworkPolicy, ingress-nginx, un DNS pour
`api.securlab.example`, un certificat TLS dans `securlab-api-tls`, PostgreSQL accessible depuis le
cluster, et Redis accessible depuis le cluster. Remplace le nom d’hôte de l’Ingress et les tags
d’image avant application.

Construire/publier les images de l’API et de l’assistant avec les versions retenues, puis créer le
Secret `securlab-runtime` depuis le gestionnaire de secrets de l’environnement. Il doit contenir
`DATABASE_URL`, `JWT_SECRET_KEY`, `FLAG_SECRET_KEY`,
`AI_SERVICE_TOKEN`, `LLM_API_KEY`, `REDIS_URL`, `SMTP_HOST`, `SMTP_USERNAME`, `SMTP_PASSWORD` et
`SMTP_FROM_EMAIL`. Utilise des secrets aléatoires distincts d’au moins 32 caractères pour les clés
JWT et flag. La même valeur `AI_SERVICE_TOKEN` doit être montée dans les deux services. Configure
les domaines de `configmap.yaml` et `CORS_ORIGINS` pour ton environnement avant le déploiement.

Exécuter les migrations avant les Deployments :

```bash
kubectl apply -f infra/kubernetes/control-plane/namespace.yaml
kubectl apply -f infra/kubernetes/control-plane/rbac.yaml
kubectl apply -k infra/kubernetes/labs
# Créer securlab-runtime avec votre gestionnaire de secrets.
kubectl apply -f infra/kubernetes/control-plane/configmap.yaml
kubectl apply -f infra/kubernetes/control-plane/migration-job.yaml
kubectl -n securlab-control wait --for=condition=complete job/securlab-api-migrate-v1 --timeout=180s
kubectl apply -k infra/kubernetes/control-plane
```

Pour une nouvelle migration, publie d’abord l’image API correspondante, change le suffixe de nom du
Job dans `migration-job.yaml`, puis exécute le nouveau Job avant de mettre à jour les Deployments.
Les pods de l’API n’exécutent pas eux-mêmes `alembic upgrade`, ce qui évite les migrations concurrentes
au démarrage des réplicas.

L’API ne peut créer et supprimer que les Deployments, Services et Ingress du namespace `securlab-labs`.
Elle ne peut ni créer de namespaces, ni modifier les NetworkPolicy. Ce namespace refuse par défaut
les connexions entrantes et sortantes; seule l’entrée depuis ingress-nginx vers les pods de lab est
autorisée. Le ResourceQuota de ce namespace fixe une limite globale, et l’API applique en plus les
quotas par utilisateur. Le compte de service du microservice IA n’a aucun droit Kubernetes.

Ces manifests couvrent les services control plane seulement : ils ne créent pas de cluster,
d’Ingress Controller, de PostgreSQL, de Redis managé, ni de labs vulnérables.
