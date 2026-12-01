# CI/CD — Ce qu'on peut faire sur le projet

*État des lieux et idées, rédigé le 26/11*

## Ce qui existe déjà

| Workflow | Ce qu'il fait | Limites |
|---|---|---|
| `.github/workflows/ci_backend.yml` | checkout + `uv sync` | Ruff et pytest sont commentés → le job ne vérifie rien à part « les dépendances s'installent » |
| `.github/workflows/ci_frontend.yml` | `npm ci` + lint + build + test | Node **20** en CI alors que le Dockerfile nginx build avec Node **22** ; pas de script `test` dans `package.json` donc l'étape ne fait rien |

Points déjà bien faits : actions épinglées par SHA, `permissions: contents: read`, `concurrency` + `cancel-in-progress`, `timeout-minutes`, filtres `paths`.

---

## 1. CI — Qualité du code

### Backend (FastAPI / uv)
- **Réactiver Ruff** : `ruff check` (lint) + `ruff format --check` (formatage). Ajouter une section `[tool.ruff]` dans `pyproject.toml`.
- **Typage** : `mypy` ou `pyright` (pydantic + SQLAlchemy 2 sont bien typés).
- **Tests** : réactiver `uv run pytest`. Il n'existe qu'un seul fichier (`backend/app/auth/test_auth.py`) → créer un vrai dossier `tests/`.
- **Base de test** : lancer un service `postgres:14` dans le job (`services:` de GitHub Actions) pour les tests d'intégration.
- **Migrations Alembic** : `alembic upgrade head` sur une base vide, puis `alembic check` pour détecter un modèle modifié sans migration.
- **Couverture** : `pytest-cov` + rapport en artefact (ou commentaire sur la PR).
- **Séparer les deps de dev** : `pytest` est dans les dépendances principales → le mettre dans `[dependency-groups] dev` pour ne pas l'embarquer dans l'image prod.

