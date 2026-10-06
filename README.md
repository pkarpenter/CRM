# ForgeCraft CRM — Production Manufacturing Execution & Enterprise Workflow Platform

A production-grade, enterprise manufacturing CRM and workflow execution platform built with **FastAPI**, **SQLAlchemy 2.x (Async)**, **PostgreSQL**, **Alembic**, **Redis**, **Celery**, and **Next.js App Router (TypeScript & Tailwind CSS)**.

Designed for heavy manufacturing, fabrication, and custom equipment engineering facilities where order fulfillment spans multi-department lifecycles from technical CAD review to CNC machining, quality non-destructive testing (NDT), and site delivery.

---

## 1. System Architecture & Core Principles

```
┌────────────────────────────────────────────────────────────────────────┐
│                   Next.js App Router (TypeScript)                      │
│     Control Tower • Sales Orders • CAD • BOM • Stores • QC • Tasks     │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ REST API (Bearer JWT)
┌───────────────────────────────────▼────────────────────────────────────┐
│                  FastAPI Modular Monolith Core                         │
│   Auth • RBAC • Workflow State Machine Engine • Request Tracking       │
├────────────────────────────────────────────────────────────────────────┤
│   Sales Orders  │  Design & CAD  │  BOM Engine   │  Inventory Ledger   │
│   Procurement   │  Production    │  QC & NDT     │  Logistics Dispatch │
│   Audit Logs    │  Notifications │  Reporting    │  Global Search      │
└─────────┬──────────────────────┬───────────────────────┬───────────────┘
          │ Async Session        │ Task Queue            │ S3 / MinIO
┌─────────▼──────────────┐ ┌─────▼────────────────┐ ┌────▼──────────────┐
│  PostgreSQL 16 Async   │ │ Redis 7 / Celery 5   │ │  Object Storage   │
│   48 Domain Tables     │ │ Background SLA Jobs  │ │ CAD Drawings, MTC │
└────────────────────────┘ └──────────────────────┘ └───────────────────┘
```

### Architectural Guarantees

1. **Server-Enforced Workflow State Machine:**
   Frontend never decides workflow transitions. All transitions pass through the backend `WorkflowEngine` which validates:
   - Transition legitimacy (`(from_status, to_status)`)
   - Granular RBAC permissions
   - Pre-condition hooks (e.g., verifying store stock, drawing approvals)
   - Emits immutable `WorkflowEvent` audit logs.

2. **Immutable Double-Entry Inventory Ledger:**
   No arbitrary column modifications for stock on hand. Warehouse stock balances follow:
   $$\text{on\_hand} = \sum(\text{INWARD}) - \sum(\text{ISSUE})$$
   $$\text{available} = \text{on\_hand} - \text{reserved}$$

3. **Contractual Delivery Milestone Integrity:**
   `original_delivery_date` on Sales Orders is **never overwritten**. All delivery revisions are recorded as distinct revision records with requested dates, justification reasons, and operator sign-offs.

4. **Comprehensive RBAC Matrix:**
   48 distinct granular permission codes across 12 functional domains with multi-role assignment and superadmin bypass.

---

## 2. Technology Stack

| Layer | Technology | Description |
|-------|------------|-------------|
| **Backend** | Python 3.11+ / FastAPI 0.115 | Fully asynchronous ASGI application, Pydantic v2 schemas |
| **ORM & DB** | SQLAlchemy 2.0 Async / Alembic | AsyncSession, declarative models, migration version control |
| **Database** | PostgreSQL 16 (or SQLite async for test/dev) | ACID transactions, foreign key cascades, composite indexing |
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript | Server & client components, rich modern enterprise design |
| **Styling** | Tailwind CSS v4, Lucide Icons | 7 curated theme presets, glassmorphism, responsive data grids |
| **Cache & Queue** | Redis 7 & Celery 5 | Asynchronous notifications, delayed SLA task monitors |
| **Auth** | JWT (access + refresh tokens), Bcrypt | SHA-256 token rotation, session invalidation, RBAC enforcement |

---

## 3. Directory Structure

