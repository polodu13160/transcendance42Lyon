# Guide CI/CD — pas à pas

*Rédigé le 26/11. Objectif : une CI/CD simple, faisable en 3-4 jours, que je comprends et que je sais expliquer.*

> `ci-cd.md` = la liste de toutes les idées possibles.
> **Ce fichier = ce que je fais vraiment**, dans l'ordre, avec le pourquoi.

---

## 0. Comprendre avant de commencer

### C'est quoi la CI ?
**Continuous Integration** : à chaque `push` ou Pull Request, GitHub lance automatiquement des vérifications (lint, tests, build) sur une machine neuve.
→ **Pourquoi** : on découvre qu'un truc est cassé *avant* qu'il arrive sur `main`, pas trois jours après quand un coéquipier fait `make` et que rien ne marche.

### C'est quoi la CD ?
**Continuous Delivery / Deployment** : livrer automatiquement ce qui a passé la CI (publier une image, déployer sur un serveur).
→ Dans ce guide, la partie « CD » se limite à : **construire les images Docker en CI** et **garder les dépendances à jour automatiquement**. Pas de déploiement sur serveur : on n'a pas de serveur cible, ce serait trop long pour peu de valeur.

### Vocabulaire GitHub Actions (à savoir expliquer)
| Mot | Ce que c'est |
|---|---|
| **workflow** | un fichier `.yml` dans `.github/workflows/` |
| **trigger** (`on:`) | quand le workflow se lance (push, pull_request…) |
| **job** | un groupe d'étapes qui tourne sur une machine (un *runner*) |
| **step** | une commande (`run:`) ou une action toute faite (`uses:`) |
| **runner** | la VM Ubuntu neuve fournie par GitHub, détruite après le job |

### Ce qu'on a déjà (et qui est bien fait)
- Actions épinglées par SHA (`@3d3c42e…`) → personne ne peut modifier l'action en douce derrière un tag.
- `permissions: contents: read` → le workflow ne peut que lire le repo (principe du moindre privilège).
- `concurrency` + `cancel-in-progress` → si je push 3 fois de suite, seuls les derniers runs comptent.
- `paths:` → la CI backend ne tourne que si `backend/` change.

### Le plan
| Jour | Étapes |
|---|---|
| 1 | Étape 1 (`.gitignore`), Étape 2 (CI backend), Étape 3 (CI frontend) |
| 2 | Étape 4 (CI DevOps : valider les configs) |
| 3 | Étape 5 (build des images Docker), Étape 6 (Dependabot), Étape 7 (protéger `main`) |
| 4 | Marge pour débugger + mettre à jour ce fichier avec ce qui a été fait |

---

## Étape 1 — Corriger le `.gitignore` (10 min)

### Pourquoi
Une CI ne sert à rien si un secret fuit dans le repo. Deux problèmes repérés :
- `devops/alertmanager/discord_webhook` n'est **pas** ignoré → n'importe qui avec l'URL du webhook peut poster sur notre Discord.
- Le `.gitignore` ignore `devops/prom_data/` mais le dossier s'appelle `devops/prometheus_data/` → les données Prometheus risquent d'être commitées.

### À faire
Dans `.gitignore`, section `# Observability` :
```gitignore
devops/.env
devops/graf_data/
devops/prometheus_data/
devops/alertmanager/discord_webhook
devops/demo-app/
```

Vérifier :
```bash
git status            # discord_webhook et prometheus_data ne doivent plus apparaître
git check-ignore -v devops/alertmanager/discord_webhook   # doit afficher la règle
```

### Pour l'expliquer
« Les secrets ne doivent jamais être dans Git, car même supprimés ils restent dans l'historique. »

---

## Étape 2 — CI backend : lint + un vrai test (½ journée)

### Pourquoi
Aujourd'hui `ci_backend.yml` fait seulement `uv sync` : il vérifie que les dépendances s'installent, **rien d'autre**. Un fichier Python avec une erreur de syntaxe passerait la CI.

On ajoute :
- **Ruff** (linter) → attrape les erreurs bêtes : variable non définie, import inutilisé, `except:` qui avale toutes les erreurs…
- **pytest** avec un test simple → prouve que l'application **démarre et répond**.

### 2.1 Mettre les outils dans les dépendances de dev
`pytest` est actuellement dans les dépendances principales, donc il est installé dans l'image Docker de prod pour rien.
```bash
cd backend
uv remove pytest
uv add --dev pytest ruff
```
→ ça crée un groupe `[dependency-groups] dev` dans `pyproject.toml` et met à jour `uv.lock`.
Le Dockerfile fait déjà `uv sync --no-dev` → les outils de dev ne vont **pas** dans l'image. En CI, `uv sync` installe aussi le groupe dev.

