# Plan de reprise après sinistre (Disaster Recovery)

Ce document explique **quoi faire quand la base de données est perdue**.
Il est écrit pour quelqu'un qui n'a jamais touché au DevOps du projet :
suis les étapes dans l'ordre et copie-colle les commandes.

> Toutes les commandes se lancent **depuis la racine du projet**
> (le dossier qui contient `docker-compose.yml` et `Makefile`).

---

## 1. Objectifs : RPO et RTO

| Indicateur | Définition simple | Valeur |
|---|---|---|
| **RPO** (Recovery Point Objective) | Combien de données on accepte de perdre au maximum | **6 heures** |
| **RTO** (Recovery Time Objective) | Combien de temps il faut pour que l'appli remarche | *à mesurer (exercice 3)* |

**Pourquoi 6 heures ?** Le conteneur `backup` fait une sauvegarde au démarrage
puis toutes les 6 heures (`sleep 21600` dans `backups/backup.sh`).
Dans le pire cas, la panne arrive juste avant la sauvegarde suivante :
on perd tout ce qui a été écrit depuis la dernière, soit jusqu'à 6 h.

**RTO mesuré :**

| Scénario | Date du test | Durée mesurée | Testé par |
|---|---|---|---|
| A — données supprimées / corrompues | | | |
| B — machine perdue | | | |

---

## 2. Où sont les choses

### 2.1 Les backups

| Quoi | Où | Détail |
|---|---|---|
| Dumps de la base `principal_db` | `backups/` à la racine du projet | Un fichier par sauvegarde : `dumpfile_AAAA-MM-JJ_HH-MM` |
| Format | `pg_dump --format=c` (format « custom » de Postgres) | Compressé, se restaure avec `pg_restore` |
| Fréquence | Toutes les 6 h + à chaque démarrage du conteneur `backup` | Voir `backups/backup.sh` |
| Rétention | 7 jours | Les dumps plus vieux sont supprimés automatiquement |
| Scripts | `backups/backup.sh` (boucle) et `backups/backup-instant.sh` (une seule fois, lancé par `make backup`) | |
| Copie hors machine | `<À COMPLÉTER : machine / disque / stockage de secours>` | Voir 2.3 |

> ⚠️ Le dossier `backups/` est **ignoré par Git** (dumps **et** scripts).
> Si la machine est perdue et qu'il n'existe pas de copie ailleurs,
> **il n'y a plus de backup**. La copie hors machine (2.3) est obligatoire
> pour que le scénario B fonctionne.

Ce qui **n'est pas** sauvegardé (et c'est voulu) :

| Donnée | Ce qu'on perd si elle disparaît |
|---|---|
| Grafana (`devops/graf_data/`) | Seulement les comptes Grafana : les dashboards sont recréés depuis `devops/grafana/` |
| Prometheus (`devops/prometheus_data/`) | L'historique des métriques |
| Gatus (`devops/gatus/data/`) | L'historique de la status page |

La configuration (compose, nginx, prometheus, gatus, dashboards…) est dans Git :
un `git clone` suffit à la récupérer.

### 2.2 Les secrets

Les secrets ne sont **jamais** dans Git. Il y en a 5 :

| Fichier | Contient | Modèle dans le repo |
|---|---|---|
| `.env` (racine) | `UID`, `GID`, `GATUS_HOOK` (webhook Discord), `BEARER_GATUS_TOKEN` | aucun |
| `backend/.env` | `DATABASE_URL`, `CLIENT_ID`, `CLIENT_SECRET`, `GRANT_TYPE`, `ENVIRONMENT` | `backend/.env.example` (sans `DATABASE_URL`) |
| `devops/.env` | Login / mot de passe admin Grafana, `UID`, `GID` | `devops/.env.example` |
| `bdd/server/srcs/secrets/secretsPostGres_Password` | Le mot de passe Postgres (une seule ligne) | aucun |
| `devops/alertmanager/discord_webhook` | L'URL du webhook Discord des alertes | aucun |

**Où les retrouver :** `<À COMPLÉTER : gestionnaire de mots de passe de l'équipe / Vault / personne à contacter>`.