```
CRM/
├── packages/
│   ├── backend/                      # FastAPI Monolith
│   │   ├── app/
│   │   │   ├── api/v1/router.py      # Unified aggregation of 18 subrouters
│   │   │   ├── common/               # Base models, ApiResponse, pagination
│   │   │   ├── core/                 # Config, DB, Security, Permissions, Models registry
│   │   │   ├── workflow/             # Workflow engine, transitions, events
│   │   │   └── modules/              # 16 Domain Modules
│   │   │       ├── auth/             # Users, roles, JWT, departments
│   │   │       ├── customers/        # Enterprise customer accounts
│   │   │       ├── masters/          # Materials, units, suppliers, categories
│   │   │       ├── sales_orders/     # Orders, line items, delivery revisions
│   │   │       ├── tasks/            # SLA tasks, holds, assignments
│   │   │       ├── design/           # CAD blueprints, revisions, approvals
│   │   │       ├── bom/              # Bill of Materials, store shortage checks
│   │   │       ├── inventory/        # Stock ledger, receipts, issues, reservations
│   │   │       ├── purchase/         # PR, PO, supplier quotations
│   │   │       ├── production/       # Job cards, shopfloor stage tracking
│   │   │       ├── quality_control/  # Checklists, NDT inspections, rework
│   │   │       ├── dispatch/         # Packaging, carriers, delivery confirmation
│   │   │       ├── notifications/    # In-app, alert notifications
│   │   │       ├── audit_logs/       # Detailed entity change logs
│   │   │       ├── attachments/      # File uploads & storage metadata
│   │   │       ├── dashboard/        # Executive Control Tower KPIs
│   │   │       ├── reports/          # Excel/PDF reporting queries
│   │   │       └── search/           # Global cross-entity search
│   │   ├── tests/                    # 100% Green Pytest Suite
│   │   ├── alembic/                  # Database migration versions
│   │   ├── requirements.txt
│   │   └── Dockerfile
│   └── frontend/                     # Next.js 15 App Router
│       ├── src/
│       │   ├── app/
│       │   │   ├── page.tsx          # Executive Control Tower Dashboard
│       │   │   ├── sales-orders/     # Orders table & Lifecycle Journey stepper
│       │   │   ├── design/           # Blueprints & CAD revision history
│       │   │   ├── bom/              # BOM matrix & Store Check engine
│       │   │   ├── inventory/        # Warehouse stock ledger & Inward/Issue modals
│       │   │   ├── production/       # Shopfloor Job cards & stage controls
│       │   │   ├── qc/               # Inspection reports & NDT verdicts
│       │   │   ├── dispatch/         # Shipping waybills & delivery confirmation
│       │   │   ├── tasks/            # Department task board & SLA countdowns
│       │   │   ├── customers/        # Client directory
│       │   │   ├── masters/          # Catalog master data
│       │   │   ├── settings/         # 7 Theme presets & RBAC inspector
│       │   │   └── login/            # Auth with 1-click evaluation personas
│       │   ├── components/layout/    # Sidebar, Header, GlobalSearchModal, NotifDrawer
│       │   ├── context/              # AuthContext (with fast persona switcher), ThemeContext
│       │   ├── lib/                  # Axios API client, mock data fallback, utils
│       │   └── types/                # Complete TypeScript domain contracts
│       ├── package.json
│       └── Dockerfile
├── scripts/
│   └── seed.py                       # Complete seed script for roles, depts, masters
├── docker-compose.yml
├── docker-compose.dev.yml
├── Makefile
└── README.md
```

---

## 4. Quick Start & Execution

### Option A: Running with Native Virtual Environment (Fastest)

#### 1. Backend Setup:
```bash
# Activate virtual environment
source .venv/bin/activate

# Seed initial roles, permissions, departments, materials, and superadmin:
python scripts/seed.py

# Run the FastAPI server:
PYTHONPATH=packages/backend uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
- Interactive Swagger API Documentation: [http://localhost:8000/docs](http://localhost:8000/docs)
- OpenAPI Schema: [http://localhost:8000/openapi.json](http://localhost:8000/openapi.json)

#### 2. Frontend Setup:
```bash
cd packages/frontend
npm run dev
```
- Next.js Web App: [http://localhost:3000](http://localhost:3000)

---

### Option B: Running with Docker Compose

```bash
# Build and start PostgreSQL, Redis, MinIO, Backend, and Frontend:
docker compose -f docker-compose.dev.yml up --build
```

---

## 5. Automated Test Suite (100% Green)

The platform includes comprehensive automated test coverage spanning authentication, customer & master data registries, and complete end-to-end sales order lifecycles:

```bash
PYTHONPATH=packages/backend pytest packages/backend/tests -v
```

**Test Verification Output:**
```
============================= test session starts ==============================
packages/backend/tests/test_auth.py::test_health_check PASSED
packages/backend/tests/test_auth.py::test_login_success PASSED
packages/backend/tests/test_auth.py::test_login_invalid_password PASSED
packages/backend/tests/test_auth.py::test_get_current_user PASSED
packages/backend/tests/test_customers_and_masters.py::test_customer_crud PASSED
packages/backend/tests/test_customers_and_masters.py::test_materials_and_units PASSED
packages/backend/tests/test_lifecycle_flow.py::test_full_sales_order_lifecycle PASSED

============================== 7 passed in 13.34s ==============================
```

---

## 6. Default Credentials & 1-Click Evaluation Personas

The system includes pre-configured personas for immediate evaluation in the frontend without typing:

| Role Persona | Email | Password | Allowed Capabilities |
|--------------|-------|----------|----------------------|
| **Super Admin** | `admin@crm.internal` | `Admin@123456` | Full system access, all 48 permissions |
| **Sales Manager** | `sales@crm.internal` | `Sales@123456` | Create orders, manage customers, book contracts |
| **Lead CAD Engineer** | `design@crm.internal` | `Design@123456` | Upload blueprints, create revisions, approve drawings |
| **Store / Warehouse Head** | `store@crm.internal` | `Store@123456` | Store check, inward GRN, issue stock to jobs |
| **Production Supervisor**| `production@crm.internal` | `Prod@123456` | Start job cards, advance stages, log hold reasons |
| **Quality Lead (QC)** | `qc@crm.internal` | `Qc@123456` | Hydrostatic/NDT inspections, pass/rework/reject |

---

## 7. License

Enterprise Commercial License — ForgeCraft Manufacturing Systems.
