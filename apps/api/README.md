# SecurLab Core API

API centrale FastAPI pour les comptes, le catalogue, les instances de labs, les flags, le score et
l’intégration du mentor IA. Les routes métier sont préfixées par `/api/v1`; Swagger est disponible
sur `/docs` et les probes sur `/healthz` et `/readyz`.

## Démarrage local

À la racine du dépôt, copier `.env.example` vers `.env`, définir `LLM_API_KEY` et démarrer les
services nécessaires :

```bash
docker compose -f docker-compose.dev.yml up --build api ai-assistant db redis
```

Le schéma est créé automatiquement seulement avec `APP_ENV=development`. L’API écoute sur
`http://localhost:8000`; l’assistant IA reste accessible au backend par le réseau Compose. Pour
développer l’API directement :

```bash
cd apps/api
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
export DATABASE_URL='sqlite+aiosqlite:///./securlab.db'
export JWT_SECRET_KEY='local-dev-jwt-secret-change-this-before-deploying'
export FLAG_SECRET_KEY='local-dev-flag-secret-change-this-before-deploying'
uvicorn app.main:app --reload --port 8000
```

En développement sans cluster, `LAB_ORCHESTRATOR=mock` permet de tester le cycle d’état et renvoie
une URL fictive. Il ne lance aucune application vulnérable. Laisse `disabled` si tu veux que tout
démarrage échoue explicitement tant qu’aucun orchestrateur réel n’est prêt.

Pour créer le premier administrateur après le démarrage local :

```bash
docker compose -f docker-compose.dev.yml exec api python -m app.cli create-admin
```

## Routes

| Méthode | Route | Accès | Fonction |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public | Créer un compte |
| `POST` | `/api/v1/auth/login` | Public | Émettre un JWT access de 30 minutes |
| `POST` | `/api/v1/auth/verify-email` | Public | Vérifier un compte par token |
| `GET` | `/api/v1/auth/verify-email?token=…` | Public | Lien de vérification envoyé par email |
| `POST` | `/api/v1/auth/resend-verification` | Public | Renvoyer le lien sans révéler l’existence du compte |
| `GET` | `/api/v1/users/me` | JWT | Profil du compte |
| `PATCH` | `/api/v1/users/me` | JWT | Pays et biographie |
| `GET` | `/api/v1/users/me/solves` | JWT | Historique des labs résolus |
| `GET` | `/api/v1/labs` | Public | Catalogue publié, filtres catégorie/difficulté/recherche |
| `GET` | `/api/v1/labs/{lab_id}` | Public | Fiche publique d’un lab |
| `POST` | `/api/v1/labs/{lab_id}/start` | JWT | Créer une instance, flag dynamique et URL |
| `POST` | `/api/v1/labs/{lab_id}/stop` | JWT propriétaire | Arrêter l’instance active |
| `POST` | `/api/v1/flags/submit` | JWT propriétaire | Valider le flag et attribuer les points une fois |
| `GET` | `/api/v1/scoreboard` | Public | Classement global |
| `POST` | `/api/v1/ai/hint` | JWT propriétaire | Proxy mentor, sans transmettre le flag |
| `GET` | `/api/v1/users/me/recommendations` | JWT | Prochains labs adaptatifs |
| `GET/PUT` | `/api/v1/admin/labs[/{lab_id}]` | Admin JWT | Consulter/créer/mettre à jour les labs |
| `PATCH` | `/api/v1/admin/users/{user_id}/plan` | Admin JWT | Gérer les offres `free`/`premium` |

L’API de recommandation charge elle-même les labs publiés et les résolutions, puis transmet ces seules
données au microservice IA. Les hints sont autorisés uniquement pour une instance active appartenant
à l’appelant. Le statut premium est lu depuis le compte, jamais depuis le corps de la requête.

## Publication d’un lab

L’administrateur peut créer ou modifier une fiche via `PUT /api/v1/admin/labs/{lab_id}`. Le JSON
contient `id`, `title`, `description`, `category`, `difficulty`, `points`, `estimated_minutes`,
`image`, `objectives`, `prerequisites` et `published`. Les labs publiés doivent référencer une image
de conteneur qui écoute sur le port `8080` et lit le flag dans `SECURLAB_FLAG`.