> Le mot de passe dans `secretsPostGres_Password` et celui dans
> `DATABASE_URL` (`backend/.env`) **doivent être identiques**, sinon le backend
> ne pourra pas se connecter à la base.

### 2.3 Copier les backups hors de la machine

À faire régulièrement (au minimum une fois par jour) pour que le scénario B soit possible :

```bash
rsync -av backups/ <utilisateur>@<machine-de-secours>:/chemin/vers/transcendence-backups/
```

On copie **tout** le dossier : les dumps **et** les scripts `backup.sh` / `backup-instant.sh`.

---

## 3. Vérifier que les backups marchent

À faire au moins une fois par semaine, et **avant** de compter sur un backup.

**1. Un dump récent existe (moins de 6 h) et n'est pas vide :**

```bash
ls -lht backups/dumpfile_* | head -5
```

**2. Le conteneur `backup` tourne et la dernière sauvegarde a réussi** (on doit voir `OK`, pas `ECHEC`) :

```bash
docker compose ps backup
docker compose logs --tail 20 backup
```

**3. La status page est verte :** ouvrir <http://localhost:8085>, la ligne
**Backup** (groupe *Application*) doit être verte. Si aucune sauvegarde
n'a réussi depuis 6 h 30, elle passe au rouge et une alerte part sur Discord.

**4. Le vrai test : restaurer le dump dans une base jetable.**
Un backup qu'on n'a jamais restauré n'est pas un backup.

```bash
# Prend le dump le plus récent
DUMP=$(ls -t backups/dumpfile_* | head -1) && echo "$DUMP"

# Crée une base de test, restaure dedans, compte les utilisateurs
docker compose exec db createdb -U user restore_test
docker compose exec db pg_restore -U user -d restore_test --no-owner "/backups/$(basename "$DUMP")"
docker compose exec db psql -U user -d restore_test -c "SELECT count(*) FROM users;"
docker compose exec db psql -U user -d restore_test -c "\dt"

# Supprime la base de test
docker compose exec db dropdb -U user restore_test
```

✅ Le test est réussi si `pg_restore` ne renvoie pas d'erreur, que `\dt` liste
les tables (`users`, `cards`, `sessions`, `purchases`…) et que le nombre
d'utilisateurs est cohérent.

---

## 4. Scénario A — Les données sont supprimées ou corrompues, la machine va bien

**Exemples :** quelqu'un a fait un `DELETE` ou `DROP TABLE` par erreur, une
migration a cassé des données, la base contient n'importe quoi.

⏱️ **Lance un chronomètre maintenant** (pour remplir le RTO).

### A.1 — Arrêter le backend

Pour que plus personne n'écrive dans la base pendant qu'on répare :

```bash
docker compose stop backend
```

### A.2 — Garder une copie de l'état actuel (même cassé)

Au cas où on aurait besoin de récupérer quelque chose dedans plus tard.
Ce fichier n'a **pas** le même nom que les dumps automatiques, il ne sera donc ni
choisi par erreur ni supprimé au bout de 7 jours.

```bash
docker compose exec -T db pg_dump -U user --format=c principal_db > "backups/avant_restauration_$(date +%F_%H-%M).dump"
```

> Si cette commande échoue parce que Postgres ne démarre plus, ce n'est pas grave :
> passe à A.3 puis suis l'encadré « Postgres ne démarre plus ».

### A.3 — Choisir le bon dump

```bash
ls -lt backups/dumpfile_*
```

Prends **le dernier dump fait AVANT l'incident**. Attention : si l'incident date
de plus de 6 h, les dumps les plus récents contiennent déjà les données cassées.
Le nom du fichier contient sa date et son heure (`dumpfile_2026-12-02_16-12` = 2 décembre 2026, 16 h 12).

### A.4 — Restaurer

Remplace le nom du fichier par celui choisi à l'étape A.3 :

```bash
make restore FILE=backups/dumpfile_AAAA-MM-JJ_HH-MM
```

Cette commande supprime la base `principal_db`, la recrée à partir du dump,
puis redémarre `backend` et `postgres-exporter`.

