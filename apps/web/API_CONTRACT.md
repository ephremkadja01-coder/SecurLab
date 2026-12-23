# Contrat API proposé — à valider avec Éphrem

Le frontend appelle uniquement les fonctions de `lib/api/`. Les types ci-dessous
sont des propositions et les exemples ne contiennent aucun secret ni flag.

## Convention d’erreur

Toute erreur renvoie `{ "error": { "code": string, "message": string } }`.
Codes prévus : `UNAUTHENTICATED` (401), `FORBIDDEN` (403), `NOT_FOUND` (404),
`VALIDATION_ERROR` (422), `RATE_LIMITED` (429), `QUOTA_REACHED` (429) et
`INTERNAL_ERROR` (500). Le frontend traite aussi les délais réseau comme une
erreur temporaire et propose de réessayer.

## Routes proposées

| Méthode et route | Requête | Réponse |
| --- | --- | --- |
| `GET /api/v1/home` | — | `{ featuredLabs: LabSummary[], leaderboard: LeaderboardEntry[] }` |
| `GET /api/v1/labs` | `category?`, `difficulty?`, `status?`, `q?`, `page?` | `{ items: LabSummary[], total: number, page: number }` |
| `GET /api/v1/labs/{slug}` | — | `LabDetail` sans flag ni secret |
| `POST /api/v1/auth/register` | `{ username, email, password }` | `{ user: UserProfile, verificationRequired: true }` |
| `POST /api/v1/auth/verify-email` | `{ token }` | `{ verified: true }` |
| `POST /api/v1/auth/login` | `{ email, password }` | `{ user: UserProfile, expiresAt }` plus an HttpOnly, Secure, SameSite session cookie |
| `POST /api/v1/auth/password-reset` | `{ email }` | `{ accepted: true }` |
| `POST /api/v1/auth/oauth/{provider}` | `{ authorizationCode, redirectUri }` | `{ user: UserProfile, expiresAt }` plus an HttpOnly session cookie |
| `GET /api/v1/dashboard` | — | `{ profile: UserProfile, activeLabs: LabSummary[], recommendedLabs: LabSummary[], weeklyProgress }` |
| `GET /api/v1/profile/{username}` | — | `PublicProfile` (sans e-mail ni données privées) |
| `PATCH /api/v1/me` | `{ username?, country?, bio?, githubUrl?, linkedInUrl? }` | `UserProfile` |
| `POST /api/v1/labs/{slug}/sessions` | `{}` | `{ id, status, url?, expiresAt? }` |
| `GET /api/v1/labs/{slug}/sessions/{id}` | — | `{ id, status: "starting"\|"ready"\|"stopped"\|"expired"\|"error", url?, expiresAt? }` |
| `DELETE /api/v1/labs/{slug}/sessions/{id}` | — | `{ status: "stopped" }` |
| `POST /api/v1/labs/{slug}/reset` | `{ sessionId }` | `{ status: "starting" }` |
| `POST /api/v1/labs/{slug}/flag` | `{ sessionId, flag }` | `{ correct, pointsAwarded, solvedAt? }` |
| `POST /api/v1/labs/{slug}/hints` | `{ sessionId, level: 1\|2\|3 }` | `{ hint, pointsPenalty }` |
| `GET /api/v1/leaderboard` | `period=week\|month\|global`, `country?`, `page?` | `{ items: LeaderboardEntry[], total: number }` |
| `GET /api/v1/me` | — | `UserProfile` |

## Types et règles proposées

- `LabCategory` : `injection_sql`, `xss`, `authentification`, `idor`,
  `injection_commandes`, `televersement`, `csrf`, `ssrf`.
- `Difficulty` : `tres_facile`, `facile`, `moyen`, `difficile`.
- `LabSummary` contient `id`, `title`, `category`, `difficulty`, `points`,
  `durationMinutes`, `solves`, `status` et `keywords`.
- `LabDetail` ajoute `scenario`, `objectives` et `prerequisites`.
- `UserProfile` contient le pseudo, l’avatar, le pays, la bio, les liens,
  le niveau, les points, les badges et l’historique des labs.

Le front peut envoyer le flag saisi à `POST /api/v1/labs/{slug}/flag`, mais il
ne contient jamais de flag attendu. Le serveur applique le quota de labs, les
limites de tentatives et d’indices, l’idempotence des points, puis renvoie les
erreurs structurées de la convention ci-dessus. L’authentification OAuth doit
valider côté serveur le code et l’URI de retour fournis par le fournisseur.

Les écrans affichent les données de démonstration comme telles. Les actions de
connexion, inscription, récupération du mot de passe et démarrage de lab ne
doivent pas être présentées comme des opérations réelles avant le branchement
du backend.

Le serveur vérifie les flags, les quotas, les droits, les points et la pénalité
des indices. Le client ne reçoit jamais le flag attendu.
