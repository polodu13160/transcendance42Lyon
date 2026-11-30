# Guide — Health checks, status page, backups & disaster recovery

*Rédigé le 26/11. Module visé :*
> *Health check and status page system with automated backups and disaster recovery procedures.*

*Objectif : quelque chose de simple, faisable en 3-4 jours, que je comprends et que je sais expliquer.*

---

## 0. Comprendre avant de commencer

Le module demande 4 choses. Une phrase pour chacune :

| Partie | Question à laquelle elle répond | Ce qu'on met en place |
|---|---|---|
| **Health check** | « Est-ce que chaque service marche ? » | Des routes `/health` et des `healthcheck:` Docker |
| **Status page** | « Est-ce que je peux voir l'état de tout d'un coup d'œil ? » | **Uptime Kuma** : une page publique + des alertes Discord |
| **Automated backups** | « Si on perd les données, est-ce qu'on a une copie récente ? » | Un conteneur qui fait un `pg_dump` toutes les 6 h |
| **Disaster recovery** | « Et concrètement, on remet tout en route comment, et en combien de temps ? » | Une commande `make restore`, une procédure écrite, **et un test réel** |

### Vocabulaire à savoir expliquer
| Mot | Définition |
|---|---|
| **Liveness** | « Le processus est vivant et répond » (même si la BDD est morte) |
| **Readiness** | « Le service est prêt à servir des utilisateurs » (ses dépendances marchent aussi) |
| **Healthy / unhealthy** | état Docker d'un conteneur, calculé à partir de son `healthcheck:` |
| **RPO** (Recovery Point Objective) | combien de données on accepte de perdre au maximum → **l'intervalle entre deux backups** |
| **RTO** (Recovery Time Objective) | combien de temps pour tout remettre en route → **mesuré pendant l'exercice** |
| **Dead man's switch** | une alerte qui se déclenche quand quelque chose **n'arrive pas** (ex. pas de backup depuis 7 h) |

### Ce qu'on a déjà
- Healthchecks Docker sur `backend` (il appelle `/metrics`) et `db` (`pg_isready`).
- `depends_on: condition: service_healthy` → nginx attend que le backend soit healthy, le backend attend la BDD.
- Prometheus + Alertmanager + Discord pour les métriques et les alertes.

### Ce qui manque
- Le healthcheck du backend teste `/metrics`, pas « est-ce que l'API marche avec la BDD ».
- Aucun healthcheck sur nginx, Prometheus, Grafana, Alertmanager.
- Pas de status page, pas de backup, pas de procédure de restauration.

### ⚠️ Piège repéré en préparant ce guide
Les données de l'appli sont dans la base **`principal_db`** (cf. `DATABASE_URL` dans `backend/.env`), **pas** dans `postgre_db` (la base créée par `POSTGRES_DB` dans le compose, qui est vide). C'est donc **`principal_db` qu'il faut sauvegarder**.

### Le plan
| Jour | Étapes |
|---|---|
| 1 | Étape 1 (routes `/health`), Étape 2 (healthchecks Docker) |
| 2 | Étape 3 (status page Uptime Kuma) |
| 3 | Étape 4 (backups automatiques), Étape 5 (surveiller les backups) |
| 4 | Étape 6 (restauration), Étape 7 (procédure de reprise + exercice chronométré) |

---

## Étape 1 — Ajouter des routes `/health` au backend (½ journée)

### Pourquoi
Aujourd'hui, pour savoir si le backend va bien, on regarde `/metrics`. Mais `/metrics` répond même si la base de données est tombée : le backend serait « vert » alors que plus aucune page ne marche.

On crée deux routes, c'est le standard (Kubernetes fait pareil) :
- `/api/v1/health` → **liveness** : répond toujours `200` si le processus Python tourne.
- `/api/v1/health/ready` → **readiness** : fait un `SELECT 1` sur la BDD. Renvoie `200` si ça marche, `503 Service Unavailable` sinon.

> C'est du code backend : prévenir l'équipe backend avant de toucher à `main.py`.

### 1.1 Créer `backend/app/routes/health.py`
```python
from fastapi import APIRouter, Depends, Response, status
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.models.base import get_db

routerHealth = APIRouter()


@routerHealth.get("/health")
def liveness():
    # Aucune dépendance : si on arrive ici, le processus est vivant.
    return {"status": "ok"}


@routerHealth.get("/health/ready")
def readiness(response: Response, db: Session = Depends(get_db)):
    # On vérifie la dépendance critique : la base de données.
    try:
        db.execute(text("SELECT 1"))
        return {"status": "ok", "database": "ok"}
    except Exception:
        # 503 = "le service existe mais n'est pas disponible pour l'instant"
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
        return {"status": "error", "database": "unreachable"}
```

