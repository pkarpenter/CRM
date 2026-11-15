export type OrderStatus =
  | "DRAFT"
  | "CONFIRMED"
  | "IN_PLANNING"
  | "IN_PRODUCTION"
  | "READY_FOR_DISPATCH"
  | "DISPATCHED"
  | "DELIVERED"
  | "COMPLETED"
  | "HOLD"
  | "CANCELLED";

export type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export type TaskStatus =
  | "PENDING"
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "ON_HOLD"
  | "COMPLETED"
  | "CANCELLED";

export interface UserRole {
  id: string;
  name: string;
  display_name: string;
}

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  department_id?: string | null;
  department_name?: string | null;
  is_active: boolean;
  is_superadmin: boolean;
  roles: UserRole[];
  permissions: string[];
  theme_mode: "light" | "dark" | "system";
  theme_accent: "indigo" | "emerald" | "blue" | "violet" | "rose" | "amber" | "slate";
}

export interface Customer {
  id: string;
  code: string;
  company_name: string;
  contact_person?: string;
  email?: string;
  phone?: string;
  city?: string;
  state?: string;
  country?: string;
  is_active: boolean;
  created_at: string;
}

export interface SalesOrderItem {
  id: string;
  sales_order_id: string;
  item_number: number;
  description: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  unit?: string;
}

export interface SalesOrder {
  id: string;
  order_number: string;
  customer_id: string;
  customer_name?: string;
  customer_contact?: string;
  po_number?: string;
  po_date?: string;
  order_date?: string;
  title: string;
  product_description?: string;
  status: OrderStatus;
  priority: Priority;
  current_stage?: string;
  total_amount: number;
  quantity: number;
  unit?: string;
  original_delivery_date: string;
  current_delivery_date?: string;
  required_delivery_date?: string;
  sales_person?: string;
  quotation_reference?: string;
  item_type?: string;
  special_instructions?: string;
  attachment_name?: string;
  revision_count: number;
  created_at: string;
  updated_at: string;
  items?: SalesOrderItem[];
}

export interface Task {
  id: string;
  sales_order_id: string;
  sales_order_number?: string;
  department_id?: string;
  department_name?: string;
  task_type: string;
  stage?: string;
  title?: string;
  priority: Priority;
  status: TaskStatus;
  allowed_days: number;
  created_at: string;
  target_date?: string;
  assigned_to?: string;
  assigned_to_name?: string;
  hold_reason?: string;
}

export type DrawingStatus =
  | "Pending"
  | "Under Preparation"
  | "Submitted for Approval"
  | "Revision Required"
  | "Approved";

export type DesignDocType =
  | "GA Drawing"
  | "Fabrication Drawing"
  | "Customer Drawing"
  | "Technical Documents"
  | "Revised Drawings";

export interface DesignDocument {
  id: string;
  drawing_id: string;
  doc_type: DesignDocType | string;
  file_name: string;
  file_url?: string;
  file_size?: number;
  file_type?: string;
  revision?: string;
  notes?: string;
  uploaded_by?: string;
  uploaded_at: string;
}

export interface DrawingRevision {
  id: string;
  drawing_id: string;
  revision_number: string | number;
  file_name?: string;
  file_url?: string;
  file_path?: string;
  file_size?: number;
  status?: string;
  notes?: string;
  comments?: string;
  uploaded_by?: string;
  uploaded_at?: string;
  created_at?: string;
}

export interface DrawingActivityLog {
  id: string;
  drawing_id: string;
  action_type: "STATUS_CHANGE" | "DATA_CHANGE" | "DOC_UPLOAD" | "REVISION_CREATED" | "SIGN_OFF" | "DATE_CHANGED";
  description: string;
  reason?: string;
  previous_value?: string;
  new_value?: string;
  changed_by: string;
  duration_from_previous?: string;
  created_at: string;
}

export interface Drawing {
  id: string;
  sales_order_id?: string;
  sales_order_number?: string;
  sales_order_date?: string;
  drawing_number: string;
  title: string;
  description?: string;
  customer_name?: string;
  customer_po_number?: string;
  item_type?: string;
  product_description?: string;
  quantity?: number;
  assigned_to?: string;
  design_start_date?: string;
  target_completion_date?: string;
  actual_completion_date?: string;
  current_revision: string;
  current_revision_number?: number;
  status: DrawingStatus | string;
  approved_by?: string;
  approved_at?: string;
  approval_reason?: string;
  created_at: string;
  updated_at?: string;
  revisions: DrawingRevision[];
  documents: DesignDocument[];
  activity_logs?: DrawingActivityLog[];
}

export interface BOMItem {
  id: string;
  bom_id?: string;
  bom_header_id?: string;
  item_number: number;
  part_number?: string;
  component_description?: string;
  description?: string;
  material_id: string;
  material_code?: string;
  material_name?: string;
  grade?: string;
  size?: string;
  required_quantity: number;
  unit?: string;
  available_stock?: number;
  reserved_stock?: number;
  shortage?: number;
  availability_status?: "AVAILABLE" | "PARTIAL" | "SHORTAGE" | "NOT_AVAILABLE" | string;
  status?: "Pending" | "In Preparation" | "Approved" | "Rejected" | string;
  remarks?: string;
  unit_cost?: number;
  total_cost?: number;
  stock_status?: "AVAILABLE" | "SHORTAGE";
  on_hand?: number;
}

