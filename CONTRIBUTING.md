Guide de contribution - SecurLab
================================

Regles d'or
-----------

1. Jamais de push direct sur main. Toute modification passe par une Pull Request.
2. Une branche par tache. Convention : feature/, fix/, docs/, chore/.
3. Messages de commit clairs. Voir docs/GIT_CHEATSHEET.md.
4. Une PR doit etre relue par Ephrem (ou Abdou en suppleance) avant merge.
5. Pas de secrets dans le code. Utiliser .env (ignore par Git).

Workflow
--------

1. git checkout main
2. git pull origin main
3. git checkout -b feature/ma-tache
4. Coder...
5. git add .
6. git commit -m "feat: description"
7. git push -u origin feature/ma-tache
8. Creer la Pull Request sur GitHub

Convention de commit
--------------------

feat:     Nouvelle fonctionnalite
fix:      Correction de bug
docs:     Documentation
chore:    Maintenance (config, deps)
refactor: Reorganisation sans changement de comportement
test:     Tests

Checklist avant de creer une PR
--------------------------------

[ ] Mon code compile / fonctionne en local
[ ] J'ai teste manuellement ma fonctionnalite
[ ] Je n'ai pas commite de .env ou de secrets
[ ] Mon message de commit respecte la convention
[ ] Ma branche est a jour avec main
