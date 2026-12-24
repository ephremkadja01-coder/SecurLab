# AI Mentor

Microservice privé FastAPI utilisant une API compatible OpenAI pour générer des indices socratiques.
Il n’est pas publié sur un port hôte dans Compose et toutes les requêtes d’indice exigent le jeton
interne transmis par l’API centrale.

`GET /health` est une probe de vie. `GET /readyz` vérifie le jeton interservice, la clé LLM et Redis
(Redis est requis en production). `POST /api/v1/ai/hint` prend `lab_id`, `user_message`, `hint_level`
et `user_id`; la route centrale renseigne elle-même `user_id` à partir du JWT authentifié.

Le quota de l’offre gratuite est un compteur Redis atomique, par utilisateur et par jour UTC. En
développement sans Redis, un compteur mémoire local est utilisé. Les indices sont filtrés pour
bloquer certains formats de flag, blocs de code et payloads connus; ce filtre complète le prompt et
ne constitue pas une garantie de non-divulgation.

Configure `AI_SERVICE_TOKEN`, `LLM_API_KEY`, `LLM_MODEL_NAME`, `AI_DAILY_QUOTA` et `REDIS_URL`.
`LLM_BASE_URL` est facultatif pour un fournisseur compatible OpenAI.
