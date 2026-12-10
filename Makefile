COMPOSE = docker compose -f docker-compose.yml

all:
	$(COMPOSE) up -d --build

.PHONY: dev
dev:
	docker compose -f docker-compose.dev.yml up -d

dev_and_monitoring:
	docker compose -f docker-compose.dev.yml --profile monitoring - up -d

dev-stop:
	docker compose -f docker-compose.dev.yml down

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

up:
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





