# Aide-mémoire Git — SecurLab

Référence complète des commandes Git pour l'équipe SecurLab. À garder sous la main ou à consulter en cas de doute.

---

## 1. Configuration initiale (une seule fois par machine)

```bash
# Configurer son identité (apparaît dans les commits)
git config --global user.name "Prénom Nom"
git config --global user.email "email@exemple.com"

# Définir la branche par défaut comme main
git config --global init.defaultBranch main

# Configurer l'éditeur par défaut
git config --global core.editor "code --wait"   # VS Code
git config --global core.editor "nano"          # Nano

# Vérifier la configuration
git config --list
```

---

## 2. Cloner et initialiser un projet

```bash
# Cloner un dépôt distant sur sa machine
git clone https://github.com/user/repo.git

# Cloner dans un dossier spécifique
git clone https://github.com/user/repo.git mon-dossier

# Initialiser un nouveau dépôt local (si on part de zéro)
git init

# Lier un dépôt local à un dépôt distant
git remote add origin https://github.com/user/repo.git

# Vérifier le lien avec le dépôt distant
git remote -v
```

---

## 3. Branches (le cœur du workflow)

```bash
# Voir toutes les branches locales
git branch

# Voir toutes les branches (locales + distantes)
git branch -a

# Créer une branche SANS basculer dessus
git branch feature/ma-tache

# Créer une branche ET basculer dessus (le plus utilisé)
git checkout -b feature/ma-tache

# Alternative moderne (Git 2.23+)
git switch -c feature/ma-tache

# Changer de branche
git checkout main
git switch main

# Supprimer une branche locale (si mergée)
git branch -d feature/ma-tache

# Supprimer une branche locale (force, même non mergée)
git branch -D feature/ma-tache

# Supprimer une branche distante sur GitHub
git push origin --delete feature/ma-tache

# Renommer la branche courante
git branch -m nouveau-nom
```

---

## 4. Suivre et préparer les fichiers (staging)

```bash
# Voir l'état des fichiers
git status

# Version courte et lisible
git status -s

# Ajouter UN fichier au prochain commit
git add nom-du-fichier

# Ajouter plusieurs fichiers
git add fichier1.py fichier2.py

# Ajouter tout le dossier courant (attention aux secrets)
git add .

# Ajouter tout mais vérifier interactivement
git add -p

# Retirer un fichier du staging (sans perdre la modif)
git restore --staged nom-du-fichier
git reset HEAD nom-du-fichier

# Annuler les modifications d'un fichier non commité
git restore nom-du-fichier
git checkout -- nom-du-fichier

# Voir les différences avant staging
git diff

# Voir les différences après staging
git diff --staged
git diff --cached
```

---

## 5. Commits

```bash
# Créer un commit avec un message court
git commit -m "feat: ajout du formulaire de login"

# Commit avec message multi-lignes (ouvre l'éditeur)
git commit

# Commit en ajoutant directement les fichiers suivis
git commit -am "fix: correction du bug de validation"

# Modifier le message du dernier commit (avant push)
git commit --amend -m "nouveau message"

# Ajouter un fichier oublié au dernier commit
git add fichier-oublie.py
git commit --amend --no-edit

# Voir l'historique des commits
git log

# Historique compact (une ligne par commit)
git log --oneline

# Historique des 5 derniers commits
git log --oneline -5

# Historique avec graphique des branches
git log --oneline --graph --all

# Voir un commit spécifique en détail
git show <hash-du-commit>

# Voir qui a modifié chaque ligne d'un fichier
git blame nom-du-fichier
```

### Convention de messages de commit

| Préfixe | Usage |
| :--- | :--- |
| `feat:` | Nouvelle fonctionnalité |
| `fix:` | Correction de bug |
| `docs:` | Documentation |
| `style:` | Formatage, CSS (aucun changement de logique) |
| `refactor:` | Réorganisation du code sans changer le comportement |
| `test:` | Ajout ou modification de tests |
| `chore:` | Maintenance (config, dépendances, `.gitignore`) |
| `perf:` | Amélioration de performance |

