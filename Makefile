COMPOSE = docker compose -f docker-compose.yml
COMPOSE_DEV = docker compose -f docker-compose.dev.yml
COMPOSE_SERV = docker compose -f docker-compose.devserv.yml
ENV_DIR = env_files/
POSTGRE_PASS = bdd/server/srcs/secrets/secretsPostGres_Password
DISCORD_WEBHOOK = devops/alertmanager/discord_webhook

CERT_DIR = devops/nginx/certs
CERT_KEY = $(CERT_DIR)/server.key
CERT_CRT = $(CERT_DIR)/server.crt
CERT_SAN = DNS:localhost,IP:127.0.0.1,DNS:mygatchagames.duckdns.org

.PHONY: all dev certs dev_and_monitoring dev-stop dev-restart dev-logs backup restore up start stop down restart logs deleted-images deleted-container-volume setup check-setup

all: check-setup
	$(COMPOSE) up -d --build

dev: check-setup
	$(COMPOSE_DEV) up -d --build
run-server: check-setup
	$(COMPOSE_SERV) --profile server up -d

run-server-all-update:
	$(COMPOSE_SERV) --profile server up -d --build

update-container-server-and-cut-all:
	@if [ -z "$(c)" ]; then echo "Usage: make update-container-server-and-cut-all c=<service>"; exit 1; fi
	$(COMPOSE_SERV) --profile server stop
	$(COMPOSE_SERV) --profile server rm -f $(c)
	$(COMPOSE_SERV) --profile server build $(c)
	$(MAKE) run-server

update-container-server:
	@if [ -z "$(c)" ]; then echo "Usage: make update-container-server c=<service>"; exit 1; fi
	$(COMPOSE_SERV) --profile server stop $(c)
	$(COMPOSE_SERV) --profile server up --build -d --no-deps $(c)


dev_and_monitoring: check-setup
	$(COMPOSE_DEV) --profile monitoring up -d --build

dev-stop:
	$(COMPOSE_DEV) --profile monitoring down --remove-orphans

dev-restart:
	$(MAKE) dev-stop
	$(MAKE) dev

dev-logs:
	$(COMPOSE_DEV) --profile monitoring logs -f

backup:
	$(COMPOSE) exec backup ./backup-scripts/backup-instant.sh

restore:
	if [ -f "$(FILE)" ]; then \
		$(COMPOSE) up -d db; \
		$(COMPOSE) stop postgres-exporter backend; \
		$(COMPOSE) exec -T db pg_restore -U user -d postgres --exit-on-error --clean --if-exists --create < "$(FILE)"; \
		$(COMPOSE) up -d backend postgres-exporter; \
	else \
		echo "Need to specify a FILE in order to restore the database"; \
		exit 1; \
	fi

up: check-setup
	$(COMPOSE) up -d

start:
	$(COMPOSE) start

stop:
	$(COMPOSE) stop

down:
	$(COMPOSE) down

restart: down all

logs:
	$(COMPOSE) logs

deleted-images:
	docker rmi -f $$(docker images -aq)
#Source - https://stackoverflow.com/a/44785784
# Posted by techtabu, modified by community. See post 'Timeline' for change history
# Retrieved 2026-12-09, License - CC BY-SA 4.0

deleted-container-volume:
	docker rm -vf $$(docker ps -aq)
# Source - https://stackoverflow.com/a/44785784
# Posted by techtabu, modified by community. See post 'Timeline' for change history
# Retrieved 2026-12-09, License - CC BY-SA 4.0

setup: $(ENV_DIR) $(POSTGRE_PASS) $(DISCORD_WEBHOOK)

$(ENV_DIR):
	@mkdir -p $@
	@mkdir -p $(ENV_DIR)/backend/
	@mkdir -p $(ENV_DIR)/devops/
	@mkdir -p $(ENV_DIR)/blockchain/
	@echo "Dossier des .env cree, veuillez copier les trois fichiers .env dans les dossiers correspondants dans env_files/"

$(POSTGRE_PASS):
	@mkdir -p $(dir $@)
	@touch $@
	@chmod 600 $@
	@echo "Fichier $@ cree, veuillez mettre le password bdd à l'interieur."

$(DISCORD_WEBHOOK):
	@mkdir -p $(dir $@)
	@read -p "Rentrez l'URL du webhook Discord (touche entree pour desactiver) : " url; \
	printf '%s' "$${url:-https://discord.com/api/webhooks/0000000000000000/test}" > $@
	@chmod 600 $@
	@echo "Discord Webhook linked : $@"

certs: $(CERT_CRT)

$(CERT_CRT):
	@mkdir -p $(CERT_DIR)
	@openssl req -x509 \
	-nodes \
	-days 365 \
	-newkey rsa:2048 \
	-out $(CERT_CRT) \
	-keyout $(CERT_KEY) \
	-subj "/C=FR/ST=RH/L=Lyon/O=42/OU=42/CN=mygatchagames.duckdns.org" \
	-addext "subjectAltName=$(CERT_SAN)"
	@chmod 600 $(CERT_KEY)
	@echo "Certificat autosigned created in $(CERT_DIR)"

# copy-envs: $(ENV_DIR)backend.env $(ENV_DIR)devops.env $(ENV_DIR)blockchain.env

# $(ENV_DIR)backend.env: | $(ENV_DIR)
# 	@cp backend/.env.example $@
# 	@chmod 600 $@
# 	@echo "$@ cree a partir de backend/env.example"

# $(ENV_DIR)devops.env: | $(ENV_DIR)
# 	@cp devops/.env.example $@
# 	@chmod 600 $@
# 	@echo "$@ cree a partir de devops/env.example"

# $(ENV_DIR)blockchain.env: | $(ENV_DIR)
# 	@cp blockchain/backend/.env.example $@
# 	@chmod 600 $@
# 	@echo "$@ cree a partir de blockchain/backend/env.example"

check-setup: certs
	@if [ ! -f "$(POSTGRE_PASS)" ] || [ ! -f "$(DISCORD_WEBHOOK)" ] || [ ! -f "$(ENV_DIR)/backend/.env" ] || [ ! -f "$(ENV_DIR)/devops/.env" ] || [ ! -f "$(ENV_DIR)/blockchain/.env" ] || [ ! -s "$(POSTGRE_PASS)" ] ; then \
		echo "Certains fichiers de configuration manquants, lancer 'make setup' et remplissez correctement ces fichiers"; \
		exit 1; \
	fi