### 2.2 Configurer Ruff et pytest
À la fin de `backend/pyproject.toml` :
```toml
[tool.ruff]
line-length = 100
exclude = ["alembic"]   # fichiers générés automatiquement, pas la peine de les linter

[tool.pytest.ini_options]
pythonpath = ["."]      # permet de faire "from main import app" dans les tests
testpaths = ["tests"]   # pytest ne cherche des tests que dans backend/tests/
```

> ⚠️ `testpaths = ["tests"]` est important : `app/auth/test_auth.py` n'est pas un vrai test pytest (il crée des users en base au moment de l'import). Sans cette ligne, pytest le lancerait et planterait faute de base de données.

### 2.3 Lancer Ruff en local et corriger
```bash
uv run ruff check .          # liste les erreurs
uv run ruff check . --fix    # corrige automatiquement ce qui peut l'être
```
Corriger le reste à la main. Si c'est du code d'un coéquipier, le prévenir plutôt que tout réécrire.

### 2.4 Écrire un premier test
`backend/tests/test_app.py` :
```python
from fastapi.testclient import TestClient

from main import app

# Sans "with TestClient(app)", le lifespan (création de la BDD) n'est pas lancé :
# on teste l'application seule, sans avoir besoin de Postgres.
client = TestClient(app)


def test_metrics_endpoint():
    # C'est l'endpoint que Prometheus scrape : s'il casse, plus aucun dashboard.
    response = client.get("/metrics")
    assert response.status_code == 200


def test_openapi_schema():
    # Si une route est mal déclarée, FastAPI ne sait pas générer le schéma.
    response = client.get("/openapi.json")
    assert response.status_code == 200
```

`app/core/env.py` lève une erreur si `DATABASE_URL`, `CLIENT_ID`… manquent. En local, le `backend/.env` existe déjà. En CI, on copiera `.env.example`.

Tester en local :
```bash
uv run pytest -v
```

### 2.5 Mettre à jour le workflow
Dans `.github/workflows/ci_backend.yml`, remplacer les étapes après « Install UV » par :
```yaml
      - name: Install the project
        run: uv sync --frozen        # --frozen : échoue si uv.lock n'est pas à jour

      - name: Lint (ruff)
        run: uv run ruff check .

      - name: Create .env for tests
        run: cp .env.example .env    # valeurs bidon, suffisantes pour importer l'app

      - name: Run tests
        run: uv run pytest -v
```
Et supprimer les blocs commentés (setup-python, ruff-action) qui ne servent plus.

### Pour l'expliquer
« À chaque PR qui touche le backend, la CI installe les dépendances exactes du lockfile, lance le linter et vérifie que l'app démarre et expose bien `/metrics` pour Prometheus. »

---

## Étape 3 — CI frontend : aligner la version de Node (15 min)

### Pourquoi
La CI build avec **Node 20**, le Dockerfile nginx avec **Node 22** (`node:22-alpine`). La CI ne teste donc pas la même chose que ce qui tourne vraiment. Le principe : **la CI doit reproduire l'environnement réel**.

### À faire
1. Créer `frontend/.nvmrc` contenant juste :
   ```
   22
   ```
2. Dans `ci_frontend.yml`, remplacer `node-version: "20"` par :
   ```yaml
          node-version-file: frontend/.nvmrc
   ```
3. Supprimer l'étape `Test` : il n'y a pas de script `test` dans `package.json`, donc elle ne fait rien et donne l'impression qu'on teste alors que non.

### Pour l'expliquer
« Une seule source de vérité pour la version de Node, comme ça la CI et le Docker ne peuvent pas diverger. »

---

## Étape 4 — Nouveau workflow DevOps : valider les configs (1 journée)

### Pourquoi
C'est **ma partie** et aujourd'hui rien ne la vérifie. Une faute de frappe dans une règle d'alerte et Prometheus refuse de démarrer, ou pire, l'alerte ne se déclenche jamais et on ne le sait pas.

Chaque outil a son vérificateur officiel, il suffit de les lancer :
| Outil | Vérifie |
|---|---|
| `docker compose config` | le `docker-compose.yml` est valide |
| `promtool check config` | `prometheus.yml` **et** toutes les règles dans `rules/*.yml` (expressions PromQL comprises) |
| `amtool check-config` | `alertmanager.yml` |
| `hadolint` | les Dockerfiles suivent les bonnes pratiques |

On les lance **via les images Docker officielles** (même version que dans le compose) → rien à installer, et on valide avec la version exacte qui tourne en vrai.