Exemples concrets :

```bash
git commit -m "feat(auth): ajout de l'endpoint de login JWT"
git commit -m "fix(lab): correction du flag non injecté en base"
git commit -m "docs(readme): mise à jour de la section installation"
git commit -m "chore(deps): mise à jour de fastapi vers 0.109"
```

---

## 6. Synchroniser avec GitHub

```bash
# Récupérer les dernières modifications (fetch + merge)
git pull origin main

# Récupérer sans fusionner (juste télécharger)
git fetch origin

# Envoyer ses commits locaux sur GitHub
git push origin main

# Envoyer une nouvelle branche locale sur GitHub
git push origin feature/ma-tache

# La première fois, lier la branche locale à la distante
git push --set-upstream origin feature/ma-tache
git push -u origin feature/ma-tache

# Ensuite, un simple push suffit
git push

# Forcer le push (DANGEREUX, uniquement si on est sûr)
git push --force origin feature/ma-tache
git push --force-with-lease origin feature/ma-tache
```

---

## 7. Fusion (merge) et résolution de conflits

```bash
# Fusionner une branche DANS la branche courante
git checkout main
git merge feature/ma-tache

# Fusion sans créer de commit de merge (fast-forward uniquement)
git merge --ff-only feature/ma-tache

# Annuler une fusion en cours (si conflit non résolu)
git merge --abort
```

### Résolution de conflit

Quand tu vois `CONFLICT (content): Merge conflict in fichier.py` :

1. Ouvre le fichier concerné dans VS Code. Tu verras des marqueurs :

```text
<<<<<<< HEAD
version de main
=======
version de ta branche
>>>>>>> feature/ma-tache
```

2. Choisis la bonne version (ou combine les deux), supprime les marqueurs `<<<<<<<`, `=======`, `>>>>>>>`.
3. Sauvegarde, puis :

```bash
git add fichier.py
git commit -m "merge: résolution du conflit dans fichier.py"
```

---

## 8. Rebase (alternative au merge, historique plus propre)

```bash
# Rebaser sa branche sur main (avant de faire une PR)
git checkout feature/ma-tache
git rebase main

# Si conflit pendant rebase
git add fichier.py
git rebase --continue

# Annuler un rebase en cours
git rebase --abort
```

Règle d'or du rebase : **ne jamais rebaser une branche déjà poussée et partagée avec d'autres**.

---

## 9. Annuler et récupérer (les commandes de secours)

```bash
# Annuler le dernier commit (garde les modifications dans les fichiers)
git reset --soft HEAD~1

# Annuler le dernier commit (garde les modifications en staging)
git reset --mixed HEAD~1
git reset HEAD~1

# Annuler le dernier commit ET perdre les modifications (DANGEREUX)
git reset --hard HEAD~1

# Revenir à un commit précis en gardant les modifications
git reset --soft <hash>

# Annuler un commit déjà poussé (crée un nouveau commit inverse)
git revert <hash>

# Sauvegarder temporairement son travail non commité
git stash

# Voir la liste des stash
git stash list

# Récupérer le dernier stash (le supprime de la liste)
git stash pop

# Récupérer le dernier stash (le garde dans la liste)
git stash apply

# Supprimer tous les stash
git stash clear

# Retrouver un commit perdu (après un reset --hard par erreur)
git reflog
git checkout <hash-retrouvé>
```

---

## 10. Ignorer des fichiers (`.gitignore`)

```bash
# Voir pourquoi un fichier est ignoré
git check-ignore -v nom-du-fichier

# Forcer l'ajout d'un fichier ignoré (à éviter)
git add -f fichier-ignore

# Retirer un fichier déjà suivi par Git (sans le supprimer du disque)
git rm --cached nom-du-fichier
```

