# Core API

FastAPI avec SQLAlchemy synchrone et PostgreSQL. L’API expose l’inscription, la connexion JWT, le
profil et un proxy authentifié vers le mentor IA. Le backend ne démarre pas en créant implicitement
des tables : Compose exécute le service `migrate` avant `api`, et Kubernetes exécute le Job Alembic.

## Local

Copie `.env.example` en `.env`, remplace `JWT_SECRET_KEY` et `AI_SERVICE_TOKEN`, puis ajoute la clé
LLM si tu veux utiliser les indices.

```bash
docker compose -f docker-compose.dev.yml up --build
```

API : `http://localhost:8000/docs`. Le microservice IA n’est pas publié sur un port de l’hôte. Le
frontend n’est pas encore implémenté et n’est donc pas inclus dans le Compose.

Pour lancer l’API seule, configure `DATABASE_URL` et un `JWT_SECRET_KEY` d’au moins 32 caractères,
installe `requirements.txt`, exécute `alembic upgrade head`, puis lance `uvicorn main:app`.

## Configuration de production

Fournis les valeurs via un gestionnaire de secrets : `DATABASE_URL`, `JWT_SECRET_KEY` et
`AI_SERVICE_TOKEN`. Le Secret Kubernetes `securlab-runtime` du dossier control-plane contient ces
clés ainsi que `LLM_API_KEY` et `REDIS_URL`. N’utilise jamais les valeurs locales de `.env.example`.

L’API vérifie le JWT Bearer, hache les mots de passe avec bcrypt et transmet les demandes IA au
service interne avec `AI_SERVICE_TOKEN`. La clé du fournisseur LLM reste exclusivement dans le
microservice IA.