export interface BOM {
  id: string;
  sales_order_id: string;
  sales_order_number?: string;
  drawing_id?: string;
  drawing_number?: string;
  drawing_status?: string;
  product_description?: string;
  bom_number: string;
  status: "Pending" | "In Preparation" | "Completed" | "Approved" | string;
  version?: number;
  remarks?: string;
  is_validated?: boolean;
  has_shortage?: boolean;
  total_cost?: number;
  completed_at?: string;
  completed_by?: string;
  approved_at?: string;
  approved_by?: string;
  created_at: string;
  updated_at?: string;
  items: BOMItem[];
}

export interface StockSummary {
  material_id: string;
  material_code: string;
  material_name: string;
  unit: string;
  on_hand: number;
  reserved: number;
  available: number;
  minimum_stock: number;
  is_low_stock: boolean;
  reserved_orders?: string[];
}

export interface PurchaseRequest {
  id: string;
  pr_number: string;
  sales_order_id?: string;
  status: "DRAFT" | "SUBMITTED" | "APPROVED" | "PO_CREATED" | "CANCELLED";
  required_by_date?: string;
  created_at: string;
  items_count: number;
}


export interface ProductionJob {
  id: string;
  job_number: string;
  sales_order_id: string;
  sales_order_number?: string;
  status: "PLANNED" | "IN_PROGRESS" | "ON_HOLD" | "COMPLETED" | "CANCELLED";
  current_stage: string;
  quantity: number;
  completed_quantity: number;
  started_at?: string;
  completed_at?: string;
}

export interface QCInspection {
  id: string;
  inspection_number: string;
  production_job_id?: string;
  sales_order_id: string;
  result: "PENDING" | "APPROVED" | "REJECTED" | "REWORK_REQUIRED";
  overall_remarks?: string;
  inspected_by_name?: string;
  created_at: string;
}

export interface Dispatch {
  id: string;
  dispatch_number: string;
  sales_order_id: string;
  sales_order_number?: string;
  status: "PENDING" | "PACKED" | "DISPATCHED" | "DELIVERED";
  total_packages?: number;
  transporter_name?: string;
  vehicle_number?: string;
  tracking_number?: string;
  received_by?: string;
  dispatched_at?: string;
  delivered_at?: string;
  created_at: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  notification_type: "INFO" | "WARNING" | "CRITICAL" | "SUCCESS";
  is_read: boolean;
  link_url?: string;
  created_at: string;
}

export interface ControlTowerData {
  total_active_orders: number;
  critical_delayed_orders: number;
  orders_on_hold: number;
  orders_by_status: Record<string, number>;
  orders_by_priority: Record<string, number>;
  department_workload: Record<string, number>;
  shortage_bom_count: number;
  low_stock_materials_count: number;
  pipeline_value: number;
}

export interface StoreCheckItem {
  id: string;
  store_check_id?: string;
  bom_item_id?: string;
  item_number?: number | string;
  order_id?: string;
  order_number?: string;
  order_date?: string;
  sales_order_date?: string;
  customer_name?: string;
  bom_id?: string;
  bom_number?: string;
  material_id?: string;
  material_code?: string;
  material_name?: string;
  component_description?: string;
  part_number?: string;
  size?: string;
  grade?: string;
  unit?: string;
  required_quantity: number;
  available_stock: number;
  reserved_stock: number;
  free_stock: number;
  shortage_quantity: number;
  availability_status: "AVAILABLE" | "PARTIALLY_AVAILABLE" | "NOT_AVAILABLE" | string;
  reservation_id?: string;
  purchase_requirement_item_id?: string;
  remarks?: string;
}

export interface StoreCheck {
  id: string;
  bom_header_id: string;
  sales_order_id: string;
  sales_order_number?: string;
  customer_name?: string;
  product_description?: string;
  status: "IN_PROGRESS" | "COMPLETED" | string;
  checked_by?: string;
  checked_at?: string;
  completed_by?: string;
  completed_at?: string;
  remarks?: string;
  items: StoreCheckItem[];
  created_at: string;
  updated_at?: string;
}

export interface MaterialReservation {
  id: string;
  material_id: string;
  material_code?: string;
  material_name?: string;
  sales_order_id: string;
  sales_order_number?: string;
  order_number?: string;
  customer_name?: string;
  bom_item_id?: string;
  reserved_quantity: number;
  issued_quantity: number;
  status: "ACTIVE" | "FULFILLED" | "CANCELLED" | string;
  remarks?: string;
  created_at?: string;
}

export interface AuditLog {
  id: string;
  user_id: string;
  entity_type: string;
  entity_id: string;
  action: "CREATE" | "UPDATE" | "DELETE" | "RESERVE" | "STATUS_CHANGE" | string;
  field_name?: string;
  old_value?: string;
  new_value?: string;
  timestamp: string;
  request_id?: string;
  details?: string;
}