### 1.2 Brancher la route dans `backend/main.py`
```python
from app.routes.health import routerHealth
# ...
app.include_router(router=routerHealth, prefix=prefix, tags=["health"])
```

Optionnel mais propre : la status page va appeler `/health` toutes les minutes. Pour ne pas fausser les dashboards Grafana (nombre de requêtes, latence), on exclut ces routes des métriques :
```python
Instrumentator(excluded_handlers=["/metrics", ".*health.*"]).instrument(app).expose(app)
```

### 1.3 Tester
```bash
make
curl -i http://127.0.0.1:8000/api/v1/health         # 200 {"status":"ok"}
curl -i http://127.0.0.1:8000/api/v1/health/ready   # 200 {"status":"ok","database":"ok"}

docker compose stop db
curl -i http://127.0.0.1:8000/api/v1/health         # toujours 200 (le processus vit)
curl -i http://127.0.0.1:8000/api/v1/health/ready   # 503 (la BDD est morte)
docker compose start db
```
Cette petite démo montre très bien la différence liveness / readiness.

### Pour l'expliquer
« `/health` dit si le backend est vivant, `/health/ready` dit s'il peut vraiment servir des utilisateurs, c'est-à-dire si sa base de données répond. »

---

## Étape 2 — Des healthchecks Docker sur tous les services (½ journée)

### Pourquoi
Un `healthcheck:` permet à Docker de savoir si un conteneur **marche vraiment**, pas seulement s'il est lancé. On le voit dans `docker compose ps` (`healthy` / `unhealthy`), et `depends_on: service_healthy` s'en sert pour démarrer les services dans le bon ordre.

Règle : chaque healthcheck appelle l'endpoint de santé **officiel** du service, avec un outil qui existe dans l'image (`wget` dans les images Alpine/BusyBox, `python` dans le backend).

### 2.1 Backend : utiliser la nouvelle route
Dans `docker-compose.yml`, remplacer l'URL `/metrics` par la route de liveness :
```yaml
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://localhost:8000/api/v1/health')"]
```
> Pourquoi liveness et pas readiness ici ? La BDD a déjà son propre healthcheck. Si on utilisait `/ready`, une coupure de la BDD rendrait aussi le backend `unhealthy`, et on ne saurait plus lequel des deux est vraiment en panne. **Chaque healthcheck ne teste que son propre service.** La vue globale (readiness), c'est le rôle de la status page.

### 2.2 Nginx : une route `/health` sans log
Dans `devops/nginx/nginx.conf`, dans le `server { listen 8080; ... }` :
```nginx
    # Healthcheck : répond sans toucher au disque ni au backend
    location = /health {
        access_log off;            # sinon les logs sont remplis toutes les 30 s
        default_type text/plain;
        return 200 "ok\n";
    }
```
Dans `docker-compose.yml`, service `nginx` :
```yaml
    healthcheck:
      test: ["CMD", "wget", "-q", "--spider", "http://127.0.0.1:8080/health"]
      interval: 30s
      timeout: 5s
      retries: 3
```

### 2.3 Prometheus et Alertmanager
Ils ont un endpoint officiel `/-/healthy`, et `wget` existe dans leur image :
```yaml
  prometheus:
    # ...
    healthcheck:
      test: ["CMD", "wget", "-q", "--spider", "http://localhost:9090/-/healthy"]
      interval: 30s
      timeout: 5s
      retries: 3
    restart: unless-stopped

  alertmanager:
    # ...
    healthcheck:
      test: ["CMD", "wget", "-q", "--spider", "http://localhost:9093/-/healthy"]
      interval: 30s
      timeout: 5s
      retries: 3
    restart: unless-stopped
```
Grafana a `/api/health`. Vérifier d'abord quel outil existe dans l'image :
```bash
docker exec grafana sh -c 'command -v wget curl'
```
puis écrire le healthcheck avec celui qui existe.

> J'ajoute aussi `restart: unless-stopped` aux services de monitoring, qui n'en ont pas : si Prometheus plante, Docker le relance tout seul.

### 2.4 Tester
```bash
make
docker compose ps        # colonne STATUS : "(healthy)" partout après ~30 s
```

