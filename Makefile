COMPOSE = docker compose -f docker-compose.yml

all:
	$(COMPOSE) up -d --build

.PHONY: dev
dev:
	docker compose -f docker-compose.dev.yml up -d --build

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
