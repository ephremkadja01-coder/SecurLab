# API de gestion de stocks

FastAPI, SQLAlchemy et PostgreSQL. Alembic doit appliquer les migrations avant l’API; le service ne
crée pas implicitement les tables au démarrage.

## Routes principales

- `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/users/me`
- `GET/PATCH /api/v1/workspace`
- `GET /api/v1/dashboard`
- `GET/POST /api/v1/products`, `PATCH/DELETE /api/v1/products/{id}`
- `GET /api/v1/movements`, `POST /api/v1/products/{id}/movements`
- `POST /api/v1/ai/hint` (proxy IA optionnel)

Les sorties supérieures au stock disponible sont refusées. Le comptage physique enregistre la quantité
comptée et l’écart calculé. Les mouvements sont append-only; le stock affiché est leur somme. Les
requêtes sont systématiquement limitées à l’espace lié au JWT. Une clé d’idempotence optionnelle
évite de créer deux fois une même opération après une reprise réseau.

## Démarrage

Dans le dépôt, configurer `.env`, puis lancer `docker compose -f docker-compose.dev.yml up --build`.
La documentation interactive est disponible sur `http://localhost:8000/docs`.

Pour lancer l’API seule, configurer `DATABASE_URL` et un `JWT_SECRET_KEY` fort, installer
`requirements.txt`, exécuter `alembic upgrade head`, puis lancer `uvicorn main:app`.

En production, fournir `DATABASE_URL`, `JWT_SECRET_KEY` et `AI_SERVICE_TOKEN` depuis un gestionnaire
de secrets. `CORS_ORIGINS` accepte une liste exacte d’origines séparées par des virgules. La clé LLM
reste dans le service IA privé.