> **Postgres ne démarre plus du tout** (`docker compose ps db` n'est pas `healthy`,
> les logs `docker compose logs db` parlent de fichiers corrompus) ?
> Les fichiers internes de Postgres sont abîmés. On les met de côté et on repart d'un dossier vide :
>
> ```bash
> docker compose stop db
> sudo mv bdd/server/srcs/data "bdd/server/srcs/data.casse_$(date +%F_%H-%M)"
> docker compose up -d db
> until docker compose exec db pg_isready -h localhost -U user -d principal_db; do sleep 2; done
> make restore FILE=backups/dumpfile_AAAA-MM-JJ_HH-MM
> ```

### A.5 — Comment je sais que c'est réparé

Toutes ces vérifications doivent passer :

```bash
# 1. Tous les conteneurs sont "running" et "healthy"
docker compose ps

# 2. L'API répond et voit la base : doit afficher "status": "ok" et "database": "ok"
curl -s http://localhost:8000/health/ready

# 3. Le site répond : doit afficher "healthy"
curl -s http://localhost:8081/health

# 4. Les données sont revenues (comparer avec le nombre attendu)
docker compose exec db psql -U user -d principal_db -c "SELECT count(*) FROM users;"
docker compose exec db psql -U user -d principal_db -c "SELECT count(*) FROM cards;"

# 5. Les sauvegardes repartent : un nouveau fichier doit apparaître en tête de liste
make backup
ls -lt backups/dumpfile_* | head -2
```

6. La status page <http://localhost:8085> est **entièrement verte** (API, Website, Database, Backup).
7. On peut se connecter sur le site <http://localhost:8081> avec un compte existant et voir ses cartes.

⏱️ **Arrête le chronomètre** et note la durée dans le tableau RTO (section 1).

Enfin, préviens l'équipe : les données écrites entre l'heure du dump restauré et
l'incident sont perdues.

---

## 5. Scénario B — La machine est perdue, on repart d'un `git clone`

**Exemples :** disque mort, VM supprimée, PC volé. Il ne reste que le repo Git,
les secrets (gestionnaire de mots de passe) et la copie des backups hors machine.

⏱️ **Lance un chronomètre maintenant** (pour remplir le RTO).

### B.1 — Préparer la nouvelle machine

Il faut installer : `git`, `docker` (avec `docker compose`), `make`, `curl`.
Vérifier :

```bash
git --version && docker --version && docker compose version && make --version
```

### B.2 — Récupérer le code

```bash
git clone <URL-du-repo> transcendance42Lyon
cd transcendance42Lyon
git checkout main
```

### B.3 — Recréer les 5 secrets

Récupère les valeurs dans `<À COMPLÉTER : gestionnaire de mots de passe>` (voir section 2.2), puis :

```bash
# 1. .env à la racine
cat > .env <<'EOF'
UID=1000
GID=1000
GATUS_HOOK=<webhook discord gatus>
BEARER_GATUS_TOKEN=<token gatus>
EOF

# 2. backend/.env (partir du modèle, puis compléter avec un éditeur)
cp backend/.env.example backend/.env
# -> ajouter la ligne DATABASE_URL=... et remplir CLIENT_ID, CLIENT_SECRET, etc.

# 3. devops/.env (partir du modèle, puis compléter)
cp devops/.env.example devops/.env
# -> remplir GF_SECURITY_ADMIN_USER / GF_SECURITY_ADMIN_PASSWORD, UID, GID

# 4. Mot de passe Postgres (une seule ligne, sans espace)
mkdir -p bdd/server/srcs/secrets
printf '%s' '<mot de passe postgres>' > bdd/server/srcs/secrets/secretsPostGres_Password

# 5. Webhook Discord d'Alertmanager
printf '%s' '<url webhook discord>' > devops/alertmanager/discord_webhook
```

> `UID` et `GID` : mets le résultat de `id -u` et `id -g` sur la nouvelle machine.
> Le mot de passe Postgres doit être **le même** que dans `DATABASE_URL`.

### B.4 — Récupérer les backups

