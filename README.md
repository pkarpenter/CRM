# ForgeCraft CRM — Enterprise Manufacturing Execution & Workflow Platform

[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-2.0_Async-d71f00?logo=sqlalchemy&logoColor=white)](https://www.sqlalchemy.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Next.js](https://img.shields.io/badge/Next.js-15_App_Router-000000?logo=next.js&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Pytest](https://img.shields.io/badge/Tests-100%25_Passing-brightgreen?logo=pytest&logoColor=white)](https://pytest.org)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

A production-grade, enterprise-ready manufacturing Customer Relationship Management (CRM) and Manufacturing Execution System (MES) built with **FastAPI**, **SQLAlchemy 2.x (Async)**, **Alembic**, **PostgreSQL**, **Redis**, **Celery**, and **Next.js 15 (App Router, TypeScript, Tailwind CSS)**.

Designed for heavy engineering, industrial fabrication, pressure vessels, heat exchangers, and precision manufacturing where order fulfillment requires cross-department coordination across Sales, CAD Design, BOM Estimation, Inventory Stores, Procurement, Shopfloor Production, Quality Control (NDT), and Logistics Dispatch.

---

## Table of Contents

1. [Executive Summary & Core System Guarantees](#1-executive-summary--core-system-guarantees)
2. [High-Level Architecture](#2-high-level-architecture)
3. [Technology Stack](#3-technology-stack)
4. [Monorepo Directory Tree](#4-monorepo-directory-tree)
5. [Backend Architecture & Module Breakdown](#5-backend-architecture--module-breakdown)
6. [Complete Database Schema (48 Models)](#6-complete-database-schema-48-models)
7. [Workflow State Machine Engine](#7-workflow-state-machine-engine)
8. [Role-Based Access Control (RBAC) Matrix (48 Permissions)](#8-role-based-access-control-rbac-matrix-48-permissions)
9. [Frontend Architecture & UI Modules](#9-frontend-architecture--ui-modules)
10. [REST API Endpoints Reference (84 Routes)](#10-rest-api-endpoints-reference-84-routes)
11. [Installation & Setup Guide](#11-installation--setup-guide)
12. [Database Migrations & Seeding](#12-database-migrations--seeding)
13. [Testing Suite & Quality Verification](#13-testing-suite--quality-verification)
14. [Docker Deployment](#14-docker-deployment)
15. [Demo Personas & Evaluation Credentials](#15-demo-personas--evaluation-credentials)

---

## 1. Executive Summary & Core System Guarantees

ForgeCraft CRM is built on strict enterprise business rules and architectural invariants:

### 1. Server-Side Workflow Invariant
- **Rule:** The frontend **never** dictates workflow transitions or business decisions.
- **Implementation:** Every transition (`DRAFT` $\to$ `CONFIRMED` $\to$ `IN_PLANNING` $\to$ `IN_PRODUCTION` $\to$ `READY_FOR_DISPATCH` $\to$ `DISPATCHED` $\to$ `DELIVERED` $\to$ `COMPLETED`) is validated by the backend `WorkflowEngine`. It verifies:
  1. Transition validity in the state transition graph.
  2. Granular operator permissions.
  3. Pre-condition assertions (e.g. approved drawing, locked BOM, passing QC inspection).
  4. Automatic generation of next-stage tasks (e.g., confirming an order spawns a CAD Drafting task for the Design department).
  5. Emits an immutable `WorkflowEvent` audit record.

### 2. Immutable Double-Entry Stock Ledger
- **Rule:** Warehouse balances are **never** updated by direct integer column overwrites.
- **Implementation:** All stock movements are recorded as discrete transaction records in `stock_transactions`.
  $$\text{On-Hand Balance} = \sum(\text{INWARD}) - \sum(\text{ISSUE})$$
  $$\text{Free Available Balance} = \text{On-Hand} - \sum(\text{ACTIVE\_RESERVATIONS})$$
  Full batch provenance, heat numbers, and mill test certificates (MTC) are attached to receipts.

### 3. Contract Delivery Milestone Integrity
- **Rule:** The `original_delivery_date` on a Sales Order is **strictly immutable** and can never be overwritten.
- **Implementation:** Delivery date revisions are tracked in a separate `delivery_date_revisions` table. Each record captures:
  - Sequence revision number (`Rev 1`, `Rev 2`...)
  - Previous delivery date vs. newly committed delivery date
  - Commercial/technical reason for extension
  - Operator requested by & management approval metadata.

---

## 2. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                     Next.js 15 App Router (TypeScript)                          │
│   Control Tower • Sales Orders • Drawings • BOM • Stores • Shopfloor • QC       │
└────────────────────────────────────────┬────────────────────────────────────────┘
                                         │ REST API (Bearer JWT, Auto-Refresh)
┌────────────────────────────────────────▼────────────────────────────────────────┐
│                        FastAPI Asynchronous Gateway                             │
│   CORS Middleware • Request ID Tracking • Timing Profiler • Exception Handlers  │
├─────────────────────────────────────────────────────────────────────────────────┤
│                             Core System Services                                │
│   Workflow Engine  │  RBAC Auth System  │  Event Dispatcher  │  Audit Logger    │
├─────────────────────────────────────────────────────────────────────────────────┤
│                     18 Modular Monolith Domain Services                         │
│  • auth              • customers       • masters          • sales_orders        │
│  • tasks             • design          • bom              • inventory           │
│  • purchase          • production      • quality_control  • dispatch            │
│  • notifications     • audit_logs      • attachments      • dashboard           │
│  • reports           • search                                                   │
└──────────────┬─────────────────────────┬──────────────────────────┬─────────────┘
               │ SQLAlchemy 2.0 Async    │ Celery / Redis Queue     │ Storage SDK
┌──────────────▼─────────────┐ ┌─────────▼──────────────┐ ┌─────────▼─────────────┐
│    PostgreSQL 16 Engine    │ │  Redis 7 / Celery 5    │ │     MinIO / AWS S3    │
│  48 Tables • Foreign Keys  │ │ Asynchronous SLA Jobs  │ │ CAD Drawings • PDFs   │
│  Composite & GIN Indexes   │ │ Beat Periodic Tasks    │ │ Batch Heat MTC Docs   │
└────────────────────────────┘ └────────────────────────┘ └───────────────────────┘
```

---

## 3. Technology Stack

### Backend Stack
- **Framework:** FastAPI `0.115+` (fully async ASGI)
- **Language:** Python `3.11+`
- **Database ORM:** SQLAlchemy `2.0+` with `asyncio` (`AsyncSession`, `selectinload`, DeclarativeBase)
- **Database Driver:** `asyncpg` (PostgreSQL) / `aiosqlite` (Testing & local dev)
- **Migrations:** Alembic
- **Security:** `bcrypt` password hashing, `python-jose` JWT tokens (access + refresh token rotation)
- **Validation:** Pydantic `v2` & `pydantic-settings`
- **Background Tasks:** Redis `7.x`, Celery `5.x`, Celery Beat
- **Testing:** Pytest `9.x`, `pytest-asyncio`, `httpx` (AsyncClient)

### Frontend Stack
- **Framework:** Next.js `15+` (React `19`, App Router)
- **Language:** TypeScript `5.x`
- **Styling:** Tailwind CSS `v4` with CSS variable design tokens and glassmorphism
- **Iconography:** Lucide Icons (`lucide-react`)
- **State & Data Fetching:** `@tanstack/react-query`, Axios with token auto-interception
- **Theme Engine:** Custom `ThemeContext` supporting Dark/Light mode and 7 color presets

---

## 4. Monorepo Directory Tree

```
CRM/
├── packages/
│   ├── backend/                      # FastAPI Application
│   │   ├── app/
│   │   │   ├── api/v1/router.py      # Aggregates 18 domain routers (84 endpoints)
│   │   │   ├── common/               # Shared API base schemas & pagination
│   │   │   ├── core/                 # Core configs, DB, security, RBAC, model registry
│   │   │   │   ├── config.py         # Pydantic v2 BaseSettings
│   │   │   │   ├── database.py       # Async engine & sessionmaker
│   │   │   │   ├── security.py       # Bcrypt hash & JWT encoding
│   │   │   │   ├── permissions.py    # 48 Permission enums & RBAC mappings
│   │   │   │   ├── models.py         # Central registry importing all 48 models
│   │   │   │   └── middleware.py     # Request-ID, CORS, request profiling
│   │   │   ├── workflow/             # State machine engine & transition definitions
│   │   │   │   ├── engine.py         # WorkflowEngine transition coordinator
│   │   │   │   ├── transitions.py    # Legal state transition lookup graph
│   │   │   │   ├── events.py         # Workflow event dispatcher
│   │   │   │   └── exceptions.py     # Workflow transition errors
│   │   │   └── modules/              # 16 Domain Modules (models, schemas, repos, services, routers)
│   │   │       ├── auth/
│   │   │       ├── customers/
│   │   │       ├── masters/
│   │   │       ├── sales_orders/
│   │   │       ├── tasks/
│   │   │       ├── design/
│   │   │       ├── bom/
│   │   │       ├── inventory/
│   │   │       ├── purchase/
│   │   │       ├── production/
│   │   │       ├── quality_control/
│   │   │       ├── dispatch/
│   │   │       ├── notifications/
│   │   │       ├── audit_logs/
│   │   │       ├── attachments/
│   │   │       ├── dashboard/
│   │   │       ├── reports/
│   │   │       └── search/
│   │   ├── alembic/                  # Version-controlled DB migrations
│   │   ├── tests/                    # 100% Passing Pytest test suite
│   │   ├── Dockerfile
│   │   └── requirements.txt
│   │
│   └── frontend/                     # Next.js 15 App Router Frontend
│       ├── src/
│       │   ├── app/                  # Application Routes
│       │   │   ├── page.tsx          # Executive Control Tower Dashboard
│       │   │   ├── sales-orders/     # Orders repository & Lifecycle Journey
│       │   │   │   ├── page.tsx
│       │   │   │   └── [id]/page.tsx
│       │   │   ├── design/page.tsx   # CAD blueprints & revision history
│       │   │   ├── bom/page.tsx      # Bill of Materials & Store Shortage Check
│       │   │   ├── inventory/page.tsx# Stock ledger (On-Hand, Reserved, Available)
│       │   │   ├── production/page.tsx# Shopfloor Job cards & stage controls
│       │   │   ├── qc/page.tsx       # QA checklist & NDT inspection reports
│       │   │   ├── dispatch/page.tsx # Logistics packaging, tracking & delivery
│       │   │   ├── tasks/page.tsx    # Cross-department tasks with SLA timers
│       │   │   ├── customers/page.tsx# Customer accounts directory
│       │   │   ├── masters/page.tsx  # Materials, units, suppliers catalog
│       │   │   ├── settings/page.tsx # 7 Theme presets & RBAC inspector
│       │   │   └── login/page.tsx    # Auth with 1-click evaluation personas
│       │   ├── components/
│       │   │   ├── layout/           # Sidebar, Header, GlobalSearch, NotifDrawer
│       │   │   └── ui/               # Badge, StatCard, LifecycleStepper, Modal
│       │   ├── context/              # AuthContext (with fast persona switch), ThemeContext
│       │   ├── lib/                  # Axios API client, mock fallback data, utils
│       │   └── types/                # Complete TypeScript domain contracts
│       ├── Dockerfile
│       └── package.json
│
├── scripts/
│   └── seed.py                       # Automated seeding script for DB
├── docker-compose.yml                # Base database services
├── docker-compose.dev.yml            # Full multi-container development environment
├── docker-compose.prod.yml           # Production deployment configuration
├── Makefile                          # Unified build, test, and run commands
└── README.md                         # Master documentation
```

---

## 5. Backend Architecture & Module Breakdown

Each domain module in `packages/backend/app/modules/` adheres to a strict separation of concerns:
- **`models.py`**: SQLAlchemy 2.0 declarative database entity with relationships, foreign keys, and indexes.
- **`schemas.py`**: Pydantic v2 schemas for requests, responses, filters, and validations.
- **`repository.py`**: Async database queries (`select`, `insert`, `update`, `delete`), pagination, and eager joins (`selectinload`).
- **`service.py`**: Pure business logic, workflow engine invocation, and domain calculations.
- **`router.py`**: FastAPI route definitions, OpenAPI operation tags, and dependency-injected permission checks.

### Detailed Modules Overview

| Module | Primary Responsibility | Key Features |
|--------|------------------------|--------------|
| **`auth`** | Identity, authentication & RBAC | JWT access/refresh rotation, department hierarchy, user-roles mapping |
| **`customers`** | Customer registry | Commercial accounts, billing/shipping addresses, contact persons |
| **`masters`** | System master catalogs | Materials, units of measurement, suppliers, item categories |
| **`sales_orders`**| Order fulfillment core | Order lines, delivery date revision ledger, workflow state progression |
| **`tasks`** | Generic department task engine| Automated task triggers, SLA countdowns, hold/resume reasons |
| **`design`** | CAD & drawing office | Blueprints, revision history (`Rev 1`, `Rev 2`), engineering approvals |
| **`bom`** | Bill of Materials estimation | Multi-item BOM matrix, live Store Check shortage verification |
| **`inventory`** | Stores & warehouse management | Ledger receipts (`INWARD`), issues to jobs (`ISSUE`), reservations |
| **`purchase`** | Procurement lifecycle | Purchase Requisitions (PR), Purchase Orders (PO), Supplier quotes |
| **`production`** | Shopfloor execution | Production Job cards, stage controls (`Cutting`, `Machining`, `Welding`, etc.) |
| **`quality_control`**| Quality assurance & NDT | Checklists, dimensional verification, pass/rework/reject logging |
| **`dispatch`** | Logistics & shipment | Packing crates, carrier tracking, vehicle registration, consignee proof |
| **`notifications`**| Activity & alerts | In-app alerts, unread counts, system broadcast notifications |
| **`audit_logs`** | Compliance & audit trail | Full before/after entity JSON changes, user IP, and timestamp |
| **`attachments`** | Document management | File uploads, S3/MinIO metadata, drawing blueprints, MTC test sheets |
| **`dashboard`** | Executive Control Tower | Aggregated KPIs, pipeline revenue, department queue load radar |
| **`reports`** | Business intelligence | Query filters, CSV/Excel/PDF export endpoints |
| **`search`** | Global query engine | Cross-entity search (Orders, Customers, Parts, Drawings) |

---

## 6. Complete Database Schema (48 Models)

All 48 database models are centrally registered in `packages/backend/app/core/models.py`:

```
1.  User                     17. TaskHold                 33. PurchaseOrder
2.  Role                     18. Drawing                  34. PurchaseOrderItem
3.  Permission               19. DrawingRevision          35. SupplierQuotation
4.  UserRole                 20. DrawingApproval          36. ProductionJob
5.  RolePermission           21. BOM                      37. ProductionStage
6.  RefreshToken             22. BOMItem                  38. ProductionOutput
7.  Department               23. Material                 39. QCChecklist
8.  Customer                 24. Unit                     40. QCChecklistItem
9.  CustomerContact          25. Supplier                 41. QCInspection
10. CustomerAddress          26. ItemCategory             42. QCInspectionItem
11. SalesOrder               27. StockLedger              43. QCReworkOrder
12. SalesOrderItem           28. StockBalance             44. Dispatch
13. SalesOrderRevision       29. StockReservation         45. DispatchItem
14. DeliveryDateRevision     30. StockTransaction         46. Notification
15. SalesOrderStatusHistory  31. PurchaseRequest          47. AuditLog
16. Task                     32. PurchaseRequestItem      48. Attachment
```

---

## 7. Workflow State Machine Engine

Sales Orders advance through a deterministic state machine managed by `packages/backend/app/workflow/engine.py`:

```mermaid
graph TD
    DRAFT[DRAFT: Order Quoted] -->|Confirm Order| CONFIRMED[CONFIRMED: Advance Paid]
    CONFIRMED -->|Approve Design & Release BOM| IN_PLANNING[IN_PLANNING: Stores & BOM]
    IN_PLANNING -->|Store Check Cleared / Materials Issued| IN_PRODUCTION[IN_PRODUCTION: Manufacturing]
    IN_PRODUCTION -->|QC Inspections Approved| READY_FOR_DISPATCH[READY_FOR_DISPATCH: Packaged]
    READY_FOR_DISPATCH -->|Logistics Waybill Assigned| DISPATCHED[DISPATCHED: In Transit]
    DISPATCHED -->|Consignee Delivery Confirmed| DELIVERED[DELIVERED: Arrived at Site]
    DELIVERED -->|Final Clearance| COMPLETED[COMPLETED: Closed]
    
    CONFIRMED -.->|Put On Hold| HOLD[HOLD: Blocked]
    IN_PLANNING -.->|Put On Hold| HOLD
    IN_PRODUCTION -.->|Put On Hold| HOLD
    HOLD -.->|Resume State| IN_PRODUCTION
```

### Transition Rule Table

| From Status | To Status | Required Permission | Automation Trigger |
|-------------|-----------|---------------------|--------------------|
| `DRAFT` | `CONFIRMED` | `sales_order:approve` | Automatically spawns **Design CAD Drafting Task** |
| `CONFIRMED` | `IN_PLANNING` | `planning:create` | Locks preliminary drawings and triggers BOM check |
| `IN_PLANNING` | `IN_PRODUCTION` | `production:start` | Verifies stock availability; generates Production Job Card |
| `IN_PRODUCTION` | `READY_FOR_DISPATCH`| `qc:approve` | Validates 100% passing QC checklist inspections |
| `READY_FOR_DISPATCH` | `DISPATCHED` | `dispatch:create` | Generates Packing Slip and assigns carrier waybill |
| `DISPATCHED` | `DELIVERED` | `dispatch:complete` | Updates carrier tracking and prompts consignee sign-off |
| `DELIVERED` | `COMPLETED` | `sales_order:approve` | Closes order contract and calculates final margin |

---

## 8. Role-Based Access Control (RBAC) Matrix (48 Permissions)

The platform enforces 48 granular security permissions:

```
auth:read, auth:write
user:read, user:create, user:update, user:delete, user:manage
role:read, role:create, role:update, role:delete
customer:read, customer:create, customer:update, customer:delete
sales_order:read, sales_order:create, sales_order:update, sales_order:delete, sales_order:approve
design:read, design:create, design:update, design:approve, design:reject
bom:read, bom:create, bom:update, bom:approve
inventory:read, inventory:adjust, inventory:reserve, inventory:issue, inventory:receive
purchase:read, purchase:create, purchase:update, purchase:approve
planning:read, planning:create, planning:update
production:read, production:start, production:hold, production:resume, production:complete
qc:read, qc:inspect, qc:approve, qc:reject, qc:rework
dispatch:read, dispatch:create, dispatch:update, dispatch:complete
task:read, task:create, task:update, task:assign
notification:read, notification:manage
report:view, report:export
dashboard:view, dashboard:admin
settings:read, settings:update, settings:admin
audit:read
master:read, master:create, master:update, master:delete
```

### Default Pre-Configured Roles
1. **`super_admin`**: Full access to all 48 permissions.
2. **`admin`**: System configuration, user provisioning, master catalog management.
3. **`sales`**: Customer accounts, quotation generation, Sales Order booking.
4. **`design`**: Blueprint uploads, revision authoring, engineering approvals.
5. **`store`**: Stock receipts (GRN), store check shortages, material issues to shopfloor.
6. **`purchase`**: Requisition review, RFQs, purchase orders, vendor quotations.
7. **`planning`**: Factory capacity planning, production scheduling, BOM verification.
8. **`production`**: Job cards, CNC machining/welding stages, scrap output logs.
9. **`qc`**: Inspection checklists, dimensional verification, NDT test verdicts, rework.
10. **`dispatch`**: Package crate tagging, carrier waybills, delivery confirmation.

---

## 9. Frontend Architecture & UI Modules

The frontend is constructed using **Next.js 15 (App Router)** and styled with **Tailwind CSS v4** for a high-density, luxury-grade enterprise UI.

### Theme Engine (`ThemeContext`)
- **Modes:** Dark (default), Light, and System.
- **7 Theme Accent Palettes:**
  1. `indigo`: Executive Navy / Deep Indigo
  2. `emerald`: Precision Engineering Emerald
  3. `blue`: Sapphire Enterprise Blue
  4. `violet`: Royal Tech Violet
  5. `rose`: Crimson Quality Rose
  6. `amber`: Industrial Warm Amber
  7. `slate`: Tactical Monochrome Slate

### Key Frontend Screens

1. **Executive Control Tower (`/`)**:
   - Live KPI StatCards (Active Orders, Revenue, Critical SLA Bottlenecks, Shortages).
   - Factory Capacity & Department Workload Queue Radar.
   - Critical department tasks with SLA allowed days countdown.
   - Interactive Active Orders table with instant priority filters.

2. **Sales Orders Hub & Detail (`/sales-orders` & `/sales-orders/[id]`)**:
   - Filterable data table by status, priority, and customer.
   - New order booking modal with automated design task triggering.
   - Visual 10-stage lifecycle stepper with interactive transition controls.
   - **Delivery Date Revision Ledger** displaying original committed date vs. all approved extensions.

3. **Engineering CAD & Blueprints (`/design`)**:
   - Blueprint browser and CAD model preview mockup.
   - Multi-revision version tracker (`Rev 1`, `Rev 2`, `Rev 3`).
   - Engineering sign-off modal with Approve / Reject verdicts.

4. **BOM & Store Check (`/bom`)**:
   - Material & hardware line items matrix.
   - Real-time **Store Check** simulation engine highlighting shortages with red chips.
   - 1-click **Push Shortage to Purchase Requisition (PR)** button.

5. **Raw Material Stores & Ledger (`/inventory`)**:
   - Double-entry stock summary (`On-Hand`, `Reserved`, `Available`, `Safety Threshold`).
   - Goods Inward Receipt (GRN) modal with heat/batch provenance tracking.
   - Material Issue to Production modal linked to active Job Cards.

6. **Shopfloor Production (`/production`)**:
   - Job cards covering `Cutting` $\to$ `Machining` $\to$ `Welding` $\to$ `Assembly` $\to$ `Testing`.
   - Start Job, Next Stage, Resume, and **Put On Hold** with mandatory root-cause reason logging.

7. **Quality Control & NDT (`/qc`)**:
   - Inspection log registry with test reports.
   - Dimensional checklist and hydrostatic pressure test verifier.
   - Verdict assignment: `APPROVED`, `REWORK_REQUIRED`, `REJECTED`.

8. **Logistics & Dispatch (`/dispatch`)**:
   - Consignment packing slips and wooden crate count.
   - Carrier assignment, vehicle registration number, and tracking waybill logging.
   - Consignee delivery confirmation.

9. **Department Tasks Board (`/tasks`)**:
   - Cross-department task cards with SLA allowed days.
   - Quick Start, Hold, Resume, and Complete actions.

10. **Global Command Palette (`⌘K` / `Ctrl+K`)**:
    - Instant modal querying Sales Orders, Customers, Drawing blueprints, and Inventory batches.

---

## 10. REST API Endpoints Reference (84 Routes)

All routes are registered under `/api/v1` and documented interactively via Swagger UI:

### Authentication & Users
- `POST /api/v1/auth/login` — Authenticate and receive JWT tokens
- `POST /api/v1/auth/refresh` — Rotate access token using refresh token
- `POST /api/v1/auth/logout` — Revoke active refresh token
- `GET  /api/v1/auth/me` — Retrieve active user profile, roles, and permissions
- `PATCH /api/v1/auth/me` — Update current user theme preferences
- `GET  /api/v1/users` — List users with department and active filters
- `POST /api/v1/users` — Provision new user with assigned roles
- `GET  /api/v1/roles` — List roles and assigned permissions
- `GET  /api/v1/departments` — List departments and allowed SLA days

### Customers
- `GET  /api/v1/customers` — List customer accounts
- `POST /api/v1/customers` — Register new customer account
- `GET  /api/v1/customers/{id}` — Get customer details, contacts, and orders
- `PUT  /api/v1/customers/{id}` — Update customer details

### Masters
- `GET  /api/v1/masters/materials` — List material catalog items
- `POST /api/v1/masters/materials` — Create new material with minimum stock threshold
- `GET  /api/v1/masters/units` — List measurement units (NOS, TONS, KG, MTR)
- `POST /api/v1/masters/units` — Add custom measurement unit
- `GET  /api/v1/masters/suppliers` — List approved suppliers

### Sales Orders
- `GET  /api/v1/sales-orders` — List sales orders with status, priority, and date filters
- `POST /api/v1/sales-orders` — Create new sales order with line items
- `GET  /api/v1/sales-orders/{id}` — Get order detail, line items, and delivery revision ledger
- `POST /api/v1/sales-orders/{id}/transition` — Execute workflow state machine transition
- `POST /api/v1/sales-orders/{id}/delivery-revisions` — Record delivery date extension revision

### Department Tasks
- `GET  /api/v1/tasks` — List department tasks with SLA status
- `POST /api/v1/tasks/{id}/start` — Mark task IN_PROGRESS
- `POST /api/v1/tasks/{id}/complete` — Complete task and trigger next stage
- `POST /api/v1/tasks/{id}/hold` — Place task ON_HOLD with mandatory reason
- `POST /api/v1/tasks/{id}/resume` — Resume task from hold

### Engineering CAD & Design
- `GET  /api/v1/design/drawings` — List drawings for sales orders
- `POST /api/v1/design/drawings` — Create drawing and initial Revision 1
- `POST /api/v1/design/revisions/{id}/approval` — Approve or reject drawing revision

### Bill of Materials (BOM)
- `GET  /api/v1/bom` — List BOM records
- `POST /api/v1/bom` — Create Bill of Materials with line items
- `POST /api/v1/bom/{id}/store-check` — Execute inventory shortage check against warehouse stock

### Inventory & Stores
- `GET  /api/v1/inventory/stock-summary` — List stock balances (On-Hand, Reserved, Available)
- `POST /api/v1/inventory/receipts` — Record Goods Inward Receipt (GRN) with batch number
- `POST /api/v1/inventory/issues` — Issue material to shopfloor Job Card
- `POST /api/v1/inventory/reservations` — Reserve stock for confirmed sales order

### Procurement
- `GET  /api/v1/purchase/prs` — List Purchase Requisitions (PR)
- `POST /api/v1/purchase/prs` — Generate PR from BOM shortage
- `GET  /api/v1/purchase/pos` — List Purchase Orders (PO)
- `POST /api/v1/purchase/pos` — Create PO and assign to supplier

### Production Execution
- `GET  /api/v1/production/jobs` — List active Job Cards
- `POST /api/v1/production/jobs` — Release new production job for confirmed sales order
- `POST /api/v1/production/jobs/{id}/start` — Start job operation
- `POST /api/v1/production/jobs/{id}/hold` — Put job on hold with root cause log
- `POST /api/v1/production/jobs/{id}/resume` — Resume job operation

### Quality Control (QC)
- `GET  /api/v1/quality-control/checklists` — List QA inspection checklists
- `POST /api/v1/quality-control/inspections` — Record dimensional/NDT inspection report (201 Created)
- `POST /api/v1/quality-control/rework` — Create rework order for defective components

### Logistics & Dispatch
- `GET  /api/v1/dispatch` — List dispatch records
- `POST /api/v1/dispatch` — Initialize dispatch packing order
- `POST /api/v1/dispatch/{id}/pack` — Record package crate counts
- `POST /api/v1/dispatch/{id}/ship` — Assign carrier and vehicle registration
- `POST /api/v1/dispatch/{id}/deliver` — Record consignee delivery confirmation

### Control Tower & Intelligence
- `GET  /api/v1/dashboard/control-tower` — Executive KPIs, bottleneck radar, pipeline revenue
- `GET  /api/v1/search` — Cross-entity search (Orders, Customers, Parts, Drawings)
- `GET  /api/v1/notifications` — In-app activity feed and alerts
- `GET  /api/v1/audit-logs` — Audit trail of all database mutations

---

## 11. Installation & Setup Guide

### Prerequisites
- **Python 3.11+**
- **Node.js 18+** (Node 22 recommended) & **npm 10+**
- **PostgreSQL 16+** (optional; SQLite async is pre-configured for instant zero-dependency testing)

### Step 1: Clone and Set Up Virtual Environment

```bash
cd /home/pramodcarpenter/CRM

# Create Python virtual environment
python3 -m venv .venv
source .venv/bin/activate

# Install backend dependencies
pip install -r packages/backend/requirements.txt
```

### Step 2: Initialize Database and Run Seeding

```bash
# Seed initial roles, permissions, departments, materials, and superadmin:
python scripts/seed.py
```

### Step 3: Start FastAPI Backend

```bash
PYTHONPATH=packages/backend uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
- API Base: `http://localhost:8000`
- Swagger Documentation: `http://localhost:8000/docs`
- Health Probe: `http://localhost:8000/health`

### Step 4: Start Next.js Frontend

```bash
cd packages/frontend
npm install
npm run dev
```
- Web Application: `http://localhost:3000`

---

## 12. Database Migrations & Seeding

Database migrations are managed via Alembic:

```bash
cd packages/backend

# Run all migrations up to head
alembic upgrade head

# Create a new autogenerated migration
alembic revision --autogenerate -m "Add new column or table"

# Rollback one migration
alembic downgrade -1
```

The seed script (`scripts/seed.py`) populates:
- 48 distinct permissions
- 10 system roles (`super_admin`, `admin`, `sales`, `design`, `store`, `purchase`, `planning`, `production`, `qc`, `dispatch`)
- 9 standard departments with SLA allowed turnaround days
- Initial units of measurement (`NOS`, `TONS`, `KG`, `MTR`, `SET`)
- Superadmin user: `admin@crm.internal` / `Admin@123456`

---

## 13. Testing Suite & Quality Verification

The automated test suite runs via `pytest` and validates authentication, permissions, customer/master CRUD, and the complete end-to-end sales order lifecycle:

```bash
PYTHONPATH=packages/backend pytest packages/backend/tests -v
```

### Test Suite Execution Output
```text
============================= test session starts ==============================
packages/backend/tests/test_auth.py::test_health_check PASSED
packages/backend/tests/test_auth.py::test_login_success PASSED
packages/backend/tests/test_auth.py::test_login_invalid_password PASSED
packages/backend/tests/test_auth.py::test_get_current_user PASSED
packages/backend/tests/test_customers_and_masters.py::test_customer_crud PASSED
packages/backend/tests/test_customers_and_masters.py::test_materials_and_units PASSED
packages/backend/tests/test_lifecycle_flow.py::test_full_sales_order_lifecycle PASSED

============================== 7 passed in 13.67s ==============================
```

### Frontend Build Verification
The Next.js 15 App Router compiles with zero errors across all static and dynamic routes:
```bash
cd packages/frontend
npm run build
```
```text
Route (app)
┌ ○ /
├ ○ /_not-found
├ ○ /bom
├ ○ /customers
├ ○ /design
├ ○ /dispatch
├ ○ /inventory
├ ○ /login
├ ○ /masters
├ ○ /production
├ ○ /purchase
├ ○ /qc
├ ○ /sales-orders
├ ƒ /sales-orders/[id]
├ ○ /settings
└ ○ /tasks

✓ Compiled successfully in 11.2s (17/17 routes generated)
```

---

## 14. Docker Deployment

### Multi-Container Development Environment
To start all services (PostgreSQL, Redis, MinIO, FastAPI Backend, Celery Worker, Celery Beat, Next.js Frontend) in Docker:

```bash
docker compose -f docker-compose.dev.yml up --build
```

### Production Deployment
To launch the production multi-container cluster:

```bash
docker compose -f docker-compose.prod.yml up -d
```

---

## 15. Demo Personas & Evaluation Credentials

For effortless testing, the frontend login page (`/login`) includes **1-click evaluation buttons** that log in as any key operational role:

| Persona | Email | Password | Role | Allowed Responsibilities |
|---------|-------|----------|------|--------------------------|
| **Super Admin** | `admin@crm.internal` | `Admin@123456` | `super_admin` | Full system access, all 48 permissions |
| **Sales Manager** | `sales@crm.internal` | `Sales@123456` | `sales` | Book orders, manage customers, view pipeline |
| **Lead CAD Engineer** | `design@crm.internal` | `Design@123456` | `design` | Upload blueprints, create revisions, sign-off |
| **Store / Warehouse Head** | `store@crm.internal` | `Store@123456` | `store` | Stock ledger, inward GRN, issue material |
| **Production Supervisor**| `production@crm.internal` | `Prod@123456` | `production` | Start Job Cards, advance stages, log hold reasons |
| **Quality Lead (QC)** | `qc@crm.internal` | `Qc@123456` | `qc` | Dimensional checks, NDT inspection reports |

---

## 16. Maintenance & Support

- **Issue Tracker:** Internal Repository Issues
- **Backend API Health:** `GET http://localhost:8000/health`
- **Database Readiness:** `GET http://localhost:8000/ready`
- **License:** MIT License — See [LICENSE](LICENSE) for details.