### Frontend (React / Vite / TS)
- **Aligner la version de Node** sur celle du Dockerfile (22), idéalement via un fichier `.nvmrc` lu par `setup-node` (`node-version-file`).
- **Type-check** : déjà fait par `tsc -b` dans `npm run build`, OK.
- **Tests unitaires** : ajouter Vitest (s'intègre directement avec Vite) + un script `test`.
- **Tests E2E** : Playwright sur la stack complète (voir section 3).
- **Formatage** : Prettier en `--check`.
- **Artefact** : uploader `dist/` pour le réutiliser plus tard (déploiement, preview).

### Pre-commit (local + CI)
- Un `.pre-commit-config.yaml` (ruff, prettier, yamllint, hadolint, gitleaks…) lancé en local **et** en CI → mêmes règles partout.

---

## 2. CI — Infra / DevOps (ma partie)

### Docker
- **Lint des Dockerfiles** : `hadolint` sur `backend/Dockerfile` et `devops/nginx/Dockerfile`.
- **Build des images en CI** avec `docker/build-push-action` + cache GitHub Actions (`cache-from: type=gha`) → on vérifie que les images se construisent à chaque PR.
- **Valider le compose** : `docker compose config -q` (détecte les erreurs de syntaxe / variables manquantes).
- **Smoke test de la stack** : `docker compose up -d --wait` (attend les healthchecks déjà définis), puis `curl` sur `/metrics` du backend et sur nginx, puis `down -v`.
  - Il faudra générer des secrets factices en CI (`pg_pass`, `.env`) à partir des `.env.example`.

### Observabilité (Prometheus / Alertmanager / Grafana)
- **Valider la config Prometheus** : `promtool check config devops/prometheus/prometheus.yml`.
- **Valider les règles d'alerte** : `promtool check rules devops/prometheus/rules/*.yml`.
- **Tester les alertes unitairement** : `promtool test rules` avec des fichiers de test (séries simulées → on vérifie que `HostHighCpu`, etc. se déclenchent bien).
- **Valider Alertmanager** : `amtool check-config devops/alertmanager/alertmanager.yml`.
- **Valider les dashboards Grafana** : au minimum `jq empty` sur chaque JSON ; mieux, vérifier qu'il n'y a pas d'UID de datasource codé en dur.
- **Valider la conf nginx** : `nginx -t` dans le conteneur buildé.
- **Lint YAML** : `yamllint` sur `devops/` et `.github/`.
- **Lint des workflows** : `actionlint` sur `.github/workflows/`.

### WAF
- Lancer les scripts existants `server-nginx-waf/tests/attacks.py` et `legit.py` contre la stack en CI :
  - les attaques doivent être bloquées (403),
  - le trafic légitime doit passer (pas de faux positifs).

---

## 3. CI — Tests de la stack complète
- **E2E** : Playwright contre `docker compose up` (login, OAuth mocké, parcours principal).
- **Tests d'API** : appeler les routes avec un client HTTP (pytest + httpx) ou valider le schéma OpenAPI généré par FastAPI (`schemathesis`).
- **Tests de charge légers** : `k6` sur quelques endpoints → bonus : on voit les métriques monter dans les dashboards Grafana.

---

## 4. CI — Sécurité (DevSecOps)
- **Détection de secrets** : `gitleaks` sur chaque PR (le projet manipule un webhook Discord, des mots de passe Postgres, des clés OAuth).
- **Scan des dépendances** : `pip-audit` / `uv` + `npm audit --audit-level=high`.
- **Scan des images Docker** : `trivy image` (CVE dans les images de base) et `trivy config` (mauvaises pratiques Dockerfile / compose).
- **SAST** : CodeQL (gratuit sur GitHub pour Python et JS/TS) ou `semgrep`.
- **Dependabot / Renovate** : mises à jour automatiques des deps npm, uv, des images Docker (les digests `@sha256` sont déjà épinglés → Renovate sait les mettre à jour) et des actions GitHub (épinglées par SHA aussi).
- **SBOM** : générer un SBOM des images avec `syft` (optionnel, mais très « pro »).

### À corriger côté `.gitignore` (repéré en préparant cette note)
- `devops/alertmanager/discord_webhook` n'est **pas** ignoré → risque de commit du webhook.
- `.gitignore` contient `devops/prom_data/` alors que le dossier s'appelle `devops/prometheus_data/`.

---

## 5. CD — Livraison / Déploiement

### Publication des images
- Sur merge dans `main` : build + push des images sur **GHCR** (`ghcr.io/<org>/transcendence-backend`, `-nginx`).
- Tags : SHA du commit + `latest` ; sur tag git `v*` → tag sémantique (`v1.2.0`).
- Le `docker-compose.yml` peut alors utiliser `image:` au lieu de `build:` (avec un `docker-compose.override.yml` pour le dev local).

### Déploiement
Selon ce qu'on a comme cible :
- **VM / serveur** : job qui se connecte en SSH (clé dans les GitHub Secrets) et fait `docker compose pull && docker compose up -d`.
- **Environnements GitHub** (`staging`, `production`) avec approbation manuelle avant la prod.
- **Migrations** : lancer `alembic upgrade head` comme étape dédiée avant de redémarrer le backend.
- **Vérification post-déploiement** : attendre les healthchecks, puis requête sur l'appli ; si échec → rollback vers l'image précédente (tag SHA).
- **Annotation Grafana** : envoyer une annotation « déploiement vX » via l'API Grafana → on voit les déploiements sur les dashboards.
- **Notification Discord** : on a déjà un webhook pour Alertmanager, on peut réutiliser le même principe pour notifier les déploiements / échecs de CI.

### Releases
- **Release automatique** : `release-please` ou `semantic-release` à partir des messages de commit (Conventional Commits) → changelog généré.
- **Lint des messages de commit** : `commitlint` sur les PR.

---

## 6. Organisation du repo / GitHub
- **Branch protection** sur `main` : PR obligatoire, CI verte obligatoire, au moins 1 review.
- **CODEOWNERS** : `devops/` → moi, `backend/` → équipe back, `frontend/` → équipe front.
- **Templates** de PR et d'issues.
- **Workflows réutilisables** (`workflow_call`) pour ne pas dupliquer checkout / setup.
- **Un workflow CI devops** dédié avec `paths: devops/**, docker-compose.yml, server-nginx-waf/**`.
- **Badges** de statut CI dans le `README.md`.

---

## Ordre conseillé (du plus rentable au plus avancé)

1. Réactiver Ruff + pytest backend, aligner Node 22 côté front. *(rapide, gros gain)*
2. Workflow DevOps : `promtool` / `amtool` / `hadolint` / `docker compose config` / `actionlint`.
3. Build des images Docker en CI + smoke test `docker compose up --wait`.
4. Sécurité : gitleaks + trivy + Dependabot/Renovate (+ fix du `.gitignore`).
5. Tests WAF en CI (scripts déjà existants).
6. Push des images sur GHCR au merge sur `main`.
7. Déploiement (si on a une cible) + annotations Grafana + notif Discord.
8. Bonus : E2E Playwright, k6, release automatique, SBOM.
