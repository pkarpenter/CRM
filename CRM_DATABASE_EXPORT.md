# CRM Database Complete Data Export
> **Database**: Supabase PostgreSQL (Cloud Database: `aws-0-ap-southeast-1.pooler.supabase.com`)  
> **Export Date & Time**: 2026-11-18 12:22:33  
> **Total Tables in DB**: 60  
> **Tables with Data**: 9  
> **Empty Tables**: 51  

---

## 📊 Database Summary & Table Counts

| Module / Category | Table Name | Total Records | Status |
| :--- | :--- | :---: | :--- |
| Sales & Customers | [`customers`](#customers) | 0 | ⚪ Empty (0) |
| Sales & Customers | [`sales_orders`](#sales-orders) | 0 | ⚪ Empty (0) |
| Sales & Customers | [`sales_order_items`](#sales-order-items) | 0 | ⚪ Empty (0) |
| Design & Engineering | [`drawings`](#drawings) | 0 | ⚪ Empty (0) |
| Design & Engineering | [`drawing_revisions`](#drawing-revisions) | 0 | ⚪ Empty (0) |
| Design & Engineering | [`drawing_revision_cycles`](#drawing-revision-cycles) | 0 | ⚪ Empty (0) |
| Design & Engineering | [`drawing_approvals`](#drawing-approvals) | 0 | ⚪ Empty (0) |
| Design & Engineering | [`design_documents`](#design-documents) | 0 | ⚪ Empty (0) |
| Bill of Materials (BOM) | [`bom_headers`](#bom-headers) | 0 | ⚪ Empty (0) |
| Bill of Materials (BOM) | [`bom_items`](#bom-items) | 0 | ⚪ Empty (0) |
| Procurement & Purchase | [`suppliers`](#suppliers) | 0 | ⚪ Empty (0) |
| Procurement & Purchase | [`purchase_requirements`](#purchase-requirements) | 0 | ⚪ Empty (0) |
| Procurement & Purchase | [`purchase_requirement_items`](#purchase-requirement-items) | 0 | ⚪ Empty (0) |
| Procurement & Purchase | [`purchase_requirement_status_histories`](#purchase-requirement-status-histories) | 0 | ⚪ Empty (0) |
| Procurement & Purchase | [`supplier_quotations`](#supplier-quotations) | 0 | ⚪ Empty (0) |
| Procurement & Purchase | [`purchase_orders`](#purchase-orders) | 0 | ⚪ Empty (0) |
| Procurement & Purchase | [`purchase_order_items`](#purchase-order-items) | 0 | ⚪ Empty (0) |
| Procurement & Purchase | [`purchase_order_status_historys`](#purchase-order-status-historys) | 0 | ⚪ Empty (0) |
| Inventory & Warehouse | [`material_categories`](#material-categories) | 4 | ✅ Has Data |
| Inventory & Warehouse | [`units`](#units) | 5 | ✅ Has Data |
| Inventory & Warehouse | [`materials`](#materials) | 0 | ⚪ Empty (0) |
| Inventory & Warehouse | [`warehouses`](#warehouses) | 0 | ⚪ Empty (0) |
| Inventory & Warehouse | [`storage_locations`](#storage-locations) | 0 | ⚪ Empty (0) |
| Inventory & Warehouse | [`stock_ledgers`](#stock-ledgers) | 0 | ⚪ Empty (0) |
| Inventory & Warehouse | [`store_checks`](#store-checks) | 0 | ⚪ Empty (0) |
| Inventory & Warehouse | [`store_check_items`](#store-check-items) | 0 | ⚪ Empty (0) |
| Inventory & Warehouse | [`material_reservations`](#material-reservations) | 0 | ⚪ Empty (0) |
| Inventory & Warehouse | [`material_inwards`](#material-inwards) | 0 | ⚪ Empty (0) |
| Inventory & Warehouse | [`material_inward_items`](#material-inward-items) | 0 | ⚪ Empty (0) |
| Inventory & Warehouse | [`material_receipts`](#material-receipts) | 0 | ⚪ Empty (0) |
| Production | [`production_stage_masters`](#production-stage-masters) | 6 | ✅ Has Data |
| User Management & Access Control | [`users`](#users) | 1 | ✅ Has Data |
| User Management & Access Control | [`departments`](#departments) | 9 | ✅ Has Data |
| User Management & Access Control | [`roles`](#roles) | 12 | ✅ Has Data |
| User Management & Access Control | [`user_roles`](#user-roles) | 1 | ✅ Has Data |
| User Management & Access Control | [`permissions`](#permissions) | 71 | ✅ Has Data |
| User Management & Access Control | [`role_permissions`](#role-permissions) | 261 | ✅ Has Data |
| User Management & Access Control | [`refresh_tokens`](#refresh-tokens) | 0 | ⚪ Empty (0) |
| Tasks, Workflow & System Logs | [`tasks`](#tasks) | 0 | ⚪ Empty (0) |
| Tasks, Workflow & System Logs | [`workflow_events`](#workflow-events) | 0 | ⚪ Empty (0) |
| Tasks, Workflow & System Logs | [`notifications`](#notifications) | 0 | ⚪ Empty (0) |
| Tasks, Workflow & System Logs | [`audit_logs`](#audit-logs) | 0 | ⚪ Empty (0) |
| Other / Miscellaneous | [`attachments`](#attachments) | 0 | ⚪ Empty (0) |
| Other / Miscellaneous | [`design_tasks`](#design-tasks) | 0 | ⚪ Empty (0) |
| Other / Miscellaneous | [`dispatch_documents`](#dispatch-documents) | 0 | ⚪ Empty (0) |
| Other / Miscellaneous | [`dispatches`](#dispatches) | 0 | ⚪ Empty (0) |
| Other / Miscellaneous | [`holds`](#holds) | 0 | ⚪ Empty (0) |
| Other / Miscellaneous | [`material_issues`](#material-issues) | 0 | ⚪ Empty (0) |
| Other / Miscellaneous | [`notification_preferences`](#notification-preferences) | 0 | ⚪ Empty (0) |
| Other / Miscellaneous | [`notification_templates`](#notification-templates) | 0 | ⚪ Empty (0) |
| Other / Miscellaneous | [`production_jobs`](#production-jobs) | 0 | ⚪ Empty (0) |
| Other / Miscellaneous | [`production_outputs`](#production-outputs) | 0 | ⚪ Empty (0) |
| Other / Miscellaneous | [`production_plans`](#production-plans) | 0 | ⚪ Empty (0) |
| Other / Miscellaneous | [`production_stage_logs`](#production-stage-logs) | 0 | ⚪ Empty (0) |
| Other / Miscellaneous | [`production_stages`](#production-stages) | 0 | ⚪ Empty (0) |
| Other / Miscellaneous | [`qc_checklist_items`](#qc-checklist-items) | 0 | ⚪ Empty (0) |
| Other / Miscellaneous | [`qc_checklist_masters`](#qc-checklist-masters) | 0 | ⚪ Empty (0) |
| Other / Miscellaneous | [`qc_inspection_items`](#qc-inspection-items) | 0 | ⚪ Empty (0) |
| Other / Miscellaneous | [`qc_inspections`](#qc-inspections) | 0 | ⚪ Empty (0) |
| Other / Miscellaneous | [`qc_rework_records`](#qc-rework-records) | 0 | ⚪ Empty (0) |

---

## 📁 Module: Sales & Customers

### <a id="customers"></a>Table: `customers` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="sales-orders"></a>Table: `sales_orders` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="sales-order-items"></a>Table: `sales_order_items` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

## 📁 Module: Design & Engineering

### <a id="drawings"></a>Table: `drawings` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="drawing-revisions"></a>Table: `drawing_revisions` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="drawing-revision-cycles"></a>Table: `drawing_revision_cycles` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="drawing-approvals"></a>Table: `drawing_approvals` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="design-documents"></a>Table: `design_documents` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

## 📁 Module: Bill of Materials (BOM)

### <a id="bom-headers"></a>Table: `bom_headers` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="bom-items"></a>Table: `bom_items` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

## 📁 Module: Procurement & Purchase

### <a id="suppliers"></a>Table: `suppliers` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="purchase-requirements"></a>Table: `purchase_requirements` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="purchase-requirement-items"></a>Table: `purchase_requirement_items` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="purchase-requirement-status-histories"></a>Table: `purchase_requirement_status_histories` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="supplier-quotations"></a>Table: `supplier_quotations` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="purchase-orders"></a>Table: `purchase_orders` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="purchase-order-items"></a>Table: `purchase_order_items` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="purchase-order-status-historys"></a>Table: `purchase_order_status_historys` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

## 📁 Module: Inventory & Warehouse

### <a id="material-categories"></a>Table: `material_categories` (4 records)

| **name** | **display_name** | **description** | **is_active** | **id** | **created_at** | **updated_at** | **is_deleted** | **deleted_at** | **deleted_by** |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Raw Materials | Raw Materials | Sheet metals, rods, and structural steel | True | 38942308-6f74-498e-a4fc-23650f6bd47c | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| Fasteners | Hardware & Fasteners | Bolts, nuts, washers, screws | True | 43afaec0-37d9-482d-a5a7-5e323e4e4339 | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| Electrical | Electrical & Automation | Motors, drives, cables, sensors | True | d60108e2-74a4-4cf1-a3dd-6a8e330a80e0 | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| Consumables | Shop Consumables | Welding wire, grinding wheels, lubricants | True | 30bda039-1112-4a61-8f93-dc9725223a6e | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |


### <a id="units"></a>Table: `units` (5 records)

| **name** | **symbol** | **description** | **is_active** | **id** | **created_at** | **updated_at** | **is_deleted** | **deleted_at** | **deleted_by** |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Number | NOS | Quantity in pieces/numbers | True | 506d70a9-8db8-4ced-85c9-772ff9816076 | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| Kilogram | KG | Weight in kilograms | True | 198d3ce0-4579-43bb-865c-49269c255ade | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| Meter | MTR | Length in meters | True | 8b9cc2ca-b7cb-4b90-a300-b5a0cdd26d99 | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| Set | SET | Assembled set | True | 7113795e-f71e-46fe-bb98-14f491f66f23 | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| Liter | LTR | Liquid volume | True | e2cc6381-051a-4e14-87b4-d6e87a3378db | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |


### <a id="materials"></a>Table: `materials` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="warehouses"></a>Table: `warehouses` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="storage-locations"></a>Table: `storage_locations` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="stock-ledgers"></a>Table: `stock_ledgers` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="store-checks"></a>Table: `store_checks` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="store-check-items"></a>Table: `store_check_items` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="material-reservations"></a>Table: `material_reservations` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="material-inwards"></a>Table: `material_inwards` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="material-inward-items"></a>Table: `material_inward_items` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="material-receipts"></a>Table: `material_receipts` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

## 📁 Module: Production

### <a id="production-stage-masters"></a>Table: `production_stage_masters` (6 records)

| **name** | **display_name** | **sequence** | **description** | **estimated_hours** | **department_id** | **is_active** | **id** | **created_at** | **updated_at** | **is_deleted** | **deleted_at** | **deleted_by** |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| CUTTING | Laser / Plasma Cutting | 1 | - | 4.0 | - | True | a7113518-9d04-4e10-adaf-cbdafc69e533 | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| FABRICATION | Fitting & Bending | 2 | - | 8.0 | - | True | f08a0310-29d8-41cb-8ea9-1456a4dab280 | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| WELDING | MIG / TIG Welding | 3 | - | 12.0 | - | True | cab2d2d6-28d6-4cb2-acdf-7cb998c06c2e | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| GRINDING | Surface Finishing & Grinding | 4 | - | 4.0 | - | True | 159404e2-4ce9-468a-845d-02d09434aa23 | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| PAINTING | Powder Coating / Painting | 5 | - | 6.0 | - | True | 1498b82b-9cc9-46a6-bbb0-1bcb837a6eb7 | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| ASSEMBLY | Final Mechanical Assembly | 6 | - | 8.0 | - | True | 838b910e-e73d-4a87-a409-1f59cddbb39d | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |


## 📁 Module: User Management & Access Control

### <a id="users"></a>Table: `users` (1 records)

| **email** | **password_hash** | **first_name** | **last_name** | **phone** | **avatar_url** | **department_id** | **is_active** | **is_superadmin** | **last_login_at** | **timezone** | **theme_mode** | **theme_accent** | **date_format** | **language** | **id** | **created_at** | **updated_at** | **is_deleted** | **deleted_at** | **deleted_by** | **created_by** | **updated_by** |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| admin@crm.internal | `[PROTECTED_HASH]` | Super | Admin | - | - | b3140812-9200-4d07-8aa7-29c2296aed0f | True | True | 2026-11-17 11:45 | Asia/Kolkata | system | blue | DD/MM/YYYY | en | 19ac5960-17ba-47ea-8076-b823b260a9d5 | 2026-10-07 03:08 | 2026-11-17 11:45 | False | - | - | - | - |


### <a id="departments"></a>Table: `departments` (9 records)

| **name** | **display_name** | **description** | **head_user_id** | **allowed_days** | **is_active** | **id** | **created_at** | **updated_at** | **is_deleted** | **deleted_at** | **deleted_by** |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Sales | Sales & Marketing | - | - | 2 | True | b3140812-9200-4d07-8aa7-29c2296aed0f | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| Design | Design & CAD Engineering | - | - | 3 | True | b32e95b2-0383-4e68-bd4c-4fa5bc387c57 | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| BOM | BOM & Material Estimation | - | - | 1 | True | c7d81e14-d6e6-4323-88e8-47df3885d2ad | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| Store | Raw Material Stores | - | - | 1 | True | 92aed1ea-2c17-42ad-a14d-18e89cf3fa84 | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| Purchase | Procurement & Purchase | - | - | 5 | True | 88a00ed0-57ae-4501-9213-36386e110fd7 | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| Planning | Production Planning & Scheduling | - | - | 1 | True | e1339cc4-d439-4cdc-9d71-527bd9156b7f | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| Production | Manufacturing & Assembly | - | - | 7 | True | d4133059-076e-4767-b685-0dbbb128cd3b | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| QC | Quality Control & Assurance | - | - | 1 | True | 1e9ffc4b-30e8-4518-93b8-908a47ab7692 | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| Dispatch | Packaging & Dispatch | - | - | 2 | True | 7114c687-7b24-44ba-8c32-c6a5190b1606 | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |


### <a id="roles"></a>Table: `roles` (12 records)

| **name** | **display_name** | **description** | **is_system** | **id** | **created_at** | **updated_at** | **is_deleted** | **deleted_at** | **deleted_by** |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| super_admin | Super Administrator | Full system access | True | b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| admin | Administrator | System administration and settings | True | 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| management | Management / Executive | Control tower, KPI views, approvals | True | ca7aa0e2-58b0-4efd-9255-abddb76542de | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| manager | Operations Manager | Daily operations oversight | True | 06625d93-d225-4a84-9291-6ce7815f78b7 | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| sales | Sales Executive | Customer and sales order management | True | d2203ad4-6eb7-4b65-a275-499979cbd398 | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| design | Design Engineer | Drawings and revision management | True | 47d6d8a4-d75b-4da4-aa24-b0115d76570e | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| store | Store Keeper | Inventory ledger and material inward/outward | True | 51255f49-f5fd-4343-ada9-833c719974f6 | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| purchase | Purchase Officer | PO and supplier management | True | 35f76933-b8a5-404d-9c69-c997f6747547 | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| planning | Production Planner | Production plans and scheduling | True | 05d3f797-07a0-4941-8575-25ceeb0ba695 | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| production | Shop Floor Supervisor | Production jobs and stage completion | True | cd398cc3-acbc-4566-9039-4a7b5ef359e5 | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| qc | QC Inspector | Quality inspections and defect reports | True | 5f3d25ef-cdea-4060-8ccc-e367e26ce10b | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |
| dispatch | Dispatch Coordinator | Packing and shipping logistics | True | 2de053c4-17a2-4001-9643-b25455085f15 | 2026-10-07 03:08 | 2026-10-07 03:08 | False | - | - |


### <a id="user-roles"></a>Table: `user_roles` (1 records)

| **user_id** | **role_id** | **id** | **created_at** | **updated_at** |
| :--- | :--- | :--- | :--- | :--- |
| 19ac5960-17ba-47ea-8076-b823b260a9d5 | b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 863dc53e-2376-467b-9dc9-062a05d4c7f2 | 2026-10-07 03:08 | 2026-10-07 03:08 |


### <a id="permissions"></a>Table: `permissions` (71 records)

| **code** | **display_name** | **module** | **description** | **id** | **created_at** | **updated_at** |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| user:create | User Create | user | Permission for user:create | f29bca07-320e-4ec2-b346-d5a4a583e7bb | 2026-10-07 03:08 | 2026-10-07 03:08 |
| user:read | User Read | user | Permission for user:read | 733ee350-5022-4f28-802f-6f76e3cfc4cc | 2026-10-07 03:08 | 2026-10-07 03:08 |
| user:update | User Update | user | Permission for user:update | 1f6799db-a8cd-41bb-a0cb-b0bdaba5f843 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| user:delete | User Delete | user | Permission for user:delete | 39d0bace-edfe-4620-a43d-3300169d5e2e | 2026-10-07 03:08 | 2026-10-07 03:08 |
| user:manage | User Manage | user | Permission for user:manage | 64545045-e5f5-42f6-8c02-21d6ba641693 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| role:create | Role Create | role | Permission for role:create | c6b1226d-582a-4f40-9bdd-9aa28b2a3ac6 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| role:read | Role Read | role | Permission for role:read | 1f5b58e4-9f0d-4f78-a5ce-32cf23c43712 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| role:update | Role Update | role | Permission for role:update | 0f8e1a48-bc5f-47ef-82b5-1a7915cddab0 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| role:delete | Role Delete | role | Permission for role:delete | 7105c8b2-2b12-4de5-a380-6b8bb31366fb | 2026-10-07 03:08 | 2026-10-07 03:08 |
| customer:create | Customer Create | customer | Permission for customer:create | d784db6e-fae2-4796-97b3-5dc0d6b360c8 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| customer:read | Customer Read | customer | Permission for customer:read | 248dc10e-4b6e-47e6-94bc-830a0df6c254 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| customer:update | Customer Update | customer | Permission for customer:update | cf5abc3e-0fc9-4b01-9d7e-6e7534ee1e86 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| customer:delete | Customer Delete | customer | Permission for customer:delete | 95e5c8a8-249b-42a4-a211-50fcc191ccdc | 2026-10-07 03:08 | 2026-10-07 03:08 |
| sales_order:create | Sales_Order Create | sales_order | Permission for sales_order:create | 6c007554-4fe3-4245-b617-9cd33c081535 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| sales_order:read | Sales_Order Read | sales_order | Permission for sales_order:read | fe22b81f-2e1b-48de-ad58-73eba04c4051 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| sales_order:update | Sales_Order Update | sales_order | Permission for sales_order:update | 25a8f2eb-46e7-48ab-a0fa-ebbddf1de855 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| sales_order:delete | Sales_Order Delete | sales_order | Permission for sales_order:delete | 23876b83-307a-4f6b-ac09-3532b73502f4 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| sales_order:approve | Sales_Order Approve | sales_order | Permission for sales_order:approve | f92d2d1d-9fdd-443f-ba89-d218ee973fb3 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| design:create | Design Create | design | Permission for design:create | 14808746-5fcf-4d6d-b9dc-cefb003cd656 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| design:read | Design Read | design | Permission for design:read | aafafd3f-d9c1-4d20-999c-41bbb43432d6 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| design:update | Design Update | design | Permission for design:update | 8330d265-d909-4eb8-af74-ac104e3c80e7 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| design:approve | Design Approve | design | Permission for design:approve | bb1d6107-8870-426c-8e1c-c30400d863c4 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| design:reject | Design Reject | design | Permission for design:reject | 755f1c82-010a-496e-a570-94aea3f80c27 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| bom:create | Bom Create | bom | Permission for bom:create | 4c64e189-7b53-45a8-a4d0-a2665a5902f8 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| bom:read | Bom Read | bom | Permission for bom:read | ecb43e68-281d-4850-9d65-bd373452f59a | 2026-10-07 03:08 | 2026-10-07 03:08 |
| bom:update | Bom Update | bom | Permission for bom:update | fe03082a-3e0d-4d22-807b-8cb40b7e4d49 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| bom:approve | Bom Approve | bom | Permission for bom:approve | 3624761d-f4b2-41cb-a13f-ab7d91ce68f7 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| inventory:read | Inventory Read | inventory | Permission for inventory:read | db60c9fe-90d6-46ed-8dba-2fe39681cbad | 2026-10-07 03:08 | 2026-10-07 03:08 |
| inventory:adjust | Inventory Adjust | inventory | Permission for inventory:adjust | fef71ef5-97e2-46e8-9299-4b518ac894c0 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| inventory:reserve | Inventory Reserve | inventory | Permission for inventory:reserve | a49e57bc-de39-4ae8-a8ca-14c17eafbebd | 2026-10-07 03:08 | 2026-10-07 03:08 |
| inventory:issue | Inventory Issue | inventory | Permission for inventory:issue | a44e8e33-379e-4d05-9a5d-47f5a4af540e | 2026-10-07 03:08 | 2026-10-07 03:08 |
| inventory:receive | Inventory Receive | inventory | Permission for inventory:receive | b4e47221-0eb6-405f-a7ec-94ede9696bf0 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| purchase:create | Purchase Create | purchase | Permission for purchase:create | fbb5fc20-13a2-4eb6-b654-90033b65a389 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| purchase:read | Purchase Read | purchase | Permission for purchase:read | 084b7fb9-9c2f-4c88-8b3f-f65b935351e2 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| purchase:update | Purchase Update | purchase | Permission for purchase:update | 604af5f5-7daf-4165-96a2-ceebb8c7cee2 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| purchase:approve | Purchase Approve | purchase | Permission for purchase:approve | e2bf777f-8615-4f0b-a466-0d114a5b2b22 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| planning:create | Planning Create | planning | Permission for planning:create | b4e70be6-539c-4dd0-be4d-ba7fc2673239 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| planning:read | Planning Read | planning | Permission for planning:read | a9bee5b9-8b2e-42cc-830c-b9175b336b1a | 2026-10-07 03:08 | 2026-10-07 03:08 |
| planning:update | Planning Update | planning | Permission for planning:update | d3a60efa-ebca-4e87-a4bd-8a202c973169 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| production:read | Production Read | production | Permission for production:read | 16ac96ba-94bb-4b23-9fe5-8af5379f2cdf | 2026-10-07 03:08 | 2026-10-07 03:08 |
| production:start | Production Start | production | Permission for production:start | 986f224c-3592-4e4e-a2ed-d9415194e16f | 2026-10-07 03:08 | 2026-10-07 03:08 |
| production:hold | Production Hold | production | Permission for production:hold | 6fa27407-de7f-4f65-80c9-e5fe2a618e82 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| production:resume | Production Resume | production | Permission for production:resume | 22dad4e7-04f7-4136-85ab-dc1c9549617b | 2026-10-07 03:08 | 2026-10-07 03:08 |
| production:complete | Production Complete | production | Permission for production:complete | 51522d7b-f061-4c7b-8e68-36b001e2de94 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| qc:read | Qc Read | qc | Permission for qc:read | d4eafd6d-3d4f-4904-a8db-e2be54f35d70 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| qc:inspect | Qc Inspect | qc | Permission for qc:inspect | ff81582d-0c6c-4838-9699-4197a7666641 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| qc:approve | Qc Approve | qc | Permission for qc:approve | cf015a41-2ef4-4278-a384-5422a80609da | 2026-10-07 03:08 | 2026-10-07 03:08 |
| qc:reject | Qc Reject | qc | Permission for qc:reject | 96501a90-9a2d-4ac8-9318-0fe2cf19cf2c | 2026-10-07 03:08 | 2026-10-07 03:08 |
| qc:rework | Qc Rework | qc | Permission for qc:rework | 3670c7f1-5887-4b7a-ad73-fc93c6d2ae05 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| dispatch:read | Dispatch Read | dispatch | Permission for dispatch:read | 71a32325-6a4c-46c3-87b7-69b805e63673 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| dispatch:create | Dispatch Create | dispatch | Permission for dispatch:create | 57ff6a77-4ae9-41ee-b9e0-ae67d494aac1 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| dispatch:update | Dispatch Update | dispatch | Permission for dispatch:update | dc31a7e5-6ff1-4bf9-ac29-8d3cfdd166df | 2026-10-07 03:08 | 2026-10-07 03:08 |
| dispatch:complete | Dispatch Complete | dispatch | Permission for dispatch:complete | f285a736-57e4-4563-8d19-da3353e20569 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| task:create | Task Create | task | Permission for task:create | 875c5d48-56e2-4b94-ae67-1364d496a19d | 2026-10-07 03:08 | 2026-10-07 03:08 |
| task:read | Task Read | task | Permission for task:read | 4fe37604-4e78-4b9b-9615-a165b42da8bf | 2026-10-07 03:08 | 2026-10-07 03:08 |
| task:update | Task Update | task | Permission for task:update | 926ed71b-b0ce-4d00-952e-0ca0380fc66c | 2026-10-07 03:08 | 2026-10-07 03:08 |
| task:assign | Task Assign | task | Permission for task:assign | 82c606b0-e02d-46c6-9308-b0833aec6569 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| notification:read | Notification Read | notification | Permission for notification:read | 7fe38161-e63c-476b-bf59-f03f8aa2f0b6 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| notification:manage | Notification Manage | notification | Permission for notification:manage | 71a68e53-f196-4f32-87aa-266a3810ac0b | 2026-10-07 03:08 | 2026-10-07 03:08 |
| report:view | Report View | report | Permission for report:view | 61f70c76-8f22-47a5-94b3-22848ea15eef | 2026-10-07 03:08 | 2026-10-07 03:08 |
| report:export | Report Export | report | Permission for report:export | ac3dfadf-48b4-45ee-8792-93a07dca0130 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| dashboard:view | Dashboard View | dashboard | Permission for dashboard:view | 8c265855-16fa-4249-837f-d629b0a378af | 2026-10-07 03:08 | 2026-10-07 03:08 |
| dashboard:admin | Dashboard Admin | dashboard | Permission for dashboard:admin | 0d7143f0-b06d-443b-8758-8d2d41b3cc0a | 2026-10-07 03:08 | 2026-10-07 03:08 |
| settings:read | Settings Read | settings | Permission for settings:read | ef2e57eb-f3ef-48dd-925f-64d874b18295 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| settings:update | Settings Update | settings | Permission for settings:update | cb72f795-baea-4e15-a6b2-96f3ccc28c0d | 2026-10-07 03:08 | 2026-10-07 03:08 |
| settings:admin | Settings Admin | settings | Permission for settings:admin | 6333f474-7ac3-4800-8591-e06716cc377b | 2026-10-07 03:08 | 2026-10-07 03:08 |
| audit:read | Audit Read | audit | Permission for audit:read | 20706889-9e53-4ce6-a59e-2748758fa9d6 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| master:create | Master Create | master | Permission for master:create | 2c8023ef-2e39-4963-8d7a-3d5c750a649c | 2026-10-07 03:08 | 2026-10-07 03:08 |
| master:read | Master Read | master | Permission for master:read | cb55e0e9-a99b-420e-b5c0-7142ec27309a | 2026-10-07 03:08 | 2026-10-07 03:08 |
| master:update | Master Update | master | Permission for master:update | cbcda94e-a358-4cb7-878f-209173d7be34 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| master:delete | Master Delete | master | Permission for master:delete | a2f7e96c-8038-4213-8b92-104d072770a9 | 2026-10-07 03:08 | 2026-10-07 03:08 |


### <a id="role-permissions"></a>Table: `role_permissions` (261 records)

> **Note**: Is table me total **261** role-permission mappings hain. Neeche tabular format me poora data diya gaya hai.

| **role_id** | **permission_id** | **id** | **created_at** | **updated_at** |
| :--- | :--- | :--- | :--- | :--- |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | f29bca07-320e-4ec2-b346-d5a4a583e7bb | 933049c9-3722-4e08-b4ab-c38018aea6f0 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 733ee350-5022-4f28-802f-6f76e3cfc4cc | d918dc92-93a3-4b09-ba61-a340be6285ed | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 1f6799db-a8cd-41bb-a0cb-b0bdaba5f843 | d3b6712e-7f0a-4697-bb65-3b49268043d8 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 39d0bace-edfe-4620-a43d-3300169d5e2e | 6176acd5-6c52-419d-bc27-d58320e7ad82 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 64545045-e5f5-42f6-8c02-21d6ba641693 | ebfed680-d622-4e05-84ec-c06f96d84cb0 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | c6b1226d-582a-4f40-9bdd-9aa28b2a3ac6 | c5c09c37-c746-4263-abf4-4ab6f6cbd092 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 1f5b58e4-9f0d-4f78-a5ce-32cf23c43712 | e1e966ab-15dd-46c8-892e-527c38566ef9 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 0f8e1a48-bc5f-47ef-82b5-1a7915cddab0 | 7cf9131a-ca40-47b0-8994-026f5cde050a | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 7105c8b2-2b12-4de5-a380-6b8bb31366fb | c0b691a8-3e0a-48fc-b78b-3dc7385cc388 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | d784db6e-fae2-4796-97b3-5dc0d6b360c8 | 99e91915-73c2-4cb5-bb5d-9b13174c2912 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 248dc10e-4b6e-47e6-94bc-830a0df6c254 | 1edae84c-2104-4c20-a0c6-c84529f463af | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | cf5abc3e-0fc9-4b01-9d7e-6e7534ee1e86 | 53dfacb2-644c-4281-b0e4-1038c7094b63 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 95e5c8a8-249b-42a4-a211-50fcc191ccdc | 9e502b3d-c2ef-41e7-8eee-a87377669cc3 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 6c007554-4fe3-4245-b617-9cd33c081535 | 565d734d-5384-4d53-8615-31f42fd00163 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | fe22b81f-2e1b-48de-ad58-73eba04c4051 | 9e613e5c-4e04-49d8-9197-a3197fa5f9c7 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 25a8f2eb-46e7-48ab-a0fa-ebbddf1de855 | 7d83ebcc-2ecc-4233-99b5-e8ae4bc1e774 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 23876b83-307a-4f6b-ac09-3532b73502f4 | 5df476c8-a0cd-48de-ae79-337e8a10d452 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | f92d2d1d-9fdd-443f-ba89-d218ee973fb3 | ae7b8516-194b-41db-a6bf-23f9576b68a6 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 14808746-5fcf-4d6d-b9dc-cefb003cd656 | 494a1bc2-28de-49ce-ba3b-74ec5c117f43 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | aafafd3f-d9c1-4d20-999c-41bbb43432d6 | b540c361-73e1-4550-9085-cc0802087ad7 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 8330d265-d909-4eb8-af74-ac104e3c80e7 | 75d11c03-f4c8-4567-87b3-e6ef7046f8b7 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | bb1d6107-8870-426c-8e1c-c30400d863c4 | a5852198-aa7d-420b-8940-56d07ec5677a | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 755f1c82-010a-496e-a570-94aea3f80c27 | ac448c2e-fdb1-404a-8e8c-cbd2fe5a553d | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 4c64e189-7b53-45a8-a4d0-a2665a5902f8 | 244a51eb-a8a8-42ed-b826-36fa9e6a5d09 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | ecb43e68-281d-4850-9d65-bd373452f59a | 1e4ee5d0-928b-4c2d-9510-13fc3f2cb017 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | fe03082a-3e0d-4d22-807b-8cb40b7e4d49 | 8f0f78ee-7dcf-4a91-9001-660e06329c6d | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 3624761d-f4b2-41cb-a13f-ab7d91ce68f7 | 7647397c-973d-4415-9e9e-f5216b2d53b9 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | db60c9fe-90d6-46ed-8dba-2fe39681cbad | e3f24e2e-acff-4ace-bfdc-ed9b2cd9239f | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | fef71ef5-97e2-46e8-9299-4b518ac894c0 | f463b25a-c6bd-478d-aa61-5f1f3fa9e8c0 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | a49e57bc-de39-4ae8-a8ca-14c17eafbebd | 1498954e-179a-41e8-be1a-e88712481910 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | a44e8e33-379e-4d05-9a5d-47f5a4af540e | 076f6b52-ef76-41c2-aaab-c35f262b53cf | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | b4e47221-0eb6-405f-a7ec-94ede9696bf0 | 978ed731-820c-4f0c-89e6-a03388465dae | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | fbb5fc20-13a2-4eb6-b654-90033b65a389 | 2740bf00-eaf3-4ba5-85f9-c03f7f196514 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 084b7fb9-9c2f-4c88-8b3f-f65b935351e2 | 06849943-0873-4897-9699-b6518604b8de | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 604af5f5-7daf-4165-96a2-ceebb8c7cee2 | b22ca20a-bac4-47e9-8685-cdfe299c107d | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | e2bf777f-8615-4f0b-a466-0d114a5b2b22 | 5b03b91b-5188-4f94-b337-62ff9ca9f1a0 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | b4e70be6-539c-4dd0-be4d-ba7fc2673239 | 919967f3-83af-43c0-b49b-f34b51b8a098 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | a9bee5b9-8b2e-42cc-830c-b9175b336b1a | db05ebff-30b7-46c6-987f-8fb52b659b1d | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | d3a60efa-ebca-4e87-a4bd-8a202c973169 | 079671b0-e9c1-453c-97db-400576ec395c | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 16ac96ba-94bb-4b23-9fe5-8af5379f2cdf | a9e831ad-4d69-4e5a-a152-75f7516061e1 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 986f224c-3592-4e4e-a2ed-d9415194e16f | 09aa2b6e-535a-422a-a920-ecb0974325e4 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 6fa27407-de7f-4f65-80c9-e5fe2a618e82 | 6e9a9c44-56ff-41be-b2be-45536c498b21 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 22dad4e7-04f7-4136-85ab-dc1c9549617b | e67578e2-b802-450d-8670-8cd3951cc644 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 51522d7b-f061-4c7b-8e68-36b001e2de94 | 652549ae-db1c-4dc1-9d78-9aac0781ff8f | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | d4eafd6d-3d4f-4904-a8db-e2be54f35d70 | 6862b1c1-3632-47ca-95d4-eefa410fc45d | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | ff81582d-0c6c-4838-9699-4197a7666641 | 915ac302-85bc-49e8-9373-a0b08062a164 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | cf015a41-2ef4-4278-a384-5422a80609da | 505a61f6-4697-4bde-a821-5a357c7d0ec7 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 96501a90-9a2d-4ac8-9318-0fe2cf19cf2c | 87bc3cc1-6908-47e7-bcd8-10f14f0f0bbb | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 3670c7f1-5887-4b7a-ad73-fc93c6d2ae05 | 2c678d67-6fe6-408d-b67c-a2f6d8dd705a | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 71a32325-6a4c-46c3-87b7-69b805e63673 | f6ad8863-3f7e-4299-95f8-f1095b05d2b9 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 57ff6a77-4ae9-41ee-b9e0-ae67d494aac1 | c2f266c5-9d4f-4658-a65d-1a57a71e3bd0 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | dc31a7e5-6ff1-4bf9-ac29-8d3cfdd166df | 05354952-fd68-4b49-be97-2f841e77afd6 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | f285a736-57e4-4563-8d19-da3353e20569 | e81e1a7a-215d-4d6f-89bb-4e004309f09f | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 875c5d48-56e2-4b94-ae67-1364d496a19d | c26de06e-de4f-40f5-94fb-8cadba5e9bcc | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 4fe37604-4e78-4b9b-9615-a165b42da8bf | 2334f0e8-e980-4315-8a33-6b9052c30dcc | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 926ed71b-b0ce-4d00-952e-0ca0380fc66c | 4ff9ace0-d9ae-4dff-8ae2-f81fc8a8714f | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 82c606b0-e02d-46c6-9308-b0833aec6569 | 9e72f6f2-6aa7-47e9-b329-2b5c39894af2 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 7fe38161-e63c-476b-bf59-f03f8aa2f0b6 | 6b271aaf-1f95-4638-a1c1-f5dc5e2cb25c | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 71a68e53-f196-4f32-87aa-266a3810ac0b | f77a9ae8-5d64-49e4-814f-01d7f6ebc7a4 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 61f70c76-8f22-47a5-94b3-22848ea15eef | 1c7b114a-5a9d-4ac7-9aba-63f2b5e3d336 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | ac3dfadf-48b4-45ee-8792-93a07dca0130 | abf6f784-eb82-4f87-8e36-ca0091ff5e3c | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 8c265855-16fa-4249-837f-d629b0a378af | 5f079423-6628-4da8-b03c-a58ba49a4fbc | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 0d7143f0-b06d-443b-8758-8d2d41b3cc0a | 529e5c03-f6dc-4b63-8d34-c587d3f6981c | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | ef2e57eb-f3ef-48dd-925f-64d874b18295 | 399cec97-0d9f-4ac6-a167-531f7a6290e7 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | cb72f795-baea-4e15-a6b2-96f3ccc28c0d | aa45e2ca-0bb1-4ad0-ba94-a7b83fa18b6d | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 6333f474-7ac3-4800-8591-e06716cc377b | b9bb9f4a-19c5-4c4f-b4f6-dbe9c909ab8a | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 20706889-9e53-4ce6-a59e-2748758fa9d6 | 57da0bbd-1c5e-4cf8-97f8-1f10383262b0 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | 2c8023ef-2e39-4963-8d7a-3d5c750a649c | 815d5a24-3835-4f10-b566-2ca9874d3b15 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | cb55e0e9-a99b-420e-b5c0-7142ec27309a | a621d918-d3ac-4f6c-8646-c7011cd8c308 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | cbcda94e-a358-4cb7-878f-209173d7be34 | f697a67c-82b6-46bf-88d5-bc72964f1fcb | 2026-10-07 03:08 | 2026-10-07 03:08 |
| b2f0a01e-3688-46f4-8ea7-a7f8ace753b9 | a2f7e96c-8038-4213-8b92-104d072770a9 | 61166b70-3054-45ee-93fc-203add88bd95 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | f29bca07-320e-4ec2-b346-d5a4a583e7bb | d5a59617-4a8a-458f-a5b5-ab2bdc7dd886 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 733ee350-5022-4f28-802f-6f76e3cfc4cc | 0f71773f-0b62-4d07-9584-376d25285da3 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 1f6799db-a8cd-41bb-a0cb-b0bdaba5f843 | 9d3075f9-ff05-45e4-8387-6e0097e175a5 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 39d0bace-edfe-4620-a43d-3300169d5e2e | 4ed48be9-93ed-4643-9080-3492cf7ee53c | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 64545045-e5f5-42f6-8c02-21d6ba641693 | 0a614da4-7136-4729-8001-97a0724bacb5 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | c6b1226d-582a-4f40-9bdd-9aa28b2a3ac6 | 23ea3864-118a-4798-932d-b537136fa844 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 1f5b58e4-9f0d-4f78-a5ce-32cf23c43712 | b59f440d-3e8c-44d4-9b2f-e446ba8dadaa | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 0f8e1a48-bc5f-47ef-82b5-1a7915cddab0 | eb9d519e-1203-443d-b9dd-3782cc93ace1 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 7105c8b2-2b12-4de5-a380-6b8bb31366fb | 93632e8c-307e-49a1-8240-fc1f1aad13df | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | d784db6e-fae2-4796-97b3-5dc0d6b360c8 | 3e1c7778-0e6d-4c0a-81fe-72f0850706a7 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 248dc10e-4b6e-47e6-94bc-830a0df6c254 | fa20d93d-a605-40de-9f71-4db66e376539 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | cf5abc3e-0fc9-4b01-9d7e-6e7534ee1e86 | c6d6f86f-4e28-479b-8249-d8c13e6d397e | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 95e5c8a8-249b-42a4-a211-50fcc191ccdc | 47843a0b-46e1-4fb7-a00c-51c6ab83d798 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 6c007554-4fe3-4245-b617-9cd33c081535 | 7b94af9b-5a3d-4dba-8c1d-112a4e23ef85 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | fe22b81f-2e1b-48de-ad58-73eba04c4051 | c6b07e8e-f990-4990-a9fb-0ead22a9a8d1 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 25a8f2eb-46e7-48ab-a0fa-ebbddf1de855 | ad2ff856-bcf5-4a5e-8cea-36c436f3eba7 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 23876b83-307a-4f6b-ac09-3532b73502f4 | 0f140a6b-c7a4-445a-89c4-23334ccab0cb | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | f92d2d1d-9fdd-443f-ba89-d218ee973fb3 | fbe195b7-9271-4cb0-a0da-bbc03a8c0f59 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 14808746-5fcf-4d6d-b9dc-cefb003cd656 | e5ad1c36-dfce-4580-a764-74b15a05ae1d | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | aafafd3f-d9c1-4d20-999c-41bbb43432d6 | bdaabc9d-ee6d-48a9-a57d-c489523486c9 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 8330d265-d909-4eb8-af74-ac104e3c80e7 | 42b67ac1-4c8c-4e83-a8ca-1232c7988d26 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | bb1d6107-8870-426c-8e1c-c30400d863c4 | ba83eb1f-b5da-4e14-a621-4506855a8120 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 755f1c82-010a-496e-a570-94aea3f80c27 | 8aaa48b7-8d4b-47d5-976e-4a69a4279337 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 4c64e189-7b53-45a8-a4d0-a2665a5902f8 | 79d80089-8655-406e-ba2b-38b9de557e86 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | ecb43e68-281d-4850-9d65-bd373452f59a | 45e26693-883a-42e6-9e7c-aa38bee1d741 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | fe03082a-3e0d-4d22-807b-8cb40b7e4d49 | dc7c6701-5f8d-45d2-bfdd-4cce11e01fc8 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 3624761d-f4b2-41cb-a13f-ab7d91ce68f7 | 2fa74706-17f8-4528-84d4-2189275801ca | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | db60c9fe-90d6-46ed-8dba-2fe39681cbad | a02fe283-704f-4130-a098-22f8b3ae7707 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | fef71ef5-97e2-46e8-9299-4b518ac894c0 | a9e5da74-9e94-45c2-8761-86d7e25b619d | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | a49e57bc-de39-4ae8-a8ca-14c17eafbebd | 22c40da4-4157-4aa0-a3f3-aa62fba94f88 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | a44e8e33-379e-4d05-9a5d-47f5a4af540e | 3979dc90-bd65-43c2-863e-e26e0aae1292 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | b4e47221-0eb6-405f-a7ec-94ede9696bf0 | 452f196e-5b68-4d49-9a9f-b17132cafc9c | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | fbb5fc20-13a2-4eb6-b654-90033b65a389 | 3fa291be-dc44-4920-b04f-74c3cb1ee4ad | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 084b7fb9-9c2f-4c88-8b3f-f65b935351e2 | 20a19038-2fa3-4f19-9ec1-4b24b5c2d24e | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 604af5f5-7daf-4165-96a2-ceebb8c7cee2 | a0c1032f-352b-492a-a0d6-509dd854f7b8 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | e2bf777f-8615-4f0b-a466-0d114a5b2b22 | f857f639-15b3-4f9c-a0fa-40f5d611785c | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | b4e70be6-539c-4dd0-be4d-ba7fc2673239 | 80fe2699-d88c-4a94-b2ff-7b9e01dd4578 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | a9bee5b9-8b2e-42cc-830c-b9175b336b1a | fe32ae48-d1de-49a9-86ae-1be51c952bae | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | d3a60efa-ebca-4e87-a4bd-8a202c973169 | a333c7d0-dcd3-40c6-b76e-7ea2fcee46d7 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 16ac96ba-94bb-4b23-9fe5-8af5379f2cdf | 43119490-7e0b-49c1-ba12-59d0ac72d974 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 986f224c-3592-4e4e-a2ed-d9415194e16f | 5b7830b1-3180-49c2-ba85-381844f19013 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 6fa27407-de7f-4f65-80c9-e5fe2a618e82 | 57d26dbc-0817-4f52-8482-da9101ba0b52 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 22dad4e7-04f7-4136-85ab-dc1c9549617b | d574471a-1567-4b36-ab48-8ff4289f9b7b | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 51522d7b-f061-4c7b-8e68-36b001e2de94 | 8ba70f20-5c5d-4620-b85d-1f42485d48e3 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | d4eafd6d-3d4f-4904-a8db-e2be54f35d70 | 94116a30-c7fd-4ca7-8fa3-6263de1e79cf | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | ff81582d-0c6c-4838-9699-4197a7666641 | b8a46fc9-3902-4499-9ec8-d6419aac81e7 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | cf015a41-2ef4-4278-a384-5422a80609da | 03a2be7b-8db7-4d34-a950-7d301db306da | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 96501a90-9a2d-4ac8-9318-0fe2cf19cf2c | 0c58514e-94db-41d5-8408-b086b50d0e14 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 3670c7f1-5887-4b7a-ad73-fc93c6d2ae05 | 997adec0-85e5-4d6f-9645-982ed617085a | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 71a32325-6a4c-46c3-87b7-69b805e63673 | f5e2b9c3-0986-4a33-80c5-27758ead58e1 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 57ff6a77-4ae9-41ee-b9e0-ae67d494aac1 | d3bbc7a1-7fd4-4f0d-8e80-8a91e426d1d0 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | dc31a7e5-6ff1-4bf9-ac29-8d3cfdd166df | f8f35ab9-9b73-4db0-b9c7-f6ed2dcbb2db | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | f285a736-57e4-4563-8d19-da3353e20569 | 8c9ec428-7004-4a08-8125-1af066207c7c | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 875c5d48-56e2-4b94-ae67-1364d496a19d | b2450e61-281e-4da0-930a-1d433a3c108c | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 4fe37604-4e78-4b9b-9615-a165b42da8bf | d5a869ab-5975-43b1-8600-33c137caec8b | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 926ed71b-b0ce-4d00-952e-0ca0380fc66c | f05afcea-10ec-45e4-89f0-9b1e9f7f23d6 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 82c606b0-e02d-46c6-9308-b0833aec6569 | aa69af25-5bd7-4866-9fe4-76c3886d420c | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 7fe38161-e63c-476b-bf59-f03f8aa2f0b6 | 3779594b-7e7a-48d5-b604-4223d3dd3bf5 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 71a68e53-f196-4f32-87aa-266a3810ac0b | 9a68334a-ab1e-42fa-b192-08561f2b1fd9 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 61f70c76-8f22-47a5-94b3-22848ea15eef | d9a643e8-1ddd-4422-a1c5-7c426ba8ac70 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | ac3dfadf-48b4-45ee-8792-93a07dca0130 | a8b7f5bf-fcc3-4892-9156-4977c87bf15c | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 8c265855-16fa-4249-837f-d629b0a378af | 4e0d87f8-85da-4823-840f-79f831c4258b | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 0d7143f0-b06d-443b-8758-8d2d41b3cc0a | 65ac5e17-fa79-4318-b5ce-f12ab56fdad9 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | ef2e57eb-f3ef-48dd-925f-64d874b18295 | 1f7e70d0-b3db-4074-aec6-b69e5cd6cb6a | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | cb72f795-baea-4e15-a6b2-96f3ccc28c0d | 49d140d0-ba86-4a84-8f70-6f6e74fe5712 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 6333f474-7ac3-4800-8591-e06716cc377b | 47da10b6-e314-4cc8-a794-6982db23e484 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 20706889-9e53-4ce6-a59e-2748758fa9d6 | 88f84d68-3909-4d51-bedf-46a025a8f889 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | 2c8023ef-2e39-4963-8d7a-3d5c750a649c | 9da5c007-e8ed-4676-8992-f20ce0d9d622 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | cb55e0e9-a99b-420e-b5c0-7142ec27309a | 944b20a3-cef3-47a4-a7f7-16bd3f3e089d | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | cbcda94e-a358-4cb7-878f-209173d7be34 | 3dc38f94-dd21-46f3-bce2-85a0ba215c4e | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 4f3b2d2b-097c-4ae0-bace-c3b5cfa584f5 | a2f7e96c-8038-4213-8b92-104d072770a9 | 83c7bdfe-d6fb-4c79-9a4d-516f502ef3cc | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | 733ee350-5022-4f28-802f-6f76e3cfc4cc | 467d8e5b-e7da-4cb8-bb87-a173b5b89e03 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | 248dc10e-4b6e-47e6-94bc-830a0df6c254 | 9397efd2-a995-4530-97f4-7c01a12df671 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | d784db6e-fae2-4796-97b3-5dc0d6b360c8 | c00f7439-4f17-47d8-852d-c02b104565b0 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | cf5abc3e-0fc9-4b01-9d7e-6e7534ee1e86 | a9186778-4514-4a41-a870-167e60ca8534 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | fe22b81f-2e1b-48de-ad58-73eba04c4051 | ba0acfb2-38ff-4335-b257-6e5bebcff2d4 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | 6c007554-4fe3-4245-b617-9cd33c081535 | c6307d2f-079f-4c18-9b32-5fbfda01328b | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | 25a8f2eb-46e7-48ab-a0fa-ebbddf1de855 | 3cf5c61a-ae5b-40ec-9ea1-4871f44316ec | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | f92d2d1d-9fdd-443f-ba89-d218ee973fb3 | ed06813e-fbf2-4429-8f30-9ffa95cacb81 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | aafafd3f-d9c1-4d20-999c-41bbb43432d6 | 51ba08c8-132c-4196-b00b-7654d9dda246 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | bb1d6107-8870-426c-8e1c-c30400d863c4 | 46e123f4-708a-4078-aa3e-fdc8cf9b974c | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | 755f1c82-010a-496e-a570-94aea3f80c27 | ed5a2ebe-7acc-4c7f-9ba8-b19b3146f692 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | ecb43e68-281d-4850-9d65-bd373452f59a | dda61793-6c49-4391-b7dd-5655c7e0bc76 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | 3624761d-f4b2-41cb-a13f-ab7d91ce68f7 | adff3bf3-568e-4c0c-9b34-c733d9375fe5 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | db60c9fe-90d6-46ed-8dba-2fe39681cbad | 74765cb2-e3e9-480c-a2f4-577ab2b4c789 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | 084b7fb9-9c2f-4c88-8b3f-f65b935351e2 | 2fedebe3-d1ef-422b-9feb-42bf84341eb3 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | e2bf777f-8615-4f0b-a466-0d114a5b2b22 | f946dea8-302f-445e-be74-acb9419fc9b7 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | a9bee5b9-8b2e-42cc-830c-b9175b336b1a | 9c7b0448-65cf-4f92-98d6-5ef90a5315d6 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | 16ac96ba-94bb-4b23-9fe5-8af5379f2cdf | 5bf82374-b59e-4b12-aa4e-95b9abd9b063 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | d4eafd6d-3d4f-4904-a8db-e2be54f35d70 | 8ffc72fb-dec9-4cb5-9721-fe807a8d185d | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | 71a32325-6a4c-46c3-87b7-69b805e63673 | f05fe62d-d07d-4bf8-875f-82abcf9b259d | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | 4fe37604-4e78-4b9b-9615-a165b42da8bf | 63b5220a-db16-495d-8b57-a324e419a690 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | 7fe38161-e63c-476b-bf59-f03f8aa2f0b6 | b8c4d12e-0b54-40f8-a2c1-6415510ef40f | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | 61f70c76-8f22-47a5-94b3-22848ea15eef | 2831fec4-a9b6-4d92-8a26-839e8cb6be32 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | ac3dfadf-48b4-45ee-8792-93a07dca0130 | 234b7ce4-2bcf-47c2-a782-c71c55c697c4 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | 8c265855-16fa-4249-837f-d629b0a378af | 0b6e3db8-8879-4dde-a38a-dd0b7083c626 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | 0d7143f0-b06d-443b-8758-8d2d41b3cc0a | d0cdc4ea-5e3a-47be-8534-20e3534210ce | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | 20706889-9e53-4ce6-a59e-2748758fa9d6 | f4fec5f3-9698-46f0-8342-cbeb0521dabf | 2026-10-07 03:08 | 2026-10-07 03:08 |
| ca7aa0e2-58b0-4efd-9255-abddb76542de | ef2e57eb-f3ef-48dd-925f-64d874b18295 | 17707933-0aa6-4b22-aa72-3baf0be76687 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 06625d93-d225-4a84-9291-6ce7815f78b7 | 733ee350-5022-4f28-802f-6f76e3cfc4cc | ce8d44b7-7826-414e-9a22-430bda31270c | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 06625d93-d225-4a84-9291-6ce7815f78b7 | 248dc10e-4b6e-47e6-94bc-830a0df6c254 | 76edd414-8a85-4663-8245-73b18b0ea017 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 06625d93-d225-4a84-9291-6ce7815f78b7 | d784db6e-fae2-4796-97b3-5dc0d6b360c8 | 90d0cc31-7545-43d2-b1ca-196492e9dc16 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 06625d93-d225-4a84-9291-6ce7815f78b7 | cf5abc3e-0fc9-4b01-9d7e-6e7534ee1e86 | 03ec6bf2-b78c-46e4-bb12-5f93d7b93c76 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 06625d93-d225-4a84-9291-6ce7815f78b7 | fe22b81f-2e1b-48de-ad58-73eba04c4051 | c611125e-b64e-4b14-9d20-d41b155ef1c1 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 06625d93-d225-4a84-9291-6ce7815f78b7 | 6c007554-4fe3-4245-b617-9cd33c081535 | 557f0f9a-2d74-4b3e-bab9-61fd1b6e126f | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 06625d93-d225-4a84-9291-6ce7815f78b7 | 25a8f2eb-46e7-48ab-a0fa-ebbddf1de855 | 0a6a8c02-48d4-409d-8896-452e98c22881 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 06625d93-d225-4a84-9291-6ce7815f78b7 | aafafd3f-d9c1-4d20-999c-41bbb43432d6 | 158f0373-df17-4151-b4cf-ae5d1e1a9d79 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 06625d93-d225-4a84-9291-6ce7815f78b7 | ecb43e68-281d-4850-9d65-bd373452f59a | dd59f498-1605-46ca-9502-d04dbe430277 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 06625d93-d225-4a84-9291-6ce7815f78b7 | db60c9fe-90d6-46ed-8dba-2fe39681cbad | 75d39182-82a2-4369-875c-b6cc96199247 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 06625d93-d225-4a84-9291-6ce7815f78b7 | 084b7fb9-9c2f-4c88-8b3f-f65b935351e2 | 9d19c674-e92f-461d-a92f-7add3d44a545 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 06625d93-d225-4a84-9291-6ce7815f78b7 | a9bee5b9-8b2e-42cc-830c-b9175b336b1a | 3c7aca31-7926-49fd-abc4-6b9cfc83d17e | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 06625d93-d225-4a84-9291-6ce7815f78b7 | 16ac96ba-94bb-4b23-9fe5-8af5379f2cdf | e03404af-5cfa-4d91-a15d-4588fcb676eb | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 06625d93-d225-4a84-9291-6ce7815f78b7 | d4eafd6d-3d4f-4904-a8db-e2be54f35d70 | a7902eab-9505-404e-aa74-56d2b1cb5bed | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 06625d93-d225-4a84-9291-6ce7815f78b7 | 71a32325-6a4c-46c3-87b7-69b805e63673 | b6d193ea-df83-464e-8c8f-fd3af6b3ee55 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 06625d93-d225-4a84-9291-6ce7815f78b7 | 4fe37604-4e78-4b9b-9615-a165b42da8bf | 228c5b68-c17b-4c3e-bfec-b5a500c18993 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 06625d93-d225-4a84-9291-6ce7815f78b7 | 926ed71b-b0ce-4d00-952e-0ca0380fc66c | 7f4b1807-3009-4bb0-b995-89667b442864 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 06625d93-d225-4a84-9291-6ce7815f78b7 | 7fe38161-e63c-476b-bf59-f03f8aa2f0b6 | 6fa8f32c-1723-443d-bb89-4b38b4a0503d | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 06625d93-d225-4a84-9291-6ce7815f78b7 | 61f70c76-8f22-47a5-94b3-22848ea15eef | fb377a3f-06aa-4e71-b37f-9d812639adee | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 06625d93-d225-4a84-9291-6ce7815f78b7 | 8c265855-16fa-4249-837f-d629b0a378af | 2dea2a26-637b-4edf-aef2-01b5c928e41c | 2026-10-07 03:08 | 2026-10-07 03:08 |
| d2203ad4-6eb7-4b65-a275-499979cbd398 | d784db6e-fae2-4796-97b3-5dc0d6b360c8 | c106f669-992e-4f9a-8a86-3443a7402302 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| d2203ad4-6eb7-4b65-a275-499979cbd398 | 248dc10e-4b6e-47e6-94bc-830a0df6c254 | f1281ac0-677b-44d6-90ae-2a45d3dcff9d | 2026-10-07 03:08 | 2026-10-07 03:08 |
| d2203ad4-6eb7-4b65-a275-499979cbd398 | cf5abc3e-0fc9-4b01-9d7e-6e7534ee1e86 | 965c5bf1-072f-40c8-b7e7-9f378d146889 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| d2203ad4-6eb7-4b65-a275-499979cbd398 | 6c007554-4fe3-4245-b617-9cd33c081535 | b9bc05ec-9ab3-4e90-891d-27f4524106c9 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| d2203ad4-6eb7-4b65-a275-499979cbd398 | fe22b81f-2e1b-48de-ad58-73eba04c4051 | 63ccef05-afe9-4da1-b0be-f2f9e9831c59 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| d2203ad4-6eb7-4b65-a275-499979cbd398 | 25a8f2eb-46e7-48ab-a0fa-ebbddf1de855 | a823cb51-f37d-4eb4-9556-d2bfa93a6dda | 2026-10-07 03:08 | 2026-10-07 03:08 |
| d2203ad4-6eb7-4b65-a275-499979cbd398 | 4fe37604-4e78-4b9b-9615-a165b42da8bf | 1c8f4cf8-cd37-42c0-bd22-326c5a15e4aa | 2026-10-07 03:08 | 2026-10-07 03:08 |
| d2203ad4-6eb7-4b65-a275-499979cbd398 | 7fe38161-e63c-476b-bf59-f03f8aa2f0b6 | e9e43946-940a-44c1-ab6a-f9150457b22e | 2026-10-07 03:08 | 2026-10-07 03:08 |
| d2203ad4-6eb7-4b65-a275-499979cbd398 | 8c265855-16fa-4249-837f-d629b0a378af | f0dfa958-5096-4911-b3eb-c8084413eecf | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 47d6d8a4-d75b-4da4-aa24-b0115d76570e | fe22b81f-2e1b-48de-ad58-73eba04c4051 | 593caca0-776d-48f0-92ca-0825949fba5f | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 47d6d8a4-d75b-4da4-aa24-b0115d76570e | aafafd3f-d9c1-4d20-999c-41bbb43432d6 | ae623bad-0544-45b4-913c-46af15fea9a3 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 47d6d8a4-d75b-4da4-aa24-b0115d76570e | 8330d265-d909-4eb8-af74-ac104e3c80e7 | c6f8b7ac-603d-42fe-9ffc-4a329167d5a5 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 47d6d8a4-d75b-4da4-aa24-b0115d76570e | 4fe37604-4e78-4b9b-9615-a165b42da8bf | 3487ea87-d355-4f6b-852c-f797d12efbb9 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 47d6d8a4-d75b-4da4-aa24-b0115d76570e | 926ed71b-b0ce-4d00-952e-0ca0380fc66c | a2d8454c-f131-4e04-8fe2-a0fcbc1988f8 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 47d6d8a4-d75b-4da4-aa24-b0115d76570e | 7fe38161-e63c-476b-bf59-f03f8aa2f0b6 | b16421c0-e990-4155-8dfa-6b9a3b77dde6 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 47d6d8a4-d75b-4da4-aa24-b0115d76570e | 8c265855-16fa-4249-837f-d629b0a378af | 111a5282-c7f6-4f60-b58b-61cacee6d533 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 51255f49-f5fd-4343-ada9-833c719974f6 | db60c9fe-90d6-46ed-8dba-2fe39681cbad | b8fa5178-90d3-4c13-a677-84d29e97e73b | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 51255f49-f5fd-4343-ada9-833c719974f6 | fef71ef5-97e2-46e8-9299-4b518ac894c0 | f3050881-3253-4dce-9692-332437d32e7c | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 51255f49-f5fd-4343-ada9-833c719974f6 | a49e57bc-de39-4ae8-a8ca-14c17eafbebd | cf8c0afc-25d2-4bfb-9c6a-bf5db488947a | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 51255f49-f5fd-4343-ada9-833c719974f6 | a44e8e33-379e-4d05-9a5d-47f5a4af540e | db492e93-d30a-486c-a995-786267520569 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 51255f49-f5fd-4343-ada9-833c719974f6 | b4e47221-0eb6-405f-a7ec-94ede9696bf0 | c6709e20-e48b-4f9a-ae32-b3b1258cb907 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 51255f49-f5fd-4343-ada9-833c719974f6 | ecb43e68-281d-4850-9d65-bd373452f59a | 5792fd84-fe63-481a-bcd5-536693c719b4 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 51255f49-f5fd-4343-ada9-833c719974f6 | 084b7fb9-9c2f-4c88-8b3f-f65b935351e2 | 75dedec0-0db8-443c-b8b4-e202d9349da5 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 51255f49-f5fd-4343-ada9-833c719974f6 | 4fe37604-4e78-4b9b-9615-a165b42da8bf | 1641f0a2-f576-40fa-801a-f7a2e4185dda | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 51255f49-f5fd-4343-ada9-833c719974f6 | 926ed71b-b0ce-4d00-952e-0ca0380fc66c | 5b420a26-1629-4230-a700-fa689adfff17 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 51255f49-f5fd-4343-ada9-833c719974f6 | 7fe38161-e63c-476b-bf59-f03f8aa2f0b6 | adca2e0d-061b-402a-a94d-cd06ca7bf9a3 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 51255f49-f5fd-4343-ada9-833c719974f6 | cb55e0e9-a99b-420e-b5c0-7142ec27309a | 7ddd47cc-e1aa-492a-bf59-943f1e91cc16 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 35f76933-b8a5-404d-9c69-c997f6747547 | fbb5fc20-13a2-4eb6-b654-90033b65a389 | dc1a6815-ed58-4f00-8c0a-d8d79fe4208c | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 35f76933-b8a5-404d-9c69-c997f6747547 | 084b7fb9-9c2f-4c88-8b3f-f65b935351e2 | dc86eea8-7755-46d3-b30a-4eb3e5ad9f2b | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 35f76933-b8a5-404d-9c69-c997f6747547 | 604af5f5-7daf-4165-96a2-ceebb8c7cee2 | c8a28c7d-7f09-4fc2-a2af-67345b34e9f8 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 35f76933-b8a5-404d-9c69-c997f6747547 | db60c9fe-90d6-46ed-8dba-2fe39681cbad | 9a83f1c2-db1d-4782-8106-2f5c04362878 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 35f76933-b8a5-404d-9c69-c997f6747547 | 4fe37604-4e78-4b9b-9615-a165b42da8bf | 701cc0e7-fb81-42bd-98cc-f92c6d365086 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 35f76933-b8a5-404d-9c69-c997f6747547 | 926ed71b-b0ce-4d00-952e-0ca0380fc66c | b4205b17-07d9-4fa3-852f-0dd507b4cbc8 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 35f76933-b8a5-404d-9c69-c997f6747547 | 7fe38161-e63c-476b-bf59-f03f8aa2f0b6 | b4ed3e57-0a42-4dc8-9a22-1f834ce10da2 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 35f76933-b8a5-404d-9c69-c997f6747547 | 8c265855-16fa-4249-837f-d629b0a378af | c3a65236-6c3c-48f2-9fc0-3f55a0d94b92 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 05d3f797-07a0-4941-8575-25ceeb0ba695 | b4e70be6-539c-4dd0-be4d-ba7fc2673239 | 1f63a9f5-a7b7-497c-b591-cf3f0639294d | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 05d3f797-07a0-4941-8575-25ceeb0ba695 | a9bee5b9-8b2e-42cc-830c-b9175b336b1a | e9cf4ed2-702a-48be-bdc0-3381a51c7f8e | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 05d3f797-07a0-4941-8575-25ceeb0ba695 | d3a60efa-ebca-4e87-a4bd-8a202c973169 | 22cd761f-72a4-4885-b437-4ef425dbf818 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 05d3f797-07a0-4941-8575-25ceeb0ba695 | fe22b81f-2e1b-48de-ad58-73eba04c4051 | ca3ce51f-cf0b-4786-af99-0fcd70f23f32 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 05d3f797-07a0-4941-8575-25ceeb0ba695 | ecb43e68-281d-4850-9d65-bd373452f59a | 368cee5b-9c13-4025-ab16-0c4c89b3b900 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 05d3f797-07a0-4941-8575-25ceeb0ba695 | db60c9fe-90d6-46ed-8dba-2fe39681cbad | d85029e8-4d7f-43f0-b0b8-489f836a0ffe | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 05d3f797-07a0-4941-8575-25ceeb0ba695 | 16ac96ba-94bb-4b23-9fe5-8af5379f2cdf | 6bac91a7-8257-40ce-a056-41087dee42f1 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 05d3f797-07a0-4941-8575-25ceeb0ba695 | 4fe37604-4e78-4b9b-9615-a165b42da8bf | c45db3ee-e38a-41a0-862f-d34036382016 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 05d3f797-07a0-4941-8575-25ceeb0ba695 | 926ed71b-b0ce-4d00-952e-0ca0380fc66c | 74fc1fb3-4e08-4c41-9ce0-ea73f3d42ad4 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 05d3f797-07a0-4941-8575-25ceeb0ba695 | 7fe38161-e63c-476b-bf59-f03f8aa2f0b6 | 1b886db1-8dfb-47c2-8fed-1c62a7296d1d | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 05d3f797-07a0-4941-8575-25ceeb0ba695 | 8c265855-16fa-4249-837f-d629b0a378af | c8dafc8b-8c59-4676-bbd4-432b80d4c810 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| cd398cc3-acbc-4566-9039-4a7b5ef359e5 | 16ac96ba-94bb-4b23-9fe5-8af5379f2cdf | be1e40fd-7930-46f9-968c-a72bc897ad24 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| cd398cc3-acbc-4566-9039-4a7b5ef359e5 | 986f224c-3592-4e4e-a2ed-d9415194e16f | c8a53683-1db0-4ed8-8e32-824b72de8497 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| cd398cc3-acbc-4566-9039-4a7b5ef359e5 | 6fa27407-de7f-4f65-80c9-e5fe2a618e82 | 12e1a160-b629-4e71-a4ea-c3fca7741de2 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| cd398cc3-acbc-4566-9039-4a7b5ef359e5 | 22dad4e7-04f7-4136-85ab-dc1c9549617b | 595bf705-c821-4264-b3ec-901a7a82a061 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| cd398cc3-acbc-4566-9039-4a7b5ef359e5 | 51522d7b-f061-4c7b-8e68-36b001e2de94 | 460d7767-cfa7-47da-886d-3d913100e7a6 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| cd398cc3-acbc-4566-9039-4a7b5ef359e5 | 4fe37604-4e78-4b9b-9615-a165b42da8bf | 5b87c99d-5c0d-4f0c-81bf-2fdfc9c7e95c | 2026-10-07 03:08 | 2026-10-07 03:08 |
| cd398cc3-acbc-4566-9039-4a7b5ef359e5 | 926ed71b-b0ce-4d00-952e-0ca0380fc66c | d7e0eb80-8fcd-43db-8a87-04b427aa20e1 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| cd398cc3-acbc-4566-9039-4a7b5ef359e5 | 7fe38161-e63c-476b-bf59-f03f8aa2f0b6 | bd0e6300-03ab-487d-be69-67aefc7524a7 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 5f3d25ef-cdea-4060-8ccc-e367e26ce10b | d4eafd6d-3d4f-4904-a8db-e2be54f35d70 | bcdf9894-3dab-4e02-ac41-52b41735573c | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 5f3d25ef-cdea-4060-8ccc-e367e26ce10b | ff81582d-0c6c-4838-9699-4197a7666641 | c99e6465-9b34-4e04-a2a9-f142e2bb237f | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 5f3d25ef-cdea-4060-8ccc-e367e26ce10b | cf015a41-2ef4-4278-a384-5422a80609da | c494232a-af13-476d-af2a-12de39687f77 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 5f3d25ef-cdea-4060-8ccc-e367e26ce10b | 96501a90-9a2d-4ac8-9318-0fe2cf19cf2c | e076f990-01c8-48c7-b0b2-67265371470e | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 5f3d25ef-cdea-4060-8ccc-e367e26ce10b | 3670c7f1-5887-4b7a-ad73-fc93c6d2ae05 | d0c7e935-76ec-4337-8db7-3bd2efe11e8b | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 5f3d25ef-cdea-4060-8ccc-e367e26ce10b | 16ac96ba-94bb-4b23-9fe5-8af5379f2cdf | 619ad8b9-6b2e-4934-bad5-2095f9e76cee | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 5f3d25ef-cdea-4060-8ccc-e367e26ce10b | 4fe37604-4e78-4b9b-9615-a165b42da8bf | b371fb91-2adb-4645-ab2d-1be1411adcb4 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 5f3d25ef-cdea-4060-8ccc-e367e26ce10b | 926ed71b-b0ce-4d00-952e-0ca0380fc66c | eb6d4c5b-0b32-4040-9029-11791528d9f1 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 5f3d25ef-cdea-4060-8ccc-e367e26ce10b | 7fe38161-e63c-476b-bf59-f03f8aa2f0b6 | 65b07f50-9b3e-49d9-bcb4-7f2484c8931f | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 2de053c4-17a2-4001-9643-b25455085f15 | 71a32325-6a4c-46c3-87b7-69b805e63673 | 936301b8-77ff-4844-8182-0c73b9bb84e8 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 2de053c4-17a2-4001-9643-b25455085f15 | 57ff6a77-4ae9-41ee-b9e0-ae67d494aac1 | 38842eec-84d3-4560-8e3e-676e3eca82e8 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 2de053c4-17a2-4001-9643-b25455085f15 | dc31a7e5-6ff1-4bf9-ac29-8d3cfdd166df | 918330c2-9ee6-4781-aafd-66948c31a0eb | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 2de053c4-17a2-4001-9643-b25455085f15 | f285a736-57e4-4563-8d19-da3353e20569 | 3b9bc144-f9fa-402e-9f01-4988119d6780 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 2de053c4-17a2-4001-9643-b25455085f15 | fe22b81f-2e1b-48de-ad58-73eba04c4051 | d0a3d0a7-399d-4cc5-a96e-01a74f124e09 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 2de053c4-17a2-4001-9643-b25455085f15 | 4fe37604-4e78-4b9b-9615-a165b42da8bf | a6cb3915-e28f-4fb5-8196-ab2216518be2 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 2de053c4-17a2-4001-9643-b25455085f15 | 926ed71b-b0ce-4d00-952e-0ca0380fc66c | 72f07f86-158a-4fb1-958e-f3e05eea68e1 | 2026-10-07 03:08 | 2026-10-07 03:08 |
| 2de053c4-17a2-4001-9643-b25455085f15 | 7fe38161-e63c-476b-bf59-f03f8aa2f0b6 | bbda6344-440b-4419-9182-60747bd0a762 | 2026-10-07 03:08 | 2026-10-07 03:08 |


### <a id="refresh-tokens"></a>Table: `refresh_tokens` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

## 📁 Module: Tasks, Workflow & System Logs

### <a id="tasks"></a>Table: `tasks` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="workflow-events"></a>Table: `workflow_events` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="notifications"></a>Table: `notifications` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

### <a id="audit-logs"></a>Table: `audit_logs` (0 records)

_Is table me abhi koi data nahi hai (0 records)._

## ⚪ Tables with 0 Records (Schema Only)

Ye tables database schema me registered hain lekin filhal inme koi record inserted nahi hai:

- `attachments`
- `audit_logs`
- `bom_headers`
- `bom_items`
- `customers`
- `design_documents`
- `design_tasks`
- `dispatch_documents`
- `dispatches`
- `drawing_approvals`
- `drawing_revision_cycles`
- `drawing_revisions`
- `drawings`
- `holds`
- `material_inward_items`
- `material_inwards`
- `material_issues`
- `material_receipts`
- `material_reservations`
- `materials`
- `notification_preferences`
- `notification_templates`
- `notifications`
- `production_jobs`
- `production_outputs`
- `production_plans`
- `production_stage_logs`
- `production_stages`
- `purchase_order_items`
- `purchase_order_status_historys`
- `purchase_orders`
- `purchase_requirement_items`
- `purchase_requirement_status_histories`
- `purchase_requirements`
- `qc_checklist_items`
- `qc_checklist_masters`
- `qc_inspection_items`
- `qc_inspections`
- `qc_rework_records`
- `refresh_tokens`
- `sales_order_items`
- `sales_orders`
- `stock_ledgers`
- `storage_locations`
- `store_check_items`
- `store_checks`
- `supplier_quotations`
- `suppliers`
- `tasks`
- `warehouses`
- `workflow_events`

