ROOT_DIR := $(shell dirname $(realpath $(firstword $(MAKEFILE_LIST))))
IMAGE_NAME := nova
PORT := 3000
RAILWAY_SERVICE := nova
ENV_PROD := .env.prod

.PHONY: help install install-ci \
	dev dev-clean build build-standalone start \
	typecheck lint test test-watch test-coverage test-e2e test-e2e-install \
	content-validate security-check test-security eval-offline \
	db-test db-migrations \
	performance-check performance-baseline env-validate release-check release-manifest \
	docker-build docker-run \
	stop kill-port clean \
	deploy deploy-ensure deploy-vars deploy-up deploy-logs deploy-status

help: ## Show this help
	@grep -E '^[a-zA-Z0-9_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-22s\033[0m %s\n", $$1, $$2}'

# ── Install ──────────────────────────────────────────────────
# Nova is a single Next.js app (no npm workspaces), so there is no
# frontend/backend split to install separately.

install: ## Install dependencies
	cd $(ROOT_DIR) && npm install

install-ci: ## Clean, reproducible install from package-lock (matches Docker/CI)
	cd $(ROOT_DIR) && npm ci

# ── Development ──────────────────────────────────────────────

dev: kill-port ## Start the Next.js dev server on port 3000
	cd $(ROOT_DIR) && npm run dev

dev-clean: kill-port clean ## Start the dev server after clearing the .next cache
	cd $(ROOT_DIR) && npm run dev

# ── Build ────────────────────────────────────────────────────

build: ## Build the Next.js app for production
	cd $(ROOT_DIR) && npm run build

build-standalone: build ## Alias for build (Next output: "standalone" — see Dockerfile)

start: ## Serve the production build locally on port 3000
	cd $(ROOT_DIR) && npm run start

# ── Type Checking, Lint and Tests ────────────────────────────

typecheck: ## Type-check the whole project (tsc --noEmit)
	cd $(ROOT_DIR) && npx tsc --noEmit

lint: ## Run ESLint (fails on any warning)
	cd $(ROOT_DIR) && npm run lint

test: ## Run unit tests (vitest) once
	cd $(ROOT_DIR) && npm run test

test-watch: ## Run unit tests in watch mode
	cd $(ROOT_DIR) && npm run test:watch

test-coverage: ## Run unit tests with coverage
	cd $(ROOT_DIR) && npm run test:coverage

test-e2e: ## Run Playwright end-to-end tests
	cd $(ROOT_DIR) && npm run test:e2e

test-e2e-install: ## Install the Playwright Chromium browser
	cd $(ROOT_DIR) && npm run test:e2e:install

# ── Checks & Validation ──────────────────────────────────────
# Nova has NO database (it stores data in the browser:
# NEXT_PUBLIC_NOVA_DATA_MODE=local), so there are no Prisma/db targets.
# These are Nova's equivalent project checks.

content-validate: ## Validate learning content
	cd $(ROOT_DIR) && npm run content:validate

security-check: ## Run the static security check script
	cd $(ROOT_DIR) && npm run security:check

test-security: ## Run the security test suite
	cd $(ROOT_DIR) && npm run test:security

eval-offline: ## Run the offline evaluation suite
	cd $(ROOT_DIR) && npm run eval:all:offline

performance-check: ## Check performance against the saved baseline
	cd $(ROOT_DIR) && npm run performance:check

performance-baseline: ## Update the saved performance baseline
	cd $(ROOT_DIR) && npm run performance:baseline

env-validate: ## Validate required environment variables
	cd $(ROOT_DIR) && npm run env:validate

release-check: ## Run the pre-release readiness checks
	cd $(ROOT_DIR) && npm run release:check

release-manifest: ## Generate the release manifest
	cd $(ROOT_DIR) && npm run release:manifest

# ── Database (Supabase Postgres) ─────────────────────────────
# Migrations live in supabase/migrations/. db-test applies the shim + all
# migrations to a throwaway local Postgres and runs the RLS/ownership suite —
# real DB evidence, no mocks. Requires local Postgres 16 (initdb/psql on PATH).

db-test: ## Apply migrations to a throwaway Postgres and run the RLS suite
	cd $(ROOT_DIR) && bash supabase/tests/run.sh

db-migrations: ## List the versioned SQL migrations in order
	@ls -1 $(ROOT_DIR)/supabase/migrations/*.sql

# ── Docker ───────────────────────────────────────────────────

docker-build: ## Build the production Docker image
	cd $(ROOT_DIR) && docker build -t $(IMAGE_NAME) .

docker-run: ## Run the production image on port 3000 (reads .env; set SITE_GATE_PASSWORD there to gate)
	cd $(ROOT_DIR) && docker run --rm -p $(PORT):$(PORT) --env-file .env -e NODE_ENV=production $(IMAGE_NAME)

# ── Utilities ────────────────────────────────────────────────

stop: kill-port ## Stop any process on the app port 3000

kill-port: ## Stop any process on the app port 3000
	@lsof -ti :$(PORT) | xargs kill 2>/dev/null || true

clean: ## Remove the .next build cache
	@rm -rf $(ROOT_DIR)/.next
	@echo "Removed .next"

# ── Railway Deployment ───────────────────────────────────────

deploy: deploy-ensure deploy-vars deploy-up ## Link Railway, upload variables, and deploy

deploy-ensure: ## Create or link a Railway project and service
	@if ! railway status >/dev/null 2>&1; then \
		echo "No Railway project is linked. Starting Railway setup..."; \
		railway init; \
	fi
	@if railway service list 2>&1 | grep -qi "no services"; then \
		echo "No service found. Creating one..."; \
		railway add --service $(RAILWAY_SERVICE) --variables "NODE_ENV=production" --json; \
		railway service link $(RAILWAY_SERVICE); \
	else \
		echo "Railway service already exists."; \
	fi

deploy-vars: ## Upload $(ENV_PROD) values to the linked Railway service
	@test -f $(ROOT_DIR)/$(ENV_PROD) || (echo "Missing $(ENV_PROD). Create it with your production env values (it is gitignored)."; exit 1)
	@echo "Uploading production environment values to Railway from $(ENV_PROD)..."
	@cd $(ROOT_DIR) && grep -v '^#' $(ENV_PROD) | grep -v '^$$' | awk -F= '{ \
		key=$$1; \
		val=substr($$0, index($$0, "=") + 1); \
		gsub(/^"|"$$/, "", val); \
		gsub(/^'"'"'|'"'"'$$/, "", val); \
		print key "=" val \
	}' > /tmp/nova-railway-vars.env
	cd $(ROOT_DIR) && railway variables set $$(tr '\n' ' ' < /tmp/nova-railway-vars.env)
	@rm -f /tmp/nova-railway-vars.env

deploy-up: ## Deploy the current working directory to Railway
	cd $(ROOT_DIR) && railway up

deploy-logs: ## Tail logs from the Railway service
	cd $(ROOT_DIR) && railway logs

deploy-status: ## Show the linked Railway project/service status
	cd $(ROOT_DIR) && railway status