```bash
mkdir -p backups
rsync -av <utilisateur>@<machine-de-secours>:/chemin/vers/transcendence-backups/ backups/

# Vérifier que les scripts ET les dumps sont là
ls -l backups/backup.sh backups/backup-instant.sh
ls -lt backups/dumpfile_* | head -5
chmod +x backups/*.sh
```

### B.5 — Créer les dossiers de données

Pour que Prometheus, Grafana et Gatus aient le droit d'écrire dedans :

```bash
mkdir -p devops/prometheus_data devops/graf_data devops/gatus/data
```

### B.6 — Démarrer uniquement la base et attendre qu'elle soit prête

```bash
docker compose up -d db
until docker compose exec db pg_isready -h localhost -U user -d principal_db; do sleep 2; done
```

La boucle s'arrête quand la base affiche `accepting connections` (≈ 10 à 30 s).

### B.7 — Restaurer le dernier dump

```bash
DUMP=$(ls -t backups/dumpfile_* | head -1) && echo "$DUMP"
make restore FILE="$DUMP"
```

### B.8 — Démarrer tout le reste

```bash
make all
```

La première fois, Docker construit les images : cela peut prendre plusieurs minutes.

### B.9 — Comment je sais que c'est réparé

Toutes ces vérifications doivent passer (attendre ~1 min après `make all`) :

```bash
# 1. Tous les conteneurs sont "running" et "healthy"
docker compose ps

# 2. L'API répond et voit la base : doit afficher "status": "ok" et "database": "ok"
curl -s http://localhost:8000/health/ready

# 3. Le site répond : doit afficher "healthy"
curl -s http://localhost:8081/health

# 4. Les données sont revenues
docker compose exec db psql -U user -d principal_db -c "SELECT count(*) FROM users;"
docker compose exec db psql -U user -d principal_db -c "SELECT count(*) FROM cards;"

# 5. Les sauvegardes repartent : un nouveau dump doit apparaître
make backup
ls -lt backups/dumpfile_* | head -2
```

6. La status page <http://localhost:8085> est **entièrement verte** (Application et Monitoring, y compris **Backup**).
7. Prometheus <http://localhost:9090> → *Status → Targets* : toutes les cibles sont `UP`.
8. Grafana <http://localhost:3000> : on peut se connecter avec les identifiants de `devops/.env` et les dashboards sont là (ils sont vides avant la restauration, c'est normal).
9. On peut se connecter sur le site <http://localhost:8081> avec un compte existant et voir ses cartes.
10. Une alerte de test arrive bien sur Discord (par exemple `docker compose stop nginx`, attendre l'alerte, puis `docker compose start nginx`).

⏱️ **Arrête le chronomètre** et note la durée dans le tableau RTO (section 1).

Enfin, remets en place la copie hors machine des backups (section 2.3) depuis la nouvelle machine.

---

## 6. En cas de problème

| Symptôme | Cause probable | Que faire |
|---|---|---|
| `make restore` : `Need to specify a FILE` | Mauvais chemin de fichier | Vérifier avec `ls backups/` et donner le chemin complet `backups/dumpfile_...` |
| `pg_restore: error: ... database "principal_db" is being accessed by other users` | Un service est encore connecté à la base | `docker compose stop backend postgres-exporter backup` puis relancer `make restore` |
| `/health/ready` renvoie `"database": "error"` | Mauvais mot de passe dans `DATABASE_URL` | Comparer `backend/.env` et `secretsPostGres_Password`, puis `docker compose restart backend` |
| Prometheus / Grafana redémarrent en boucle (`permission denied`) | `UID` / `GID` incorrects ou dossiers créés par root | Corriger `UID`/`GID` dans `.env` et `devops/.env`, puis `sudo chown -R $(id -u):$(id -g) devops/prometheus_data devops/graf_data` |
| Le conteneur `backup` s'arrête tout de suite | Scripts absents de `backups/` ou non exécutables | Refaire l'étape B.4 (`chmod +x backups/*.sh`) |
| La ligne **Backup** de Gatus reste rouge alors que les logs disent `OK` | Le token envoyé ne correspond pas à celui de `devops/gatus/config/config.yml` | Vérifier que `BEARER_GATUS_TOKEN` dans `.env` = `token` de l'endpoint Backup |
