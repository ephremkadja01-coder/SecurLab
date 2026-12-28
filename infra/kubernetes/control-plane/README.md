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

L’API utilise le compte `securlab-api` pour créer les namespaces utilisateurs et les ressources de
labs. Son ClusterRole agit sur les namespaces du cluster, car Kubernetes RBAC ne permet pas de
restreindre ces ressources dynamiques par label. Déploie cette pile dans un cluster dédié à SecurLab,
pas dans un cluster partagé avec des applications ou secrets d’autres projets. Le compte de service
du microservice IA n’a aucun droit Kubernetes.

Ces manifests couvrent les services control plane seulement : ils ne créent pas de cluster,
d’Ingress Controller, de PostgreSQL, de Redis managé, ni de labs vulnérables.