### 4.1 Tester chaque commande en local d'abord
Depuis la racine du repo :
```bash
# Compose
docker compose config -q && echo OK

# Prometheus (le volume reproduit le montage du docker-compose)
docker run --rm --entrypoint promtool \
  -v "$PWD/devops/prometheus:/etc/prometheus:ro" \
  prom/prometheus:v3 check config /etc/prometheus/prometheus.yml

# Alertmanager
docker run --rm --entrypoint amtool \
  -v "$PWD/devops/alertmanager:/etc/alertmanager:ro" \
  prom/alertmanager:v0.35.0 check-config /etc/alertmanager/alertmanager.yml

# Dockerfiles
docker run --rm -i hadolint/hadolint:v2.12.0 < backend/Dockerfile
docker run --rm -i hadolint/hadolint:v2.12.0 < devops/nginx/Dockerfile
```
Si une commande échoue en local, corriger **avant** d'écrire le workflow : c'est plus rapide que de débugger en pushant.

> Astuce : casser volontairement une règle (ex. `expr: rate(foo[5m] > 1` sans parenthèse fermante) et relancer `promtool` → voir l'erreur. C'est une bonne démo pour l'évaluation.

### 4.2 Créer `.github/workflows/ci_devops.yml`
```yaml
name: CI DevOps

on:
  push:
    branches: [ "main" ]
    paths:
      - "devops/**"
      - "docker-compose.yml"
      - "backend/Dockerfile"
      - ".github/workflows/ci_devops.yml"
  pull_request:
    branches: [ "main" ]
    paths:
      - "devops/**"
      - "docker-compose.yml"
      - "backend/Dockerfile"
      - ".github/workflows/ci_devops.yml"

permissions:
  contents: read

concurrency:
  group: devops-${{ github.ref }}
  cancel-in-progress: true

jobs:
  validate-configs:
    runs-on: ubuntu-24.04
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1

      # Les fichiers secrets ne sont pas dans Git (et c'est voulu) :
      # on crée des versions factices pour que les outils puissent lire la config.
      - name: Create dummy secrets
        run: |
          cp backend/.env.example backend/.env
          cp devops/.env.example devops/.env
          mkdir -p bdd/server/srcs/secrets
          echo "dummy" > bdd/server/srcs/secrets/secretsPostGres_Password
          echo "https://discord.com/api/webhooks/dummy" > devops/alertmanager/discord_webhook

      - name: Validate docker-compose.yml
        run: docker compose config -q

      - name: Validate Prometheus config and alert rules
        run: |
          docker run --rm --entrypoint promtool \
            -v "$PWD/devops/prometheus:/etc/prometheus:ro" \
            prom/prometheus:v3 check config /etc/prometheus/prometheus.yml

      - name: Validate Alertmanager config
        run: |
          docker run --rm --entrypoint amtool \
            -v "$PWD/devops/alertmanager:/etc/alertmanager:ro" \
            prom/alertmanager:v0.35.0 check-config /etc/alertmanager/alertmanager.yml

      - name: Lint Dockerfiles (hadolint)
        run: |
          docker run --rm -i hadolint/hadolint:v2.12.0 < backend/Dockerfile
          docker run --rm -i hadolint/hadolint:v2.12.0 < devops/nginx/Dockerfile
```

### Pour l'expliquer
« Chaque modification de l'infra est validée par les outils officiels de Prometheus, Alertmanager et Docker avant d'être mergée. Comme les secrets ne sont pas dans Git, la CI crée des valeurs factices. »

---

## Étape 5 — Construire les images Docker en CI (½ journée)

### Pourquoi
Le frontend peut compiler en CI mais l'image nginx peut quand même casser (mauvais `COPY`, conf nginx absente…). Construire les **vraies images** prouve que `make` marchera chez tout le monde.
C'est le premier pas de la CD : une image construite automatiquement est une image qu'on pourrait livrer.

