# Assistant IA SecurStock

Microservice FastAPI privé, appelé par l’API principale avec un jeton interservice. Il donne des
conseils généraux sur les pratiques d’inventaire et dispose d’un quota quotidien par compte. Il ne
lit pas la base de stock et ne doit jamais inventer les quantités, coûts ou commandes d’un espace.

Configure `AI_SERVICE_TOKEN`, `LLM_API_KEY`, `LLM_MODEL_NAME` et `REDIS_URL`. Redis est requis en
production pour partager les compteurs de quota. Le service n’expose aucun port navigateur dans
Compose ou Kubernetes.
