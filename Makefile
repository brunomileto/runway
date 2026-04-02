.PHONY: audit check fmt fmt-check install-hooks lint refactor-check security setup sonar sonar-down sonar-setup sonar-up structure test

setup:
	uv sync
	make install-hooks
	make sonar-up
	make sonar-setup

install-hooks:
	bash scripts/install-hooks.sh

refactor-check:
	uv run python scripts/refactor_check.py

sonar-up:
	@if docker ps --format '{{.Names}}' | grep -q '^sonarqube$$'; then \
		echo "SonarQube already running at http://localhost:9000"; \
	else \
		docker compose up -d sonarqube; \
		echo "Waiting for SonarQube (up to 2 minutes on first start)..."; \
		until curl -sf http://localhost:9000/api/system/status | grep -q '"status":"UP"'; do \
			printf '.'; sleep 3; \
		done; \
		echo ""; \
		echo "SonarQube ready at http://localhost:9000"; \
	fi

sonar-down:
	docker compose down sonarqube

sonar:
	uv run python scripts/sonar_check.py

sonar-setup:
	uv run python scripts/sonar_setup.py

setup:
	pnpm install

check:
	pnpm run check
	make audit
	make security
	make sonar

lint:
	pnpm run lint

fmt:
	pnpm run fmt

fmt-check:
	pnpm run fmt:check

test:
	pnpm run test

audit:
	pnpm audit --prod --audit-level=high

security:
	uv run semgrep --config=p/typescript --config=p/react --error .

structure:
	pnpm run structure

refactor-check:
	uv run python scripts/refactor_check.py
