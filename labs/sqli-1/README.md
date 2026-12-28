# sqli-1 — Connexion de la boutique

Petit lab PHP avec SQLite en mémoire. La vulnérabilité SQL est volontaire et
doit être utilisée uniquement dans cette instance locale isolée.

## Lancer

Depuis la racine du dépôt, construisez puis publiez le conteneur uniquement sur
la boucle locale :

```sh
docker build -t securlab-sqli-1 ./labs/sqli-1
docker run --rm --read-only --tmpfs /tmp:rw,noexec,nosuid,size=16m --name securlab-sqli-1 -p 127.0.0.1:8080:8080 -e FLAG='SECURLAB{local_dummy_flag_change_me}' securlab-sqli-1
```

Ouvrez <http://127.0.0.1:8080>. Le flag ci-dessus est une valeur factice locale;
remplacez-la par la valeur injectée par l’orchestrateur dans un environnement
réel. Aucun flag de référence n’est stocké dans ce dossier.

## Arrêter

Dans un autre terminal :

```sh
docker stop securlab-sqli-1
```

## Réinitialiser

Arrêtez le conteneur puis relancez la commande `docker run`. La base SQLite est
en mémoire et repart vide à chaque démarrage; les comptes fictifs sont recréés
par l’application.
