COMPOSE = docker compose -f docker-compose.yml
COMPOSE_DEV = docker compose -f docker-compose.dev.yml

.PHONY: all dev dev_and_monitoring dev-stop dev-restart dev-logs backup restore up start stop down restart logs deleted-images deleted-container-volume

all:
	$(COMPOSE) up -d --build

dev:
	$(COMPOSE_DEV) up -d --build

dev_and_monitoring:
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