### À faire
Ajouter un **deuxième job** dans `ci_devops.yml` (même niveau d'indentation que `validate-configs`) :
```yaml
  build-images:
    runs-on: ubuntu-24.04
    timeout-minutes: 15
    needs: validate-configs     # inutile de builder si la config est déjà fausse
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1

      - name: Create dummy secrets
        run: |
          cp backend/.env.example backend/.env
          cp devops/.env.example devops/.env
          mkdir -p bdd/server/srcs/secrets
          echo "dummy" > bdd/server/srcs/secrets/secretsPostGres_Password

      - name: Build backend and nginx images
        run: docker compose build backend nginx
```
Et ajouter `"frontend/**"` dans les deux listes `paths:` du workflow, car l'image nginx contient le build du front.

Tester en local : `docker compose build backend nginx`.

> Pourquoi pas `docker compose up` pour tester la stack entière ? Au démarrage, le backend crée la BDD et appelle l'API IGDB/Twitch (`recover_igdb.py`), ce qui demande de vrais identifiants. Trop compliqué pour le gain → on s'arrête au build.

### Pour l'expliquer
« Le job `build-images` ne tourne que si la validation passe (`needs:`), et il construit exactement les images du docker-compose. »

---

## Étape 6 — Dependabot : mises à jour automatiques (30 min)

### Pourquoi
Nos images Docker et nos actions GitHub sont **épinglées par digest/SHA** (c'est bien pour la sécurité), mais du coup elles ne se mettent jamais à jour toutes seules → on accumule des failles connues (CVE).
Dependabot ouvre automatiquement une PR quand une nouvelle version sort → **la CI des étapes 2 à 5 vérifie la PR** → on merge si c'est vert. C'est là que la CI et la CD se rejoignent.

### À faire
Créer `.github/dependabot.yml` :
```yaml
version: 2
updates:
  - package-ecosystem: "github-actions"
    directory: "/"
    schedule:
      interval: "weekly"

  - package-ecosystem: "docker-compose"     # images de docker-compose.yml
    directory: "/"
    schedule:
      interval: "weekly"

  - package-ecosystem: "docker"             # images FROM des Dockerfiles
    directories: ["/backend", "/devops/nginx"]
    schedule:
      interval: "weekly"

  - package-ecosystem: "uv"
    directory: "/backend"
    schedule:
      interval: "weekly"

  - package-ecosystem: "npm"
    directory: "/frontend"
    schedule:
      interval: "weekly"
    open-pull-requests-limit: 5             # éviter d'être noyé sous les PR
```
Après le merge sur `main`, les PR apparaissent dans l'onglet *Pull requests* (vérifier dans *Insights → Dependency graph → Dependabot*).

### Pour l'expliquer
« Dependabot propose les mises à jour, la CI les valide, un humain merge. On garde la sécurité de l'épinglage sans le risque d'avoir des versions obsolètes. »

---

## Étape 7 — Protéger la branche `main` (15 min, dans l'interface GitHub)

### Pourquoi
Sans ça, la CI est juste **informative** : n'importe qui peut push directement sur `main` ou merger une PR rouge. La protection rend la CI **obligatoire**.

### À faire
*Settings → Rules → Rulesets → New branch ruleset* (il faut être admin du repo, sinon demander au propriétaire) :
- Target : `main`
- ✅ **Restrict deletions**
- ✅ **Block force pushes**
- ✅ **Require a pull request before merging** → 1 approbation

> ⚠️ Piège à connaître : si on coche « Require status checks » avec nos workflows, une PR qui ne touche que le frontend restera bloquée en attente de la CI backend, qui ne se lance jamais à cause du filtre `paths:`. Pour rester simple : **ne pas exiger les status checks**, et juste se mettre d'accord dans l'équipe pour ne pas merger une PR rouge.

### Pour l'expliquer
« Personne ne push directement sur `main` : tout passe par une PR relue par quelqu'un d'autre, avec la CI visible dessus. »

---

## Récap final (ce que je pourrai montrer)

```
Push / PR
   │
   ├── ci_backend.yml   → uv sync --frozen → ruff → pytest
   ├── ci_frontend.yml  → npm ci → lint → build (Node 22)
   └── ci_devops.yml
         ├── validate-configs → compose config, promtool, amtool, hadolint
         └── build-images     → docker compose build   (needs: validate-configs)

Chaque semaine : Dependabot ouvre des PR → la CI ci-dessus les vérifie
main : protégée, merge uniquement par PR relue
```

### Checklist
- [ ] Étape 1 — `.gitignore` corrigé
- [ ] Étape 2 — Ruff + pytest dans la CI backend
- [ ] Étape 3 — Node 22 via `.nvmrc`
- [ ] Étape 4 — `ci_devops.yml` : validation des configs
- [ ] Étape 5 — build des images en CI
- [ ] Étape 6 — `dependabot.yml`
- [ ] Étape 7 — ruleset sur `main`

### Si j'ai du temps en plus (dans cet ordre)
1. `promtool test rules` : de vrais tests unitaires des alertes (on simule une série de valeurs et on vérifie que l'alerte se déclenche).
2. `gitleaks` pour détecter un secret commité par erreur.
3. `trivy image` pour scanner les failles des images construites à l'étape 5.