// ==========================================
// MODULE 5: PURCHASE DEPARTMENT TYPES
// ==========================================

export type PurchaseStatus =
  | "Purchase Required"
  | "RFQ Sent"
  | "Quotation Received"
  | "PO Pending"
  | "PO Released"
  | "Material In Transit"
  | "Material Received"
  | "QC/Inspection Pending"
  | "Accepted"
  | "Rejected";

export interface MaterialShortageItem {
  id: string; // Requirement item ID
  pr_id: string;
  pr_number: string;
  sales_order_id?: string | null;
  sales_order_number?: string | null;
  sales_order_date?: string | null;
  customer_id?: string | null;
  customer_name?: string | null;
  is_manual?: boolean;
  order_type?: string;
  material_id: string;
  material_code?: string | null;
  material_name?: string | null;
  material_grade?: string | null;
  material_size?: string | null;
  required_quantity: number;
  available_quantity: number;
  shortage_quantity: number;
  unit?: string | null;
  required_by_date?: string | null;
  supplier_id?: string | null;
  supplier_name?: string | null;
  purchase_order_id?: string | null;
  po_number?: string | null;
  po_date?: string | null;
  expected_inward_date?: string | null;
  actual_inward_date?: string | null;
  status: PurchaseStatus | string;
  delay_days: number;
  is_delayed: boolean;
  rejected_quantity: number;
  remarks?: string | null;
}

export interface PurchaseRequirementItem {
  id: string;
  requirement_id: string;
  material_id: string;
  required_quantity: number;
  available_quantity: number;
  shortage_quantity: number;
  unit?: string;
  required_by_date?: string | null;
  supplier_id?: string | null;
  purchase_order_id?: string | null;
  po_number?: string | null;
  po_date?: string | null;
  expected_inward_date?: string | null;
  actual_inward_date?: string | null;
  status: PurchaseStatus | string;
  rejected_quantity: number;
  reopened_from_item_id?: string | null;
  remarks?: string | null;
  material?: {
    id: string;
    code: string;
    name: string;
    grade?: string;
    size?: string;
    unit?: string;
  };
  supplier?: {
    id: string;
    code: string;
    name: string;
    contact_person?: string;
  };
}

export interface PurchaseRequirement {
  id: string;
  pr_number?: string;
  sequence_number: number;
  sales_order_id?: string | null;
  sales_order_number?: string;
  customer_name?: string;
  is_manual?: boolean;
  order_type?: string;
  bom_header_id?: string | null;
  store_check_id?: string | null;
  status: string;
  required_by_date?: string | null;
  remarks?: string | null;
  created_at: string;
  items: PurchaseRequirementItem[];
  status_history?: {
    id: string;
    from_status?: string | null;
    to_status: string;
    changed_by: string;
    changed_at: string;
    remarks?: string | null;
  }[];
}

export interface PurchaseOrderItem {
  id: string;
  purchase_order_id: string;
  material_id: string;
  quantity: number;
  unit?: string;
  unit_price?: number;
  total_price?: number;
  received_quantity: number;
  remarks?: string | null;
  material?: {
    id: string;
    code: string;
    name: string;
    grade?: string;
    size?: string;
    category_name?: string;
  };
}

export interface PurchaseOrder {
  id: string;
  po_number: string;
  sequence_number: number;
  supplier_id: string;
  sales_order_id?: string | null;
  sales_order_number?: string;
  sales_order_date?: string;
  requirement_id?: string | null;
  requirement?: {
    id: string;
    pr_number?: string;
  };
  indent_number?: string;
  item_type?: string;
  status: "PO_PENDING" | "PO_RELEASED" | "IN_TRANSIT" | "RECEIVED" | "CANCELLED" | string;
  order_date: string;
  expected_delivery_date?: string | null;
  actual_delivery_date?: string | null;
  total_amount?: number;
  currency: string;
  payment_terms?: string | null;
  remarks?: string | null;
  created_at: string;
  items: PurchaseOrderItem[];
  supplier?: {
    id: string;
    code: string;
    name: string;
    contact_person?: string;
    phone?: string;
    email?: string;
  };
  status_history?: {
    id: string;
    from_status?: string | null;
    to_status: string;
    changed_by: string;
    changed_at: string;
    remarks?: string | null;
  }[];
}

export interface SupplierQuotation {
  id: string;
  supplier_id: string;
  material_id: string;
  requirement_id?: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  delivery_days?: number | null;
  validity_days?: number | null;
  status: string;
  remarks?: string | null;
  created_at: string;
  supplier?: {
    id: string;
    name: string;
    code: string;
  };
  material?: {
    id: string;
    name: string;
    code: string;
  };
}

export interface PurchaseDashboardSummary {
  total_shortages: number;
  purchase_required_count: number;
  rfq_sent_count: number;
  quotation_received_count: number;
  po_pending_count: number;
  po_released_count: number;
  in_transit_count: number;
  material_received_count: number;
  qc_pending_count: number;
  accepted_count: number;
  rejected_count: number;
  delayed_count: number;
  total_po_value: number;
}


