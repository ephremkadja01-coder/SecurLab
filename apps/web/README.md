# SecurLab Web

Première interface Next.js, en français. Les écrans et données API sont des
prototypes; aucune authentification, vérification de flag, attribution de
points ou gestion de session réelle n’est branchée.

## Lancer localement

```powershell
cd apps/web
npm install
npm run dev
```

Ouvre <http://localhost:3000>.

## Pages présentes

- `/` : accueil et aperçus du catalogue et du classement.
- `/labs` et `/labs/[slug]` : filtres, fiche de défi et console simulée.
- `/inscription`, `/verification-email`, `/connexion`, `/mot-de-passe-oublie` : formulaires de démonstration.
- `/dashboard`, `/profil` : progression et activité d’exemple.
- `/classement` : courbe et barres construites depuis les scores disponibles, filtres par période et par pays.
- `/parcours`, `/guides`, `/a-propos` : présentation des exercices et de la méthode.

Les données fictives et appels proposés restent dans `lib/api/`. Les libellés
français partagés sont regroupés dans `lib/i18n/fr.ts`. Le contrat d’API proposé
se trouve dans [API_CONTRACT.md](./API_CONTRACT.md) et doit être validé avec
Éphrem avant connexion au backend.

## Direction visuelle

Le site utilise une direction cyan et bleu-vert très sombre, avec un ordinateur
3D et des graphiques fondés sur les données disponibles. Le travail a pris comme référence de méthode la
skill Unslop de Damir Sokolovsky, publiée sous CC BY 4.0
(https://creativecommons.org/licenses/by/4.0/). Les composants, textes et visuels
SecurLab sont conçus pour le projet.

## Vérifications

```powershell
npm run lint
npm run typecheck
npm run build
```
