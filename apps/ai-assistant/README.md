# SecurLab AI Mentor

Microservice FastAPI pour les indices socratiques et les explications après résolution. Le service est
un proxy vers une API compatible OpenAI Chat Completions ; il ne contient ni entraînement ni modèle
ML hébergé localement. Aucun flag, write-up ou code de solution ne doit être envoyé à ce service.

## Démarrage local

```bash
cd apps/ai-assistant
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
export LLM_API_KEY="..."
export AI_SERVICE_TOKEN="secret-interne-local"
uvicorn main:app --reload --port 8000
```

Variables : `LLM_API_KEY` (obligatoire pour les réponses), `LLM_BASE_URL` (défaut `https://api.openai.com/v1`),
`LLM_MODEL` (défaut `gpt-4o-mini`), `LLM_TIMEOUT_SECONDS`, `AI_SERVICE_TOKEN` et `AI_FREE_DAILY_QUOTA`.
L’API documentée est disponible sur `/docs`; `/healthz` est public pour la supervision.

## Contrat API

Les appels métier exigent `Authorization: Bearer $AI_SERVICE_TOKEN`. Le backend doit authentifier
l’utilisateur, charger lui-même les métadonnées du lab, vérifier son état/résolution, transmettre son
identifiant stable et appliquer le plan d’abonnement. N’exposez pas ce microservice directement au
navigateur. `user_id` et `tier` sont des valeurs de confiance uniquement parce que l’appelant est le
backend authentifié.

`POST /v1/hints` accepte `user_id`, `tier` (`free`/`premium`), `language` (`fr`/`en`), `level` (1–3),
`message`, `history` (8 éléments maximum) et `context` : `lab_id`, `title`, `category`, `objectives`,
`difficulty`, `solved`. Les propriétés supplémentaires sont refusées. Le service rejette l’usage des
indices si `solved=true` et applique un quota journalier mémoire pour le plan gratuit.

`POST /v1/explanations` accepte `user_id`, `language`, `question`, `context` (même schéma). Il exige
`context.solved=true` et permet d’expliquer les concepts et corrections défensives.

`POST /v1/recommendations` classe les prochains labs de manière explicable. Le backend transmet
`user_id`, `language`, `limit` (1 à 10), `catalog` et `progress`. Chaque entrée du catalogue contient
`lab_id`, `title`, `category`, `difficulty`, `estimated_minutes`, `prerequisites` et `objectives`.
Chaque entrée de progression contient `lab_id`, `category`, `difficulty`, `solved`, `hints_used` et
`duration_minutes`. Le moteur exclut les labs déjà résolus et ceux dont les prérequis ne sont pas
validés, puis favorise les thèmes à renforcer et une difficulté adaptée. Il retourne un score, une
raison lisible et `strategy: explainable_rules_v1`. La route ne fait pas d’appel LLM.

Le catalogue et l’historique doivent être chargés par le backend depuis ses propres données : le
service ne consulte pas directement PostgreSQL. N’envoyez que les labs publiés et accessibles à
l’utilisateur, et les champs de progression utiles à la recommandation.

Exemple d’indice :

```bash
curl http://localhost:8000/v1/hints \
  -H 'Authorization: Bearer secret-interne-local' -H 'Content-Type: application/json' \
  -d '{"user_id":"user-123","tier":"free","language":"fr","level":1,"message":"Je suis bloqué","context":{"lab_id":"sqli-1","title":"Recherche","category":"injection SQL","objectives":["Comprendre la validation des entrées"],"difficulty":"facile","solved":false}}'
```

## Limites et mise en production

- La limite journalière est locale au processus, non persistante et contournable avec plusieurs replicas.
  La remplacer par un compteur atomique Redis avant une exposition réelle.
- Le jeton partagé est une authentification interservice simple ; en production, le placer dans un
  gestionnaire de secrets et préférer une identité de service rotative/mTLS si disponible.
- Les prompts et filtres de sortie réduisent les fuites mais ne garantissent pas qu’un modèle ne
  produira jamais une solution. Conserver des évaluations adversariales, validation humaine du contenu
  et contrôle des sorties côté backend.
- Ne pas journaliser les messages ni les identifiants personnels. Configurer les politiques de
  rétention et de traitement des données chez le fournisseur de modèle.
- Les explications ne sont accessibles qu’après résolution selon l’état transmis par le backend ; le
  microservice ne se connecte volontairement pas à PostgreSQL et ne peut pas vérifier cet état seul.