Rappel : les fichiers dans `.gitignore` ne seront jamais commités. Un fichier déjà commité avant d'être ajouté au `.gitignore` reste suivi.

---

## 11. Comparer et inspecter

```bash
# Voir les différences entre deux branches
git diff main..feature/ma-tache

# Voir les différences entre deux commits
git diff <hash1> <hash2>

# Voir les fichiers modifiés entre deux commits
git diff --name-only <hash1> <hash2>

# Voir les branches déjà fusionnées dans main
git branch --merged main

# Voir les branches non fusionnées
git branch --no-merged main
```

---

## 12. Workflow quotidien (résumé en 7 commandes)

C'est le rituel à appliquer à chaque nouvelle tâche :

```bash
# 1. Se placer sur main et récupérer les dernières modifs
git checkout main
git pull origin main

# 2. Créer sa branche de travail
git checkout -b feature/nom-de-la-tache

# 3. Coder...

# 4. Commiter régulièrement
git add .
git commit -m "feat: description claire de ce qui a été fait"

# 5. Pousser sa branche
git push -u origin feature/nom-de-la-tache

# 6. Créer la Pull Request sur GitHub

# 7. Après merge, nettoyer
git checkout main
git pull origin main
git branch -d feature/nom-de-la-tache
```

---

## 13. Branches recommandées pour SecurLab

| Personne | Branche | Tâche |
| :--- | :--- | :--- |
| Sidick | `feature/frontend-login-page` | Créer la page de login |
| Sidick | `feature/lab-sqli-1` | Coder le lab SQLi 1 |
| Abdou | `feature/lab-sqli-1-metadata` | Rédiger le metadata du lab SQLi 1 |
| Abdou | `docs/writeup-sqli-1` | Rédiger la solution du lab SQLi 1 |
| Ephrem | `feature/api-auth-endpoint` | Coder l'endpoint d'authentification |
| Ephrem | `feature/ai-hint-service` | Coder le service IA |

Règle de nommage : `feature/` pour une nouvelle fonctionnalité, `fix/` pour une correction, `docs/` pour la documentation, `chore/` pour la maintenance.

---

## 14. Les commandes à ne jamais faire

| Commande | Pourquoi c'est dangereux |
| :--- | :--- |
| `git push --force` sur `main` | Écrase l'historique de toute l'équipe |
| `git reset --hard` sans avoir commité | Perte définitive du travail non sauvegardé |
| `git commit` d'un `.env` | Fuite de secrets sur GitHub |
| `git add .` sans vérifier `git status` | Commit accidentel de `node_modules` ou secrets |
| Rebaser une branche partagée | Réécrit l'historique des autres |
| Travailler directement sur `main` | Casse le code de tout le monde |

---

## 15. En cas de galère (que faire ?)

```bash
# Je ne sais plus où j'en suis
git status
git branch

# J'ai peur d'avoir cassé quelque chose
git log --oneline -10

# Je veux annuler mon dernier commit mais garder le code
git reset --soft HEAD~1

# J'ai commité sur main par erreur (avant push)
git reset --soft HEAD~1
git checkout -b feature/ma-tache
git commit -m "feat: ..."

# J'ai pushé un mauvais commit sur ma branche
git revert <hash>
git push origin feature/ma-tache

# J'ai perdu un commit après un reset --hard
git reflog
git checkout <hash-retrouvé>
```

En cas de doute absolu : **ne fais rien, demande à Ephrem avant de taper une commande destructive**.

---

## 16. Protection de la branche main (à configurer par Ephrem)

Sur GitHub :

1. `Settings` > `Branches` > `Add branch protection rule`.
2. Branch name pattern : `main`.
3. Cocher :
   - `Require a pull request before merging`
   - `Require approvals` (1 minimum)
   - `Dismiss stale pull request approvals when new commits are pushed`
4. Sauvegarder.

À partir de maintenant, personne (même Ephrem) ne peut pusher directement sur `main`. Tout passe par une Pull Request avec review. C'est la règle d'or du projet.