## Calcul des points

Pour un lab de valeur `P`, le backend calcule :

```text
points = max(1, round(P × max(0.5, 1 − 0.1 × min(indices_utilisés, 5)) × (1 + bonus_rapidité)))
bonus_rapidité ∈ [0, 0.10]
```

La contrainte unique `(user_id, lab_id)` empêche le double crédit, y compris si deux soumissions
arrivent en parallèle. Les indices sont comptés par le backend après un appel accepté au mentor.

## Sécurité et exploitation

- Les mots de passe sont hachés avec Argon2 via `pwdlib`; le JWT est signé et expire après 30 minutes.
- Les secrets `JWT_SECRET_KEY` et `FLAG_SECRET_KEY` doivent être distincts et comporter au moins
  32 caractères en production. Les flags sont aléatoires par instance; seule leur empreinte SHA-256
  est stockée. Le flag brut est envoyé uniquement à l’orchestrateur.
- L’URL de lab est un secret de capacité avec 122 bits d’aléa et n’est renvoyée qu’au propriétaire.
  L’accès HTTP au lab n’est pas encore lié à une session de compte : une personne à qui l’URL est
  partagée peut l’utiliser jusqu’à expiration. Il faut un proxy d’autorisation lié à l’identité pour
  satisfaire une exigence d’accès strictement attachée au compte.
- Les soumissions de flag sont limitées à 10 par minute et par instance. Seule l’empreinte du flag
  soumis est journalisée; le flag brut n’est pas conservé.
- Les ressources API et PostgreSQL sont liées à localhost dans Compose. Le navigateur ne reçoit pas
  le jeton interservice IA. CORS n’autorise que l’origine configurée.
- Le rate limit local est par IP et par processus. En production, `REDIS_URL` est requis pour le
  compteur partagé; Redis doit lui-même être isolé et authentifié.
- La production exige email verification SMTP, Redis et l’adaptateur Kubernetes. Aucun secret ne
  doit être versionné. Elle exige aussi PostgreSQL/asyncpg, des origines CORS de production et un
  domaine public pour les labs.
- Utiliser `alembic upgrade head` avant le déploiement production. `create_all` n’est actif qu’en
  développement.

### Kubernetes

Définir `LAB_ORCHESTRATOR=kubernetes`, `LAB_DOMAIN`, `INGRESS_NAMESPACE` et
`LAB_TLS_CLUSTER_ISSUER`. Installer un ingress-nginx, cert-manager avec le ClusterIssuer indiqué,
et un CNI qui applique les NetworkPolicy. Appliquer [../infra/kubernetes/api-rbac.yaml](../../infra/kubernetes/api-rbac.yaml)
dans le namespace du backend et exécuter le backend avec le ServiceAccount `securlab-api`.

L’orchestrateur utilise un namespace par utilisateur, un `ResourceQuota`, un pod non-root avec
seccomp, capabilities supprimées, système de fichiers en lecture seule, limites CPU/mémoire et une
NetworkPolicy qui n’autorise que l’ingress controller sur le port 8080 et bloque tout egress.
Un worker API arrête les instances arrivées à expiration et réessaie le nettoyage après une erreur.
Les namespaces restent après l’arrêt d’un lab ; un job de nettoyage des namespaces inactifs devra
être activé dans l’exploitation du cluster.

L’image de lab doit fonctionner avec UID/GID 10001, filesystem racine read-only et sans privilège.
La vulnérabilité pédagogique ne doit pas exiger un accès réseau sortant. L’API n’accepte jamais une
image fournie par l’utilisateur : seules les fiches créées par un administrateur peuvent définir une
image.

## Périmètre MVP et suites

L’authentification email/mot de passe, vérification email, catalogue, instances, flag, points,
classements global/hebdomadaire/mensuel/par pays, historique de résolution et intégration IA sont
présents. OAuth, 2FA et réinitialisation de mot de passe restent à ajouter. Les services et le RBAC
Kubernetes doivent être validés sur le cluster cible avant un usage réel ; l’adaptateur `mock` ne
lance aucun lab et n’est jamais acceptable en production.
