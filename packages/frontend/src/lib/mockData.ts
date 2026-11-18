import {
  ControlTowerData,
  Customer,
  SalesOrder,
  Task,
  Drawing,
  BOM,
  StockSummary,
  PurchaseOrder,
  ProductionJob,
  QCInspection,
  Dispatch,
  Notification,
} from "@/types";

export const MOCK_CONTROL_TOWER: ControlTowerData = {
  total_active_orders: 0,
  critical_delayed_orders: 0,
  orders_on_hold: 0,
  pipeline_value: 0,
  shortage_bom_count: 0,
  low_stock_materials_count: 0,
  orders_by_status: {},
  orders_by_priority: {},
  department_workload: {
    "Design / CAD": 0,
    "BOM & Stores": 0,
    "Procurement": 0,
    "Fabrication Floor": 0,
    "Quality Control": 0,
    "Dispatch": 0,
  },
};

export const MOCK_CUSTOMERS: Customer[] = [];

export const MOCK_SALES_ORDERS: SalesOrder[] = [];

export const MOCK_TASKS: Task[] = [];

export const MOCK_DRAWINGS: Drawing[] = [];

export const MOCK_BOM: BOM = {
  id: "",
  sales_order_id: "",
  bom_number: "",
  status: "DRAFT",
  has_shortage: false,
  total_cost: 0,
  created_at: new Date().toISOString(),
  items: [],
};

export const MOCK_STOCK: StockSummary[] = [];

export const MOCK_NOTIFICATIONS: Notification[] = [];
