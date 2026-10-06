.PHONY: help setup dev build test lint clean seed migrate

# Default target
help: ## Show this help
	@echo "CRM Platform — Available Commands"
	@echo "================================="
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

# ─── Setup ────────────────────────────────────────────────────────────────────
setup: ## Initial project setup
	@echo "Setting up CRM Platform..."
	@cp -n .env.example .env 2>/dev/null || true
	@cd packages/backend && python -m venv venv && . venv/bin/activate && pip install -r requirements.txt
	@cd packages/frontend && npm install
	@echo "Setup complete. Edit .env with your configuration."

setup-backend: ## Setup backend only
	@cd packages/backend && python -m venv venv && . venv/bin/activate && pip install -r requirements.txt

setup-frontend: ## Setup frontend only
	@cd packages/frontend && npm install

# ─── Development ──────────────────────────────────────────────────────────────
dev: ## Start development environment with Docker
	docker compose -f docker-compose.dev.yml up --build

dev-backend: ## Start backend dev server
	cd packages/backend && python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

dev-frontend: ## Start frontend dev server
	cd packages/frontend && npm run dev

dev-worker: ## Start Celery worker
	cd packages/backend && celery -A app.workers.celery_app worker --loglevel=info

dev-beat: ## Start Celery Beat scheduler
	cd packages/backend && celery -A app.workers.celery_app beat --loglevel=info

# ─── Database ─────────────────────────────────────────────────────────────────
migrate: ## Run database migrations
	cd packages/backend && alembic upgrade head

migrate-create: ## Create a new migration (usage: make migrate-create MSG="description")
	cd packages/backend && alembic revision --autogenerate -m "$(MSG)"

migrate-rollback: ## Rollback last migration
	cd packages/backend && alembic downgrade -1

migrate-history: ## Show migration history
	cd packages/backend && alembic history

seed: ## Seed database with initial data
	cd packages/backend && python -m scripts.seed_database

# ─── Testing ──────────────────────────────────────────────────────────────────
test: ## Run all tests
	@echo "Running backend tests..."
	cd packages/backend && python -m pytest -v
	@echo "Running frontend tests..."
	cd packages/frontend && npm test

test-backend: ## Run backend tests
	cd packages/backend && python -m pytest -v

test-backend-cov: ## Run backend tests with coverage
	cd packages/backend && python -m pytest --cov=app --cov-report=html -v

test-frontend: ## Run frontend tests
	cd packages/frontend && npm test

# ─── Lint & Format ───────────────────────────────────────────────────────────
lint: ## Run all linters
	@echo "Linting backend..."
	cd packages/backend && ruff check . && ruff format --check .
	@echo "Linting frontend..."
	cd packages/frontend && npm run lint

lint-fix: ## Fix linting issues
	cd packages/backend && ruff check --fix . && ruff format .
	cd packages/frontend && npm run lint:fix

# ─── Build ────────────────────────────────────────────────────────────────────
build: ## Build production images
	docker compose -f docker-compose.prod.yml build

build-frontend: ## Build frontend for production
	cd packages/frontend && npm run build

# ─── Docker ───────────────────────────────────────────────────────────────────
docker-up: ## Start all services
	docker compose up -d

docker-down: ## Stop all services
	docker compose down

docker-logs: ## View logs
	docker compose logs -f

docker-clean: ## Remove all containers, volumes, and images
	docker compose down -v --rmi all

# ─── Production ───────────────────────────────────────────────────────────────
prod: ## Start production environment
	docker compose -f docker-compose.prod.yml up -d

prod-down: ## Stop production environment
	docker compose -f docker-compose.prod.yml down

# ─── Utilities ────────────────────────────────────────────────────────────────
clean: ## Clean build artifacts
	find . -type d -name "__pycache__" -exec rm -rf {} + 2>/dev/null || true
	find . -type d -name ".pytest_cache" -exec rm -rf {} + 2>/dev/null || true
	find . -type d -name ".mypy_cache" -exec rm -rf {} + 2>/dev/null || true
	find . -type d -name ".ruff_cache" -exec rm -rf {} + 2>/dev/null || true
	find . -type d -name "node_modules" -exec rm -rf {} + 2>/dev/null || true
	find . -type d -name ".next" -exec rm -rf {} + 2>/dev/null || true
	find . -type d -name "htmlcov" -exec rm -rf {} + 2>/dev/null || true

health: ## Check service health
	@bash scripts/health_check.sh

backup: ## Backup database
	@bash scripts/backup_database.sh