### Pour l'expliquer
« Chaque conteneur a un healthcheck qui appelle son endpoint de santé officiel. Docker s'en sert pour l'ordre de démarrage et `docker compose ps` montre l'état de chacun. »

---

## Étape 3 — La status page avec Uptime Kuma (1 journée)

### Pourquoi Uptime Kuma
- **Un seul conteneur**, interface web, se configure en quelques clics.
- Il fait **à la fois** les vérifications régulières, la **status page** publique et les **alertes Discord**.
- Grafana demande un login (on a désactivé l'accès anonyme) : ce n'est pas une status page.

**Différence avec Prometheus** : Prometheus regarde les métriques *de l'intérieur* (CPU, latence…). Uptime Kuma se place *comme un utilisateur* et vérifie que chaque URL répond. Les deux sont complémentaires.

### 3.1 Ajouter le service dans `docker-compose.yml`
```yaml
  uptime-kuma:
    image: louislam/uptime-kuma:2
    container_name: uptime-kuma
    volumes:
      - ./devops/uptime-kuma:/app/data     # BDD SQLite de Kuma (config + historique)
    ports:
      - 127.0.0.1:3001:3001
    networks:
      - backend        # pour joindre nginx, backend et db
      - monitoring     # pour joindre prometheus, grafana, alertmanager
    restart: unless-stopped
```
- Épingler le digest comme les autres images : `docker pull louislam/uptime-kuma:2` puis `docker inspect --format '{{index .RepoDigests 0}}' louislam/uptime-kuma:2`.
- Ajouter `devops/uptime-kuma/` au `.gitignore`.
- L'image a déjà son propre healthcheck intégré, pas besoin d'en écrire un.

### 3.2 Configurer (http://127.0.0.1:3001)
1. Premier lancement : choisir **SQLite**, créer le compte admin.
2. **Settings → Notifications → Setup Notification → Discord** : coller une URL de webhook Discord (idéalement un salon `#status`).
3. **Add New Monitor**, un par service (intervalle 60 s, notification Discord cochée) :

| Nom | Type | URL / hôte |
|---|---|---|
| Site (nginx) | HTTP(s) | `http://nginx:8080/health` |
| API (backend) | HTTP(s) | `http://backend:8000/api/v1/health/ready` |
| Base de données | TCP Port | `db` port `5432` |
| Prometheus | HTTP(s) | `http://prometheus:9090/-/healthy` |
| Grafana | HTTP(s) | `http://grafana:3000/api/health` |
| Alertmanager | HTTP(s) | `http://alertmanager:9093/-/healthy` |

> On utilise les **noms des services Docker** (`nginx`, `backend`…) car Kuma est sur les mêmes réseaux. Pour l'API, on prend **readiness** : la status page doit refléter ce que vit l'utilisateur.

4. **Status Pages → New Status Page** (slug `transcendence`). Faire deux groupes :
   - **Application** : Site, API, Base de données
   - **Monitoring** : Prometheus, Grafana, Alertmanager
5. La page est visible sur http://127.0.0.1:3001/status/transcendence.

### 3.3 Tester
```bash
docker compose stop backend
```
→ en moins de 2 minutes : « API » passe au rouge sur la status page et un message arrive sur Discord.
```bash
docker compose start backend
```
→ retour au vert et message « Up » sur Discord.

### Pour l'expliquer
« Uptime Kuma appelle les endpoints de santé de chaque service toutes les minutes, affiche le résultat sur une page publique avec l'historique de disponibilité, et prévient Discord en cas de panne. »

---

## Étape 4 — Backups automatiques de la BDD (½ journée)

### Que sauvegarder, et pourquoi ?
| Donnée | Sauvegardée ? | Pourquoi |
|---|---|---|
| BDD `principal_db` (utilisateurs, cartes, achats…) | ✅ **automatique, toutes les 6 h** | C'est la seule donnée impossible à recréer |
| Config (compose, nginx, prometheus, dashboards) | ✅ déjà fait | **Git est le backup** de tout ce qui est versionné |
| Données Grafana + Uptime Kuma | ✅ manuel (`make backup-files`) | Config faite à la main dans l'interface |
| Secrets (`.env`, `pg_pass`, webhooks) | ✅ dans un gestionnaire de mots de passe | Pas dans Git (volontairement), mais indispensables pour tout reconstruire |
| Données Prometheus | ❌ | Ce sont des métriques temporaires, les perdre n'est pas grave |

### Pourquoi `pg_dump` et pas copier le dossier `bdd/server/srcs/data` ?
Copier les fichiers pendant que Postgres écrit dedans donne une copie **incohérente** (à moitié écrite). `pg_dump` demande à Postgres un export **cohérent**, sans arrêter la base.
On utilise le format `-Fc` (custom) : compressé, et restaurable avec `pg_restore`.

### 4.1 Le script `devops/backup/backup.sh`
```sh
#!/bin/sh
# Sauvegarde automatique de la base principal_db, en boucle.
set -eu

PGPASSWORD="$(cat /run/secrets/pg_pass)"
export PGPASSWORD

INTERVAL="${BACKUP_INTERVAL:-21600}"          # 6 h par défaut
RETENTION="${BACKUP_RETENTION_DAYS:-7}"       # on garde 7 jours

while true; do
  FILE="/backups/db_$(date +%Y-%m-%d_%H-%M).dump"
  echo "[backup] Début : $FILE"

  # 1. dump dans un fichier .tmp  2. vérification que le fichier est lisible
  if pg_dump -Fc -f "$FILE.tmp" && pg_restore --list "$FILE.tmp" > /dev/null; then
    mv "$FILE.tmp" "$FILE"                    # renommé seulement s'il est valide
    echo "[backup] OK ($(du -h "$FILE" | cut -f1))"

    # Rotation : on supprime les backups de plus de RETENTION jours
    find /backups -name 'db_*.dump' -mtime +"$RETENTION" -delete

    # Prévenir Uptime Kuma que le backup a réussi (étape 5)
    if [ -n "${KUMA_PUSH_URL:-}" ]; then
      wget -q -O /dev/null "$KUMA_PUSH_URL" || echo "[backup] Kuma injoignable"
    fi
  else
    rm -f "$FILE.tmp"
    echo "[backup] ECHEC" >&2
  fi

  sleep "$INTERVAL"
done
```
Les points à savoir expliquer :
- **`.tmp` puis `mv`** : si le dump plante au milieu, on n'a jamais de faux backup à moitié écrit qui porte un nom valide.
- **`pg_restore --list`** : vérifie que le fichier est un dump lisible. Un backup jamais vérifié n'est pas un backup.
- **Rotation** : sans ça, le disque finit plein.

### 4.2 Le service dans `docker-compose.yml`
```yaml
  backup:
    image: postgres:14-alpine     # même version majeure que la BDD → pg_dump compatible
    container_name: backup
    user: "${UID}:${GID}"         # les fichiers de backup appartiennent à mon user, pas à root
    entrypoint: ["/bin/sh", "/backup.sh"]
    environment:
      PGHOST: db
      PGUSER: user
      PGDATABASE: principal_db    # ⚠️ la base de l'appli, pas postgre_db
      BACKUP_INTERVAL: 21600
      BACKUP_RETENTION_DAYS: 7
    env_file:
      - path: ./devops/backup/.env   # contiendra KUMA_PUSH_URL (étape 5)
        required: false
    secrets:
      - pg_pass
    volumes:
      - ./devops/backup/backup.sh:/backup.sh:ro
      - ./backups:/backups
    depends_on:
      db:
        condition: service_healthy
    networks:
      - backend
    restart: unless-stopped
```
- Pourquoi `postgres:14-alpine` ? Il contient `pg_dump` dans la même version que le serveur, plus `wget` (utile à l'étape 5).
- Ajouter `backups/` et `devops/backup/.env` au `.gitignore`.
- Créer le dossier avant de lancer : ajouter `mkdir -p backups` au début de la règle `all` du `Makefile`. Sinon Docker le crée en root.

### 4.3 Tester
```bash
make
docker compose logs backup       # "[backup] OK (xx K)"
ls -lh backups/
```
Pour tester sans attendre 6 h : mettre temporairement `BACKUP_INTERVAL: 60`.

### Pour l'expliquer
« Un conteneur dédié fait un `pg_dump` de la base toutes les 6 h, vérifie que le fichier est lisible, garde 7 jours d'historique et supprime les plus vieux. Notre **RPO est donc de 6 h** : au pire, on perd 6 h de données. »

---

## Étape 5 — Surveiller les backups (1 h)

### Pourquoi
Le pire scénario : le backup échoue en silence depuis 3 semaines, et on s'en rend compte le jour où on en a besoin. On utilise donc un **dead man's switch** : le script prévient Uptime Kuma **à chaque succès**. Si Kuma n'a pas de nouvelles depuis trop longtemps → alerte Discord.

### À faire
1. Dans Uptime Kuma : **Add New Monitor → type "Push"**, nom « Backup BDD ».
   - Heartbeat interval : `25200` secondes (7 h = 6 h d'intervalle + 1 h de marge).
   - Cocher la notification Discord.
2. Kuma affiche une **Push URL** (`http://.../api/push/xxxx?status=up&msg=OK&ping=`). Remplacer le début par `http://uptime-kuma:3001`, puis l'écrire dans `devops/backup/.env` :
   ```env
   KUMA_PUSH_URL=http://uptime-kuma:3001/api/push/xxxx?status=up&msg=OK&ping=
   ```
   (Ce fichier est dans le `.gitignore` : le token permettrait à n'importe qui de faire croire que les backups marchent.)
3. Ajouter le monitor « Backup BDD » au groupe **Application** de la status page.
4. `docker compose up -d backup` → le monitor passe au vert au prochain backup.

### Pour l'expliquer
« Le monitor de backup ne fait aucune vérification lui-même : c'est le script qui le prévient quand un backup réussit. S'il ne reçoit rien pendant 7 h, c'est qu'un backup a raté, et on est alertés. »

---

## Étape 6 — Restaurer (½ journée)

### Pourquoi
**Un backup qu'on n'a jamais restauré n'est qu'un espoir.** Il faut une commande simple, testée, que n'importe qui dans l'équipe peut lancer sous stress.

### 6.1 Ajouter au `Makefile` racine
```make
# Backup manuel immédiat (avant une opération risquée, ou avant une restauration)
backup:
	$(COMPOSE) exec backup sh -c 'PGPASSWORD=$$(cat /run/secrets/pg_pass) pg_dump -Fc -f /backups/db_manual_$$(date +%Y-%m-%d_%H-%M).dump'
	@ls -lh backups/ | tail -n 3

# Restauration : make restore FILE=backups/db_XXXX.dump
restore:
	@test -n "$(FILE)" || (echo "Usage: make restore FILE=backups/db_XXXX.dump" && exit 1)
	@test -f "$(FILE)" || (echo "Fichier introuvable : $(FILE)" && exit 1)
	$(COMPOSE) up -d db
	$(COMPOSE) stop backend
	$(COMPOSE) exec -T db pg_restore -U user -d postgres --clean --if-exists --create < $(FILE)
	$(COMPOSE) start backend

# Sauvegarde des données Grafana + Uptime Kuma (arrêt court pour une copie cohérente)
backup-files:
	$(COMPOSE) stop grafana uptime-kuma
	docker run --rm -v $(PWD)/devops:/data:ro -v $(PWD)/backups:/backups alpine:3 \
		tar czf /backups/files_$$(date +%Y-%m-%d_%H-%M).tar.gz -C /data graf_data uptime-kuma
	$(COMPOSE) start grafana uptime-kuma
```
Ce qu'il faut savoir expliquer dans `restore` :
- **`stop backend`** : on ne peut pas supprimer une base pendant que le backend y est connecté.
- **`--clean --if-exists --create`** : supprime `principal_db` si elle existe, la recrée, puis la remplit avec le dump. On se connecte à la base `postgres` (`-d postgres`) parce qu'on ne peut pas supprimer la base sur laquelle on est connecté.
- **`exec -T ... < $(FILE)`** : le fichier est lu sur l'hôte et envoyé dans le conteneur. `-T` désactive le terminal interactif, sinon la redirection ne marche pas.
- Pas besoin de mot de passe : à l'intérieur du conteneur `db`, les connexions locales sont autorisées par défaut.

---

## Étape 7 — Procédure de reprise (PRA) + exercice (½ journée)

### Pourquoi
Le module demande des *disaster recovery **procedures*** : un document que quelqu'un d'autre peut suivre sans moi. Et surtout, il faut **l'avoir testé** et **chronométré** : ça donne notre RTO réel.

### 7.1 Écrire `devops/DISASTER_RECOVERY.md`
Copier ce modèle et le compléter :

```markdown
# Procédure de reprise après sinistre

## Objectifs
- RPO : 6 h (backup automatique toutes les 6 h)
- RTO : __ min (mesuré lors de l'exercice du __/__)

## Où sont les backups
- BDD : `backups/db_*.dump` (7 jours d'historique)
- Grafana + Uptime Kuma : `backups/files_*.tar.gz`
- Secrets : gestionnaire de mots de passe de l'équipe
- État des backups : status page, monitor « Backup BDD »

## Scénario A — Données corrompues ou supprimées par erreur
1. `make backup`  ← garder l'état actuel, même cassé (pour enquêter après)
2. `ls -lh backups/` → choisir le dernier backup AVANT l'incident
3. `make restore FILE=backups/db_XXXX.dump`
4. Vérifier : status page toute verte + se connecter sur le site

## Scénario B — Machine perdue / tout le dossier supprimé
1. `git clone <repo> && cd <repo>`
2. Recréer les secrets depuis le gestionnaire de mots de passe :
   `backend/.env`, `devops/.env`, `bdd/server/srcs/secrets/secretsPostGres_Password`,
   `devops/alertmanager/discord_webhook`, `devops/backup/.env`
3. Récupérer le dossier `backups/` (copie externe)
4. `docker compose up -d db` puis `make restore FILE=backups/db_XXXX.dump`
5. Restaurer Grafana + Kuma : `tar xzf backups/files_XXXX.tar.gz -C devops/`
6. `make`
7. Vérifier : status page verte, connexion au site, dashboards Grafana
```

### 7.2 L'exercice (à faire vraiment, avec un chrono)

**Scénario A — suppression de la base :**
```bash
make backup                      # backup tout frais
date                             # ⏱ début
docker compose exec db psql -U user -d postgres -c 'DROP DATABASE principal_db WITH (FORCE);'
```
→ observer : le monitor « API » passe au rouge sur la status page + message Discord. **C'est la preuve que tout le système marche ensemble.**
```bash
make restore FILE=backups/db_manual_XXXX.dump
date                             # ⏱ fin → c'est le RTO
```
→ la status page repasse au vert, les données sont revenues.

**Scénario B (optionnel)** : faire un `git clone` dans un **autre dossier** et suivre la procédure B depuis zéro. C'est là qu'on découvre les étapes oubliées dans la doc.

> ⚠️ Ne jamais faire l'exercice sans avoir vérifié juste avant qu'un backup récent existe (`ls -lh backups/`).

Noter le résultat dans `DISASTER_RECOVERY.md` : date, durée, problèmes rencontrés.

### Pour l'expliquer
« On a une procédure écrite pour deux scénarios. On l'a testée : on a supprimé la base, la status page et Discord nous ont alertés, et on a tout restauré en __ minutes. »

---

## Récap final (ce que je pourrai montrer)

```
                 ┌──────────── Status page (Uptime Kuma) ─────────────┐
                 │  vérifie toutes les 60 s :                         │
                 │   nginx /health · backend /health/ready · db:5432  │
                 │   prometheus · grafana · alertmanager              │
                 │  + reçoit un "push" à chaque backup réussi         │
                 └──────────────┬─────────────────────────────────────┘
                                │ panne / pas de backup depuis 7 h
                                ▼
                             Discord

conteneur backup ── toutes les 6 h ──► pg_dump principal_db ──► backups/db_*.dump (7 jours)
                                                                        │
                        make restore FILE=... ◄─────────────────────────┘
                        (procédure dans devops/DISASTER_RECOVERY.md, testée et chronométrée)
```

### Checklist
- [ ] Étape 1 — `/api/v1/health` et `/api/v1/health/ready`
- [ ] Étape 2 — healthchecks sur nginx, backend, prometheus, alertmanager, grafana
- [ ] Étape 3 — Uptime Kuma + monitors + status page + alertes Discord
- [ ] Étape 4 — conteneur `backup` + `.gitignore` (`backups/`, `devops/uptime-kuma/`, `devops/backup/.env`)
- [ ] Étape 5 — monitor Push « Backup BDD »
- [ ] Étape 6 — `make backup`, `make restore`, `make backup-files`
- [ ] Étape 7 — `DISASTER_RECOVERY.md` + exercice chronométré

### La limite à connaître (et à dire honnêtement si on me la demande)
Les backups sont sur **le même disque** que la base. Si la machine meurt, on perd les deux.
La bonne pratique est la **règle 3-2-1** : 3 copies, sur 2 supports différents, dont 1 hors site.
Version simple si j'ai le temps : copier régulièrement `backups/` sur une autre machine (`rsync` / `scp`) ou un stockage cloud (`rclone`).

### Si j'ai du temps en plus (dans cet ordre)
1. Copie hors site des backups (`rsync` ou `rclone`) → règle 3-2-1.
2. Tester automatiquement la restauration : restaurer le dernier dump dans une base temporaire et compter les lignes d'une table.
3. Alerte Prometheus sur les conteneurs `unhealthy`.
