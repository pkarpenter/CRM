"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Boxes,
  Search,
  CheckCircle,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  ShieldCheck,
  RefreshCw,
  Layers,
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  Lock,
  Unlock,
  Send,
  Info,
  Calendar,
  Activity,
  Edit3,
  Trash2,
  Filter,
  History,
  FileClock,
  Check,
  X,
  MoreVertical,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { api } from "@/lib/api";
import { formatDateTime, formatDate } from "@/lib/utils";
import { MOCK_STOCK } from "@/lib/mockData";
import { StockSummary, StoreCheckItem, AuditLog } from "@/types";
import { AgGridReact } from "ag-grid-react";
import {
  AllCommunityModule,
  ModuleRegistry,
  ColDef,
  themeQuartz,
  colorSchemeDark,
} from "ag-grid-community";

ModuleRegistry.registerModules([AllCommunityModule]);

const pitchBlackAgTheme = themeQuartz.withPart(colorSchemeDark).withParams({
  backgroundColor: "#09090b",
  foregroundColor: "#f4f4f5",
  headerBackgroundColor: "#0f172a",
  headerTextColor: "#94a3b8",
  borderColor: "#1e293b",
  rowBorder: true,
  borderRadius: 12,
  accentColor: "#f59e0b",
  headerFontSize: 11,
  fontSize: 12,
  rowHeight: 62,
  headerHeight: 44,
  cellHorizontalPadding: 16,
});

interface DemoOrder {
  id: string;
  order_number: string;
  order_date?: string;
  created_at?: string;
  customer_name: string;
  product_description: string;
  bom_id: string;
  bom_number: string;
  drawing_number: string;
  drawing_status: string;
  status: string;
  target_date: string;
}

const DEFAULT_DEMO_ORDERS: DemoOrder[] = [
  {
    id: "so-101",
    order_number: "SO-2026-0042",
    customer_name: "Reliance Petrochem Ltd",
    product_description: "High Pressure Heat Exchanger Shell (12 Bar, SA516 Gr 70)",
    bom_id: "bom-101",
    bom_number: "BOM-SO-2026-0042",
    drawing_number: "DWG-SO-2026-0042-GA (Rev B)",
    drawing_status: "Approved",
    status: "STORE_CHECK",
    target_date: "2026-10-25",
  },
  {
    id: "so-102",
    order_number: "SO-2026-0043",
    customer_name: "Larsen & Toubro Heavy Eng",
    product_description: "Storage Pressure Vessel Dished Ends (3000mm Dia, SS304L)",
    bom_id: "bom-102",
    bom_number: "BOM-SO-2026-0043",
    drawing_number: "DWG-SO-2026-0043-DE (Rev A)",
    drawing_status: "Approved",
    status: "STORE_CHECK",
    target_date: "2026-11-05",
  },
  {
    id: "so-103",
    order_number: "SO-2026-0044",
    customer_name: "Bharat Heavy Electricals Ltd",
    product_description: "Industrial Boiler Feedwater Header (35 Bar)",
    bom_id: "bom-103",
    bom_number: "BOM-SO-2026-0044",
    drawing_number: "DWG-SO-2026-0044-HDR (Rev A)",
    drawing_status: "Approved",
    status: "MATERIAL_READY",
    target_date: "2026-10-30",
  },
];

const DEFAULT_STORE_CHECK_ITEMS: Record<string, StoreCheckItem[]> = {
  "so-101": [
    {
      id: "sci-101-1",
      store_check_id: "sc-101",
      order_id: "so-101",
      order_number: "SO-2026-0042",
      customer_name: "Reliance Petrochem Ltd",
      bom_id: "bom-101",
      bom_number: "BOM-SO-2026-0042",
      bom_item_id: "bi-1",
      item_number: 1,
      material_id: "mat-01",
      material_code: "PL-SA516-25",
      material_name: "Steel Plate SA516 Gr 70 (25mm Thk)",
      component_description: "Steel Plate SA516 Gr 70 (25mm Thk)",
      part_number: "PL-SA516-25",
      size: "25mm Thk",
      grade: "SA516 Gr 70",
      unit: "MT",
      required_quantity: 8.5,
      available_stock: 5.7,
      reserved_stock: 0,
      free_stock: 5.7,
      shortage_quantity: 2.8,
      availability_status: "PARTIALLY_AVAILABLE",
      purchase_requirement_item_id: "PR-SO-2026-0042-ITEM-1",
      remarks: "PR created for shortage quantity: 2.8 (Partial shortage portion only)",
    },
    {
      id: "sci-101-2",
      store_check_id: "sc-101",
      order_id: "so-101",
      order_number: "SO-2026-0042",
      customer_name: "Reliance Petrochem Ltd",
      bom_id: "bom-101",
      bom_number: "BOM-SO-2026-0042",
      bom_item_id: "bi-2",
      item_number: 2,
      material_id: "mat-02",
      material_code: "FL-ANSI-150-12",
      material_name: "ANSI 150# 12-inch WNRF Flange A105",
      component_description: "ANSI 150# 12-inch WNRF Flange A105",
      part_number: "FL-ANSI-150-12",
      size: '12" Class 150',
      grade: "A105",
      unit: "NOS",
      required_quantity: 4.0,
      available_stock: 0.0,
      reserved_stock: 0,
      free_stock: 0.0,
      shortage_quantity: 4.0,
      availability_status: "NOT_AVAILABLE",
      purchase_requirement_item_id: "PR-SO-2026-0042-ITEM-2",
      remarks: "PR created for shortage quantity: 4 (Full shortage)",
    },
    {
      id: "sci-101-3",
      store_check_id: "sc-101",
      order_id: "so-101",
      order_number: "SO-2026-0042",
      customer_name: "Reliance Petrochem Ltd",
      bom_id: "bom-101",
      bom_number: "BOM-SO-2026-0042",
      bom_item_id: "bi-3",
      item_number: 3,
      material_id: "mat-03",
      material_code: "WLD-E7018-40",
      material_name: "E7018 Welding Electrodes 4.0mm",
      component_description: "E7018 Welding Electrodes 4.0mm",
      part_number: "WLD-E7018-40",
      size: "4.0mm Dia",
      grade: "E7018",
      unit: "KG",
      required_quantity: 120.0,
      available_stock: 330.0,
      reserved_stock: 0,
      free_stock: 330.0,
      shortage_quantity: 0.0,
      availability_status: "AVAILABLE",
      remarks: "Consumable rack A-04",
    },
    {
      id: "sci-101-4",
      store_check_id: "sc-101",
      order_id: "so-101",
      order_number: "SO-2026-0042",
      customer_name: "Reliance Petrochem Ltd",
      bom_id: "bom-101",
      bom_number: "BOM-SO-2026-0042",
      bom_item_id: "bi-4",
      item_number: 4,
      material_id: "mat-04",
      material_code: "GSK-SPWD-12",
      material_name: 'Spiral Wound Gasket 12" Class 150 SS316/Graphite',
      component_description: 'Spiral Wound Gasket 12" Class 150 SS316/Graphite',
      part_number: "GSK-SPWD-12",
      size: '12" Class 150',
      grade: "SS316/Graphite",
      unit: "NOS",
      required_quantity: 4.0,
      available_stock: 5.0,
      reserved_stock: 0,
      free_stock: 5.0,
      shortage_quantity: 0.0,
      availability_status: "AVAILABLE",
      remarks: "Zero stock in store. Immediate PR needed.",
    },
  ],
  "so-102": [
    {
      id: "sci-102-1",
      store_check_id: "sc-102",
      order_id: "so-102",
      order_number: "SO-2026-0043",
      customer_name: "Larsen & Toubro Heavy Eng",
      bom_id: "bom-102",
      bom_number: "BOM-SO-2026-0043",
      bom_item_id: "bi-102-1",
      item_number: 1,
      material_id: "mat-05",
      material_code: "PL-SS304L-16",
      material_name: "Stainless Steel Plate SS304L (16mm Thk)",
      component_description: "Stainless Steel Plate SS304L (16mm Thk)",
      part_number: "PL-SS304L-16",
      size: "16mm Thk",
      grade: "SS304L",
      unit: "MT",
      required_quantity: 6.0,
      available_stock: 2.0,
      reserved_stock: 0,
      free_stock: 2.0,
      shortage_quantity: 4.0,
      availability_status: "PARTIALLY_AVAILABLE",
      remarks: "Partial stock available in stainless bay",
    },
    {
      id: "sci-102-2",
      store_check_id: "sc-102",
      order_id: "so-102",
      order_number: "SO-2026-0043",
      customer_name: "Larsen & Toubro Heavy Eng",
      bom_id: "bom-102",
      bom_number: "BOM-SO-2026-0043",
      bom_item_id: "bi-102-2",
      item_number: 2,
      material_id: "mat-06",
      material_code: "NOZ-SS304L-4",
      material_name: 'Forged Nozzle Neck SS304L 4" Sch 40',
      component_description: 'Forged Nozzle Neck SS304L 4" Sch 40',
      part_number: "NOZ-SS304L-4",
      size: '4" Sch 40',
      grade: "SS304L",
      unit: "NOS",
      required_quantity: 2.0,
      available_stock: 0.0,
      reserved_stock: 0,
      free_stock: 0.0,
      shortage_quantity: 2.0,
      availability_status: "NOT_AVAILABLE",
      remarks: "Zero stock available",
    },
  ],
  "so-103": [
    {
      id: "sci-103-1",
      store_check_id: "sc-103",
      order_id: "so-103",
      order_number: "SO-2026-0044",
      customer_name: "Bharat Heavy Electricals Ltd",
      bom_id: "bom-103",
      bom_number: "BOM-SO-2026-0044",
      bom_item_id: "bi-103-1",
      item_number: 1,
      material_id: "mat-01",
      material_code: "PL-SA516-25",
      material_name: "Steel Plate SA516 Gr 70 (25mm Thk)",
      component_description: "Steel Plate SA516 Gr 70 (25mm Thk)",
      part_number: "PL-SA516-25",
      size: "25mm Thk",
      grade: "SA516 Gr 70",
      unit: "MT",
      required_quantity: 3.0,
      available_stock: 14.2,
      reserved_stock: 3.0,
      free_stock: 11.2,
      shortage_quantity: 0.0,
      availability_status: "AVAILABLE",
      reservation_id: "res-103-1",
      remarks: "Stock reserved against SO-2026-0044",
    },
    {
      id: "sci-103-2",
      store_check_id: "sc-103",
      order_id: "so-103",
      order_number: "SO-2026-0044",
      customer_name: "Bharat Heavy Electricals Ltd",
      bom_id: "bom-103",
      bom_number: "BOM-SO-2026-0044",
      bom_item_id: "bi-103-2",
      item_number: 2,
      material_id: "mat-03",
      material_code: "WLD-E7018-40",
      material_name: "E7018 Welding Electrodes 4.0mm",
      component_description: "E7018 Welding Electrodes 4.0mm",
      part_number: "WLD-E7018-40",
      size: "4.0mm Dia",
      grade: "E7018",
      unit: "KG",
      required_quantity: 50.0,
      available_stock: 450.0,
      reserved_stock: 50.0,
      free_stock: 400.0,
      shortage_quantity: 0.0,
      availability_status: "AVAILABLE",
      reservation_id: "res-103-2",
      remarks: "Stock reserved against SO-2026-0044",
    },
  ],
};

const DEFAULT_AUDIT_LOGS: AuditLog[] = [
  {
    id: "log-101",
    user_id: "usr-store-head",
    entity_type: "store_checks",
    entity_id: "sc-101",
    action: "CREATE",
    timestamp: "2026-10-10T14:30:00Z",
    details: "Initiated Store Material Availability Check for SO-2026-0042 (BOM-SO-2026-0042)",
  },
  {
    id: "log-102",
    user_id: "usr-store-head",
    entity_type: "material_reservations",
    entity_id: "res-103-1",
    action: "RESERVE",
    field_name: "reserved_stock",
    old_value: "0.0",
    new_value: "3.0",
    timestamp: "2026-10-10T14:45:00Z",
    details: "Reserved 3.0 units of Steel Plate SA516 Gr 70 against SO-2026-0044",
  },
  {
    id: "log-103",
    user_id: "usr-store-head",
    entity_type: "store_check_items",
    entity_id: "sci-101-2",
    action: "UPDATE",
    field_name: "remarks",
    old_value: "Pending stock verification",
    new_value: "1 unit on hand, Shortage of 3 units requires PR",
    timestamp: "2026-10-10T15:10:00Z",
    details: "Updated remarks for ANSI 150# 12-inch WNRF Flange A105",
  },
  {
    id: "log-104",
    user_id: "usr-store-head",
    entity_type: "stock_ledgers",
    entity_id: "sl-098",
    action: "CREATE",
    timestamp: "2026-10-10T15:25:00Z",
    details: "Inward GRN receipt of 20.0 MT Steel Plate SA516 (Batch: BATCH-2026-OCT-01)",
  },
  {
    id: "log-105",
    user_id: "usr-store-head",
    entity_type: "purchase_requirements",
    entity_id: "PR-STORE-2026-0042",
    action: "CREATE",
    timestamp: "2026-10-10T15:40:00Z",
    details: "Auto-created PR for shortage items against SO-2026-0042",
  },
];

export default function InventoryPage() {
  const [activeTab, setActiveTab] = useState<"store-check" | "stock-ledger" | "reservations" | "audit-trail">("store-check");
  const [orders, setOrders] = useState<DemoOrder[]>(DEFAULT_DEMO_ORDERS);
  const [selectedOrderId, setSelectedOrderId] = useState<string>("so-101");
  const [selectedOrderFilter, setSelectedOrderFilter] = useState<string>("ALL");
  const [availabilityFilter, setAvailabilityFilter] = useState<string>("ALL");
  const [storeTableSearch, setStoreTableSearch] = useState<string>("");
  const [customStockInputs, setCustomStockInputs] = useState<Record<string, boolean>>({});
  const [storeCheckMap, setStoreCheckMap] = useState<Record<string, StoreCheckItem[]>>(DEFAULT_STORE_CHECK_ITEMS);
  const [stock, setStock] = useState<StockSummary[]>(MOCK_STOCK);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(DEFAULT_AUDIT_LOGS);
  const [search, setSearch] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const gridRef = useRef<AgGridReact<StoreCheckItem>>(null);

  // Audit trail filtering
  const [auditActionFilter, setAuditActionFilter] = useState<string>("ALL");
  const [auditEntityFilter, setAuditEntityFilter] = useState<string>("ALL");
  const [auditSearch, setAuditSearch] = useState<string>("");

  // Reservations & Live Data
  const [liveReservations, setLiveReservations] = useState<any[]>([]);

  // Inward modal
  const [inwardModalOpen, setInwardModalOpen] = useState(false);
  const [selectedMaterialId, setSelectedMaterialId] = useState(MOCK_STOCK[0]?.material_id || "");
  const [inwardQty, setInwardQty] = useState(10);
  const [batchNo, setBatchNo] = useState("BATCH-2026-OCT-01");

  // Issue modal
  const [issueModalOpen, setIssueModalOpen] = useState(false);
  const [issueQty, setIssueQty] = useState(2);
  const [issueJobCard, setIssueJobCard] = useState("JOB-SO-2026-0042");
  const [issueSalesOrderId, setIssueSalesOrderId] = useState<string>("");

  // Edit Item Remarks modal
  const [editItemModalOpen, setEditItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<StoreCheckItem | null>(null);
  const [editRemarks, setEditRemarks] = useState("");
  const [editAvailabilityStatus, setEditAvailabilityStatus] = useState<string>("AVAILABLE");

  // Cancel Check confirmation modal
  const [cancelCheckModalOpen, setCancelCheckModalOpen] = useState(false);

  // Unreserve confirmation modal
  const [unreserveModalOpen, setUnreserveModalOpen] = useState(false);
  const [unreservingItem, setUnreservingItem] = useState<{
    reservationId: string;
    materialCode: string;
    materialName: string;
    quantity: number;
    orderNumber: string;
  } | null>(null);

  // Toast feedback
  const [toast, setToast] = useState<{ type: "success" | "error" | "info"; message: string } | null>(null);

  // 3-dot floating action menu
  const [menuAnchor, setMenuAnchor] = useState<{
    top: number;
    left: number;
    item: StoreCheckItem;
  } | null>(null);

  // Close 3-dot dropdown menu on click outside or window scroll
  useEffect(() => {
    if (!menuAnchor) return;
    const handleClose = () => setMenuAnchor(null);
    window.addEventListener("click", handleClose);
    window.addEventListener("scroll", handleClose, true);
    return () => {
      window.removeEventListener("click", handleClose);
      window.removeEventListener("scroll", handleClose, true);
    };
  }, [menuAnchor]);

  const showToast = (type: "success" | "error" | "info", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 5000);
  };

  // Add audit log helper
  const addAuditLog = (log: Omit<AuditLog, "id" | "timestamp">) => {
    const newLog: AuditLog = {
      ...log,
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    setAuditLogs((prev) => {
      const updated = [newLog, ...prev];
      try {
        localStorage.setItem("crm_store_audit_logs_cache", JSON.stringify(updated));
      } catch (e) {
        console.warn("Audit log save error", e);
      }
      return updated;
    });
  };

  // Load persistence from database + localStorage + discover approved BOMs
  useEffect(() => {
    // 1. Load cached state for immediate display
    try {
      const cachedOrders = localStorage.getItem("crm_store_orders_cache");
      if (cachedOrders) setOrders(JSON.parse(cachedOrders));
      const cachedChecks = localStorage.getItem("crm_store_checks_cache");
      if (cachedChecks) setStoreCheckMap(JSON.parse(cachedChecks));
      const cachedStock = localStorage.getItem("crm_stock_cache");
      if (cachedStock) setStock(JSON.parse(cachedStock));
      const cachedLogs = localStorage.getItem("crm_store_audit_logs_cache");
      if (cachedLogs) setAuditLogs(JSON.parse(cachedLogs));
    } catch {}

    // 2. Fetch live data from backend
    const loadLiveData = async () => {
      try {
        const [soRes, bomRes, scRes, stockRes, resvRes, auditRes] = await Promise.allSettled([
          api.get("/sales-orders?page=1&page_size=100"),
          api.get("/bom?page=1&page_size=100"),
          api.get("/inventory/store-checks?page_size=100"),
          api.get("/inventory/stock-summary?page_size=100"),
          api.get("/inventory/reservations?page_size=100"),
          api.get("/audit-logs?page_size=50"),
        ]);

        let liveStockList: StockSummary[] = [];
        if (stockRes.status === "fulfilled" && stockRes.value.data?.data) {
          liveStockList = stockRes.value.data.data.map((s: any) => ({
            material_id: s.material_id,
            material_code: s.material_code,
            material_name: s.material_name,
            unit: s.unit_symbol || "NOS",
            on_hand: Number(s.on_hand_stock ?? s.on_hand ?? 0),
            reserved: Number(s.reserved_stock ?? s.reserved ?? 0),
            available: Number(s.free_stock ?? s.available ?? 0),
            minimum_stock: Number(s.minimum_stock ?? 0),
            is_low_stock: Boolean(s.is_low_stock),
            reserved_orders: s.reserved_orders || [],
          }));
          if (liveStockList.length > 0) {
            setStock(liveStockList);
          }
        }

        if (resvRes.status === "fulfilled" && Array.isArray(resvRes.value.data?.data)) {
          setLiveReservations(resvRes.value.data.data);
        }

        if (auditRes.status === "fulfilled" && Array.isArray(auditRes.value.data?.data)) {
          const freshLogs = auditRes.value.data.data;
          setAuditLogs((prev) => {
            const existingIds = new Set(prev.map((l) => l.id));
            const fresh = freshLogs.filter((l: any) => !existingIds.has(l.id));
            return [...fresh, ...prev];
          });
        }

        const liveSalesOrders = soRes.status === "fulfilled" && Array.isArray(soRes.value.data?.data) ? soRes.value.data.data : [];
        const liveBoms = bomRes.status === "fulfilled" && Array.isArray(bomRes.value.data?.data) ? bomRes.value.data.data : [];
        const liveStoreChecks = scRes.status === "fulfilled" && Array.isArray(scRes.value.data?.data) ? scRes.value.data.data : [];

        const bomBySoId = new Map<string, any>();
        liveBoms.forEach((b: any) => {
          if (b.sales_order_id) bomBySoId.set(b.sales_order_id, b);
          if (b.sales_order_number) bomBySoId.set(b.sales_order_number, b);
        });

        const scBySoId = new Map<string, any>();
        liveStoreChecks.forEach((sc: any) => {
          if (sc.sales_order_id) scBySoId.set(sc.sales_order_id, sc);
          if (sc.sales_order_number) scBySoId.set(sc.sales_order_number, sc);
          if (sc.order_number) scBySoId.set(sc.order_number, sc);
        });

        const liveOrders: DemoOrder[] = [];
        const liveCheckItems: Record<string, StoreCheckItem[]> = {};

        liveSalesOrders.forEach((so: any) => {
          const matchedBom = bomBySoId.get(so.id) || bomBySoId.get(so.order_number);
          const matchedSc = scBySoId.get(so.id) || scBySoId.get(so.order_number);

          const customerName = so.customer?.company_name || so.customer_name || "Customer";
          const orderNum = so.order_number || `SO-${so.id.substring(0, 8)}`;
          const bomNum = matchedSc?.bom_number || matchedBom?.bom_number || `BOM-${orderNum}`;

          const mappedOrder: DemoOrder = {
            id: so.id,
            order_number: orderNum,
            order_date: so.order_date || so.created_at,
            created_at: so.created_at,
            customer_name: customerName,
            product_description: so.description || so.product_description || `Sales Order ${orderNum}`,
            bom_id: matchedSc?.bom_id || matchedBom?.id || "",
            bom_number: bomNum,
            drawing_number: matchedBom?.drawing_number || `DWG-${orderNum}`,
            drawing_status: matchedBom?.drawing_status || "Approved",
            status: matchedSc?.status || (matchedBom ? "STORE_CHECK" : (so.status || "CONFIRMED")),
            target_date: so.delivery_date || so.target_date || so.created_at || new Date().toISOString().split("T")[0],
          };
          liveOrders.push(mappedOrder);

          // Build store check items for this sales order
          if (matchedSc && Array.isArray(matchedSc.items) && matchedSc.items.length > 0) {
            liveCheckItems[so.id] = matchedSc.items.map((it: any, idx: number) => ({
              id: it.id,
              store_check_id: it.store_check_id || matchedSc.id,
              order_id: so.id,
              order_number: it.order_number || it.sales_order_number || matchedSc.order_number || matchedSc.sales_order_number || orderNum,
              order_date: mappedOrder.order_date,
              customer_name: it.customer_name || matchedSc.customer_name || customerName,
              bom_id: matchedSc.bom_id || mappedOrder.bom_id,
              bom_number: matchedSc.bom_number || mappedOrder.bom_number,
              bom_item_id: it.bom_item_id,
              item_number: it.item_number || idx + 1,
              material_id: it.material_id,
              material_code: it.part_number || it.component_description || `MAT-${idx + 1}`,
              material_name: it.component_description || it.part_number || "Component",
              component_description: it.component_description || it.part_number || "Component",
              part_number: it.part_number || "—",
              size: it.size || "—",
              grade: it.grade || "Standard",
              unit: it.unit || "NOS",
              required_quantity: Number(it.required_quantity || 0),
              available_stock: Number(it.available_quantity ?? it.available_stock ?? 0),
              reserved_stock: 0,
              free_stock: Number(it.available_quantity ?? it.free_stock ?? 0),
              shortage_quantity: Number(it.shortage_quantity || 0),
              availability_status: it.availability_status || (Number(it.shortage_quantity || 0) === 0 ? "AVAILABLE" : Number(it.available_quantity || 0) > 0 ? "PARTIALLY_AVAILABLE" : "NOT_AVAILABLE"),
              reservation_id: it.reservation_id,
              purchase_requirement_item_id: it.purchase_requirement_id,
              remarks: it.remarks || "",
            }));
          } else if (matchedBom && Array.isArray(matchedBom.items) && matchedBom.items.length > 0) {
            liveCheckItems[so.id] = matchedBom.items.map((it: any, idx: number) => {
              const req = Number(it.required_quantity || it.quantity || 1);
              const stockItem = liveStockList.find(
                (s) => s.material_id === it.material_id || s.material_code === it.material_code
              );
              const avail = stockItem ? stockItem.available : Number(it.available_stock || 0);
              const shortage = Math.max(0, req - avail);
              const status = shortage === 0 ? "AVAILABLE" : avail > 0 ? "PARTIALLY_AVAILABLE" : "NOT_AVAILABLE";
              return {
                id: it.id || `bi-${so.id}-${idx}`,
                store_check_id: `sc-${so.id}`,
                order_id: so.id,
                order_number: orderNum,
                order_date: mappedOrder.order_date,
                customer_name: customerName,
                bom_id: mappedOrder.bom_id,
                bom_number: mappedOrder.bom_number,
                bom_item_id: it.id,
                item_number: it.item_number || idx + 1,
                material_id: it.material_id || `mat-${idx}`,
                material_code: it.material_code || it.part_number || `MAT-${idx + 1}`,
                material_name: it.component_description || it.material_name || "Component",
                component_description: it.component_description || it.material_name || "Component",
                part_number: it.part_number || it.material_code || "—",
                size: it.size || "—",
                grade: it.grade || "Standard",
                unit: it.unit || "NOS",
                required_quantity: req,
                available_stock: avail,
                reserved_stock: 0,
                free_stock: avail,
                shortage_quantity: shortage,
                availability_status: status,
                remarks: it.remarks || "",
              };
            });
          }
        });

        // Combine live orders with any non-overlapping demo orders
        if (liveOrders.length > 0) {
          const liveOrderNums = new Set(liveOrders.map((o) => o.order_number));
          const preservedDemos = DEFAULT_DEMO_ORDERS.filter((d) => !liveOrderNums.has(d.order_number));
          const allOrders = [...liveOrders, ...preservedDemos];

          setOrders(allOrders);
          setStoreCheckMap((prev) => ({
            ...DEFAULT_STORE_CHECK_ITEMS,
            ...prev,
            ...liveCheckItems,
          }));

          // Auto-select first order with store check or BOM items
          const firstWithItems = allOrders.find((o) => liveCheckItems[o.id]?.length > 0);
          if (firstWithItems) {
            setSelectedOrderId(firstWithItems.id);
          } else if (allOrders.length > 0) {
            setSelectedOrderId(allOrders[0].id);
          }
        }
      } catch (err) {
        console.warn("Live backend load error:", err);
      }
    };

    loadLiveData();
  }, []);

  // Save changes to localStorage
  const saveState = (
    updatedOrders: DemoOrder[],
    updatedChecks: Record<string, StoreCheckItem[]>,
    updatedStock?: StockSummary[]
  ) => {
    try {
      localStorage.setItem("crm_store_orders_cache", JSON.stringify(updatedOrders));
      localStorage.setItem("crm_store_checks_cache", JSON.stringify(updatedChecks));
      if (updatedStock) {
        localStorage.setItem("crm_stock_cache", JSON.stringify(updatedStock));
      }
    } catch (e) {
      console.warn("localStorage save failed", e);
    }
  };

  // Approved BOM / Store Check Orders (Includes all orders with BOMs, store checks, or active orders)
  const approvedOrders = useMemo(() => {
    const list = orders.filter((o) => {
      const hasItems = Boolean(storeCheckMap[o.id] && storeCheckMap[o.id].length > 0);
      return (
        hasItems ||
        Boolean(o.bom_id) ||
        o.status === "STORE_CHECK" ||
        o.status === "CONFIRMED" ||
        o.status === "DESIGN_APPROVED" ||
        o.status === "MATERIAL_READY" ||
        o.status === "PURCHASE_PENDING" ||
        o.status === "Approved" ||
        o.drawing_status === "Approved"
      );
    });
    return list.length > 0 ? list : orders;
  }, [orders, storeCheckMap]);

  // Unified list of active reservations (combining backend live reservations & storeCheckMap)
  const allReservationsList = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{
      id: string;
      sales_order_id: string;
      order_number: string;
      customer_name: string;
      created_at?: string;
      reservation_date?: string;
      material_code: string;
      material_name: string;
      reserved_quantity: number;
      unit?: string;
      remarks?: string;
    }> = [];

    // Backend live reservations
    liveReservations.forEach((r) => {
      if (!r.id || seen.has(r.id)) return;
      seen.add(r.id);
      list.push({
        id: r.id,
        sales_order_id: r.sales_order_id,
        order_number: r.order_number || r.sales_order_number || "—",
        customer_name: r.customer_name || "—",
        created_at: r.created_at,
        reservation_date: (r as any).reservation_date,
        material_code: r.material_code || "—",
        material_name: r.material_name || "—",
        reserved_quantity: r.reserved_quantity,
        unit: (r as any).unit || "units",
        remarks: r.remarks || "Stock allocated against SO",
      });
    });

    // Local store check reservations
    Object.entries(storeCheckMap).forEach(([orderId, items]) => {
      const ord = orders.find((o) => o.id === orderId);
      items
        .filter((i) => i.reservation_id && !seen.has(i.reservation_id))
        .forEach((item) => {
          seen.add(item.reservation_id!);
          list.push({
            id: item.reservation_id!,
            sales_order_id: orderId,
            order_number: item.order_number || ord?.order_number || orderId,
            customer_name: item.customer_name || ord?.customer_name || "—",
            created_at: (item as any).order_date || ord?.created_at,
            material_code: item.material_code || "—",
            material_name: item.material_name || "—",
            reserved_quantity: item.reserved_stock || item.required_quantity,
            unit: item.unit || "units",
            remarks: item.remarks || "Stock locked against SO",
          });
        });
    });

    return list;
  }, [liveReservations, storeCheckMap, orders]);

  const selectedOrder = useMemo(() => {
    if (selectedOrderFilter !== "ALL") {
      const found = orders.find((o) => o.id === selectedOrderFilter);
      if (found) return found;
    }
    return orders.find((o) => o.id === selectedOrderId) || orders[0];
  }, [orders, selectedOrderId, selectedOrderFilter]);

  const currentItems = useMemo(() => {
    return storeCheckMap[selectedOrder?.id] || [];
  }, [storeCheckMap, selectedOrder]);

  // All items across all approved BOMs
  const allApprovedStoreItems = useMemo(() => {
    const list: StoreCheckItem[] = [];
    approvedOrders.forEach((order) => {
      const items = storeCheckMap[order.id] || [];
      items.forEach((item, idx) => {
        list.push({
          ...item,
          order_id: order.id,
          order_number: order.order_number,
          customer_name: order.customer_name,
          bom_id: order.bom_id,
          bom_number: order.bom_number,
          item_number: item.item_number || idx + 1,
        });
      });
    });
    list.sort((a, b) => {
      if (a.order_number !== b.order_number) {
        return (a.order_number || "").localeCompare(b.order_number || "");
      }
      return Number(a.item_number || 0) - Number(b.item_number || 0);
    });
    return list;
  }, [approvedOrders, storeCheckMap]);

  // Filtered store items for unified table
  const filteredStoreItems = useMemo(() => {
    return allApprovedStoreItems.filter((item) => {
      if (selectedOrderFilter !== "ALL" && item.order_id !== selectedOrderFilter) {
        return false;
      }
      if (availabilityFilter !== "ALL") {
        if (availabilityFilter === "SHORTAGE") {
          if (item.availability_status === "AVAILABLE") return false;
        } else if (item.availability_status !== availabilityFilter) {
          return false;
        }
      }
      if (storeTableSearch.trim()) {
        const q = storeTableSearch.toLowerCase();
        const matchOrder = item.order_number?.toLowerCase().includes(q);
        const matchBom = item.bom_number?.toLowerCase().includes(q);
        const matchCustomer = item.customer_name?.toLowerCase().includes(q);
        const matchDesc = (item.component_description || item.material_name || "").toLowerCase().includes(q);
        const matchCode = (item.material_code || item.part_number || "").toLowerCase().includes(q);
        const matchGrade = item.grade?.toLowerCase().includes(q);
        const matchSize = item.size?.toLowerCase().includes(q);
        if (!matchOrder && !matchBom && !matchCustomer && !matchDesc && !matchCode && !matchGrade && !matchSize) {
          return false;
        }
      }
      return true;
    });
  }, [allApprovedStoreItems, selectedOrderFilter, availabilityFilter, storeTableSearch]);

  // KPI Statistics across approved orders
  const storeKpiStats = useMemo(() => {
    const totalItems = allApprovedStoreItems.length;
    const availableItems = allApprovedStoreItems.filter((i) => i.availability_status === "AVAILABLE").length;
    const partialItems = allApprovedStoreItems.filter((i) => i.availability_status === "PARTIALLY_AVAILABLE").length;
    const notAvailableItems = allApprovedStoreItems.filter((i) => i.availability_status === "NOT_AVAILABLE").length;
    const totalShortages = allApprovedStoreItems.reduce((acc, i) => acc + (i.shortage_quantity || 0), 0);
    return {
      totalOrders: approvedOrders.length,
      totalItems,
      availableItems,
      partialItems,
      notAvailableItems,
      totalShortages: Number(totalShortages.toFixed(2)),
    };
  }, [allApprovedStoreItems, approvedOrders]);

  // Statistics for selected order
  const stats = useMemo(() => {
    const total = currentItems.length;
    const available = currentItems.filter((i) => i.availability_status === "AVAILABLE").length;
    const partial = currentItems.filter((i) => i.availability_status === "PARTIALLY_AVAILABLE").length;
    const notAvailable = currentItems.filter((i) => i.availability_status === "NOT_AVAILABLE").length;
    const totalShortageQty = currentItems.reduce((acc, i) => acc + (i.shortage_quantity || 0), 0);
    const isAllAvailable = total > 0 && available === total;
    const isAllReserved = total > 0 && currentItems.every((i) => i.reservation_id);

    return {
      total,
      available,
      partial,
      notAvailable,
      totalShortageQty,
      isAllAvailable,
      isAllReserved,
    };
  }, [currentItems]);

  // Live Inline Stock Adjustment
  const handleUpdateItemStock = (targetItem: StoreCheckItem, newStock: number) => {
    const orderId = targetItem.order_id || selectedOrderId;
    const req = targetItem.required_quantity;
    const shortage = Math.max(0, req - newStock);
    let status: "AVAILABLE" | "PARTIALLY_AVAILABLE" | "NOT_AVAILABLE" = "AVAILABLE";
    if (shortage > 0) {
      status = newStock === 0 ? "NOT_AVAILABLE" : "PARTIALLY_AVAILABLE";
    }

    const currentList = storeCheckMap[orderId] || [];
    const updated = currentList.map((it) => {
      if (it.id === targetItem.id) {
        return {
          ...it,
          available_stock: newStock,
          free_stock: newStock,
          shortage_quantity: shortage,
          availability_status: status,
        };
      }
      return it;
    });

    const nextMap = { ...storeCheckMap, [orderId]: updated };
    setStoreCheckMap(nextMap);
    saveState(orders, nextMap);
  };

  // Single Item Stock Reservation
  const handleItemReserveSingle = (targetItem: StoreCheckItem) => {
    const orderId = targetItem.order_id || selectedOrderId;
    const order = orders.find((o) => o.id === orderId);
    const orderNum = targetItem.order_number || order?.order_number || "SO-ORDER";
    const reserveQty = targetItem.availability_status === "AVAILABLE" ? targetItem.required_quantity : targetItem.free_stock;
    if (reserveQty <= 0) return;

    const reservationId = `RES-${orderNum}-${targetItem.material_code || targetItem.id}`;
    let newStock = [...stock];
    newStock = newStock.map((s) => {
      if (s.material_id === targetItem.material_id || s.material_code === targetItem.material_code) {
        const newReserved = s.reserved + reserveQty;
        return {
          ...s,
          reserved: newReserved,
          available: Math.max(0, s.on_hand - newReserved),
        };
      }
      return s;
    });
    setStock(newStock);

    const currentList = storeCheckMap[orderId] || [];
    const updated = currentList.map((it) => {
      if (it.id === targetItem.id) {
        return {
          ...it,
          reservation_id: reservationId,
          reserved_stock: reserveQty,
          remarks: `Reserved ${reserveQty} units against ${orderNum}`,
        };
      }
      return it;
    });

    const nextMap = { ...storeCheckMap, [orderId]: updated };
    setStoreCheckMap(nextMap);
    saveState(orders, nextMap, newStock);

    addAuditLog({
      user_id: "usr-store-head",
      entity_type: "material_reservations",
      entity_id: reservationId,
      action: "RESERVE",
      details: `Locked & reserved ${reserveQty} units of ${targetItem.material_name} against ${orderNum}.`,
    });

    showToast("success", `Reserved ${reserveQty} units of ${targetItem.material_name} against ${orderNum}!`);
  };

  // Single Item Purchase Requirement Creation
  const handleItemCreatePRSingle = (targetItem: StoreCheckItem) => {
    const orderId = targetItem.order_id || selectedOrderId;
    const order = orders.find((o) => o.id === orderId);
    const orderNum = targetItem.order_number || order?.order_number || "SO-ORDER";
    const prNumber = `PR-STORE-${orderNum.replace("SO-", "")}`;
    const prItemId = `${prNumber}-ITEM-${targetItem.item_number || targetItem.id}`;

    const currentList = storeCheckMap[orderId] || [];
    const updated = currentList.map((it) => {
      if (it.id === targetItem.id) {
        return {
          ...it,
          purchase_requirement_item_id: prItemId,
          remarks: `PR created for shortage quantity: ${targetItem.shortage_quantity}`,
        };
      }
      return it;
    });

    const nextMap = { ...storeCheckMap, [orderId]: updated };
    setStoreCheckMap(nextMap);
    saveState(orders, nextMap);

    addAuditLog({
      user_id: "usr-store-head",
      entity_type: "purchase_requirements",
      entity_id: prNumber,
      action: "CREATE",
      details: `Created Purchase Requirement ${prNumber} for shortage of ${targetItem.shortage_quantity} units of ${targetItem.material_name}.`,
    });

    showToast("success", `Purchase Requirement ${prNumber} generated for ${targetItem.material_name}!`);
  };

  // Filtered audit logs
  const filteredAuditLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      const matchAction = auditActionFilter === "ALL" || log.action.toUpperCase() === auditActionFilter.toUpperCase();
      const matchEntity = auditEntityFilter === "ALL" || log.entity_type.toLowerCase() === auditEntityFilter.toLowerCase();
      const matchQuery =
        !auditSearch ||
        log.details?.toLowerCase().includes(auditSearch.toLowerCase()) ||
        log.entity_id?.toLowerCase().includes(auditSearch.toLowerCase()) ||
        log.user_id?.toLowerCase().includes(auditSearch.toLowerCase()) ||
        log.field_name?.toLowerCase().includes(auditSearch.toLowerCase());
      return matchAction && matchEntity && matchQuery;
    });
  }, [auditLogs, auditActionFilter, auditEntityFilter, auditSearch]);

  // 1. CREATE: Handle Real-time Store Availability Check
  const handleRunStoreCheck = async () => {
    setLoadingAction("check");
    try {
      let recheckedCount = 0;
      const updatedMap = { ...storeCheckMap };

      approvedOrders.forEach((ord) => {
        if (selectedOrderFilter !== "ALL" && ord.id !== selectedOrderFilter) return;
        const items = updatedMap[ord.id] || [];
        const updatedItems = items.map((item) => {
          recheckedCount++;
          const mat = stock.find((s) => s.material_id === item.material_id || s.material_code === item.material_code);
          const freeStock = mat ? mat.available : item.free_stock;
          const req = item.required_quantity;
          const shortage = Math.max(0, req - freeStock);
          let status: "AVAILABLE" | "PARTIALLY_AVAILABLE" | "NOT_AVAILABLE" = "AVAILABLE";

          if (shortage > 0) {
            status = freeStock === 0 ? "NOT_AVAILABLE" : "PARTIALLY_AVAILABLE";
          }

          return {
            ...item,
            available_stock: freeStock,
            free_stock: freeStock,
            shortage_quantity: shortage,
            availability_status: status,
          };
        });
        updatedMap[ord.id] = updatedItems;
      });

      setStoreCheckMap(updatedMap);
      saveState(orders, updatedMap);

      addAuditLog({
        user_id: "usr-store-head",
        entity_type: "store_checks",
        entity_id: selectedOrderFilter === "ALL" ? "ALL_APPROVED_BOMS" : selectedOrderFilter,
        action: "CREATE",
        details: `Real-time Stock Availability evaluated across ${recheckedCount} components against warehouse stock ledger.`,
      });

      showToast("info", `Real-time Stock Check evaluated ${recheckedCount} components against current stock ledger!`);
    } finally {
      setLoadingAction(null);
    }
  };

  // 2. CREATE / RESERVE: Handle Stock Reservation against Sales Order
  const handleReserveAvailable = async () => {
    setLoadingAction("reserve");
    try {
      let reservedCount = 0;
      let newStock = [...stock];
      const updatedMap = { ...storeCheckMap };

      approvedOrders.forEach((ord) => {
        if (selectedOrderFilter !== "ALL" && ord.id !== selectedOrderFilter) return;
        const items = updatedMap[ord.id] || [];
        const updatedItems = items.map((item) => {
          if (
            (item.availability_status === "AVAILABLE" || item.availability_status === "PARTIALLY_AVAILABLE") &&
            item.free_stock > 0 &&
            !item.reservation_id
          ) {
            const reserveQty = item.availability_status === "AVAILABLE" ? item.required_quantity : item.free_stock;
            if (reserveQty > 0) {
              reservedCount++;
              const reservationId = `RES-${ord.order_number}-${item.material_code || item.id}`;

              newStock = newStock.map((s) => {
                if (s.material_id === item.material_id || s.material_code === item.material_code) {
                  const newReserved = s.reserved + reserveQty;
                  return {
                    ...s,
                    reserved: newReserved,
                    available: Math.max(0, s.on_hand - newReserved),
                  };
                }
                return s;
              });

              return {
                ...item,
                reservation_id: reservationId,
                reserved_stock: reserveQty,
                remarks: `Reserved ${reserveQty} units against ${ord.order_number}`,
              };
            }
          }
          return item;
        });
        updatedMap[ord.id] = updatedItems;
      });

      setStock(newStock);
      setStoreCheckMap(updatedMap);
      saveState(orders, updatedMap, newStock);

      addAuditLog({
        user_id: "usr-store-head",
        entity_type: "material_reservations",
        entity_id: "BULK_RESERVE",
        action: "RESERVE",
        details: `Locked & reserved ${reservedCount} available materials across approved orders.`,
      });

      showToast("success", `Successfully locked & reserved ${reservedCount} items against approved sales orders!`);
    } finally {
      setLoadingAction(null);
    }
  };

  // 3. CREATE: Handle Automatic Purchase Requirement Creation for Shortages
  const handleCreatePR = async () => {
    setLoadingAction("pr");
    try {
      let createdPrCount = 0;
      const updatedMap = { ...storeCheckMap };
      let updatedOrders = [...orders];

      approvedOrders.forEach((ord) => {
        if (selectedOrderFilter !== "ALL" && ord.id !== selectedOrderFilter) return;
        const items = updatedMap[ord.id] || [];
        const prNumber = `PR-STORE-${ord.order_number.replace("SO-", "")}`;
        const updatedItems = items.map((item) => {
          if (
            (item.availability_status === "NOT_AVAILABLE" || item.availability_status === "PARTIALLY_AVAILABLE") &&
            item.shortage_quantity > 0 &&
            !item.purchase_requirement_item_id
          ) {
            createdPrCount++;
            return {
              ...item,
              purchase_requirement_item_id: `${prNumber}-ITEM-${item.item_number || item.id}`,
              remarks: `PR created for shortage quantity: ${item.shortage_quantity}`,
            };
          }
          return item;
        });
        updatedMap[ord.id] = updatedItems;
        updatedOrders = updatedOrders.map((o) => (o.id === ord.id ? { ...o, status: "PURCHASE_PENDING" } : o));
      });

      setOrders(updatedOrders);
      setStoreCheckMap(updatedMap);
      saveState(updatedOrders, updatedMap);

      addAuditLog({
        user_id: "usr-store-head",
        entity_type: "purchase_requirements",
        entity_id: "BULK_PR",
        action: "CREATE",
        details: `Auto-generated Purchase Requirements for ${createdPrCount} shortage items. Routed to Purchase Department.`,
      });

      showToast(
        "success",
        `Purchase Requirements auto-created for ${createdPrCount} shortage items! Routed to Purchase Department.`
      );
    } finally {
      setLoadingAction(null);
    }
  };

  // 4. UPDATE / STATUS_CHANGE: Move to Production Planning
  const handleMoveToPlanning = async () => {
    setLoadingAction("planning");
    try {
      const targetOrder = selectedOrderFilter !== "ALL" ? orders.find((o) => o.id === selectedOrderFilter) : orders[0];
      if (!targetOrder) return;

      const updatedOrders = orders.map((o) => (o.id === targetOrder.id ? { ...o, status: "MATERIAL_READY" } : o));
      setOrders(updatedOrders);
      saveState(updatedOrders, storeCheckMap);

      addAuditLog({
        user_id: "usr-store-head",
        entity_type: "store_checks",
        entity_id: targetOrder.id,
        action: "STATUS_CHANGE",
        field_name: "status",
        old_value: targetOrder.status,
        new_value: "MATERIAL_READY",
        details: `100% material ready. Transferred order ${targetOrder.order_number} to Production Planning with 1-day SLA.`,
      });

      showToast(
        "success",
        `Order ${targetOrder.order_number} has 100% materials ready. Automatically sent to Production Planning with 1-day SLA!`
      );
    } finally {
      setLoadingAction(null);
    }
  };

  // 5. UPDATE: Edit Store Check Item Remarks & Status
  const handleOpenEditItem = (item: StoreCheckItem) => {
    setEditingItem(item);
    setEditRemarks(item.remarks || "");
    setEditAvailabilityStatus(item.availability_status);
    setEditItemModalOpen(true);
  };

  const handleSaveEditItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    const oldRemarks = editingItem.remarks || "";
    const oldStatus = editingItem.availability_status;
    const targetOrderId = editingItem.order_id || selectedOrder?.id;

    try {
      const targetCheckId = editingItem.store_check_id || targetOrderId;
      if (targetCheckId && editingItem.id) {
        await api.put(`/inventory/store-check/${targetCheckId}/items/${editingItem.id}`, {
          remarks: editRemarks,
          availability_status: editAvailabilityStatus,
        });
      }
    } catch (err) {
      console.warn("Backend update fallback:", err);
    }

    if (targetOrderId) {
      const currentList = storeCheckMap[targetOrderId] || [];
      const updated = currentList.map((item) => {
        if (item.id === editingItem.id) {
          return {
            ...item,
            remarks: editRemarks,
            availability_status: editAvailabilityStatus as any,
          };
        }
        return item;
      });

      const nextChecks = { ...storeCheckMap, [targetOrderId]: updated };
      setStoreCheckMap(nextChecks);
      saveState(orders, nextChecks);
    }

    addAuditLog({
      user_id: "usr-store-head",
      entity_type: "store_check_items",
      entity_id: editingItem.id,
      action: "UPDATE",
      field_name: "remarks",
      old_value: oldRemarks || "(none)",
      new_value: editRemarks,
      details: `Updated Store Check Item remarks for ${editingItem.material_name} (${editingItem.material_code}). Status: ${editAvailabilityStatus}.`,
    });

    setEditItemModalOpen(false);
    showToast("success", `Updated remarks for ${editingItem.material_name}`);
  };

  // 6. DELETE / CANCEL: Cancel Store Check
  const handleConfirmCancelCheck = async () => {
    if (!selectedOrder) return;
    try {
      await api.delete(`/inventory/store-check/${selectedOrder.id}`);
    } catch {
      // Offline fallback
    }

    const updatedOrders = orders.map((o) => (o.id === selectedOrder.id ? { ...o, status: "CANCELLED" } : o));
    setOrders(updatedOrders);
    saveState(updatedOrders, storeCheckMap);

    addAuditLog({
      user_id: "usr-store-head",
      entity_type: "store_checks",
      entity_id: selectedOrder.id,
      action: "DELETE",
      field_name: "status",
      old_value: selectedOrder.status,
      new_value: "CANCELLED",
      details: `Store Check inspection cancelled/deleted for ${selectedOrder.order_number}.`,
    });

    setCancelCheckModalOpen(false);
    showToast("error", `Store Check cancelled for ${selectedOrder.order_number}`);
  };

  // 7. DELETE / UNRESERVE: Cancel Material Reservation
  const handleOpenUnreserve = (reservationId: string, materialCode: string, materialName: string, quantity: number, orderNum: string) => {
    setUnreservingItem({
      reservationId,
      materialCode,
      materialName,
      quantity,
      orderNumber: orderNum,
    });
    setUnreserveModalOpen(true);
  };

  const handleConfirmUnreserve = async () => {
    if (!unreservingItem) return;
    try {
      await api.delete(`/inventory/reservations/${unreservingItem.reservationId}`);
    } catch {
      // Offline fallback
    }

    // Restore free balance in warehouse
    const newStock = stock.map((s) => {
      if (s.material_code === unreservingItem.materialCode) {
        const newReserved = Math.max(0, s.reserved - unreservingItem.quantity);
        return {
          ...s,
          reserved: newReserved,
          available: Math.max(0, s.on_hand - newReserved),
        };
      }
      return s;
    });
    setStock(newStock);

    // Remove reservation reference from StoreCheck items
    const updatedMap = { ...storeCheckMap };
    Object.keys(updatedMap).forEach((orderId) => {
      updatedMap[orderId] = updatedMap[orderId].map((it) => {
        if (it.reservation_id === unreservingItem.reservationId) {
          return {
            ...it,
            reservation_id: undefined,
            reserved_stock: 0,
            remarks: "Reservation cancelled; stock unlocked back to free inventory",
          };
        }
        return it;
      });
    });
    setStoreCheckMap(updatedMap);
    saveState(orders, updatedMap, newStock);

    addAuditLog({
      user_id: "usr-store-head",
      entity_type: "material_reservations",
      entity_id: unreservingItem.reservationId,
      action: "DELETE",
      field_name: "status",
      old_value: "ACTIVE",
      new_value: "CANCELLED",
      details: `Cancelled reservation ${unreservingItem.reservationId}. Restored ${unreservingItem.quantity} units to Free Available Stock for ${unreservingItem.materialName}.`,
    });

    setUnreserveModalOpen(false);
    setUnreservingItem(null);
    showToast("info", `Reservation ${unreservingItem.reservationId} cancelled. Stock unlocked!`);
  };

  // 8. CREATE: Inward Receipt Submission
  const handleInward = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = stock.map((s) => {
      if (s.material_id === selectedMaterialId) {
        const newOnHand = s.on_hand + inwardQty;
        const newAvailable = newOnHand - s.reserved;
        return {
          ...s,
          on_hand: newOnHand,
          available: newAvailable,
          is_low_stock: newAvailable < s.minimum_stock,
        };
      }
      return s;
    });
    setStock(updated);
    saveState(orders, storeCheckMap, updated);

    const mat = stock.find((s) => s.material_id === selectedMaterialId);
    addAuditLog({
      user_id: "usr-store-inward",
      entity_type: "stock_ledgers",
      entity_id: batchNo,
      action: "CREATE",
      details: `Recorded Inward GRN receipt of ${inwardQty} units of ${mat?.material_name || "Material"} (Batch: ${batchNo}).`,
    });

    setInwardModalOpen(false);
    showToast("success", `Received ${inwardQty} units into Raw Material Warehouse (Batch: ${batchNo})`);
  };

  // 9. CREATE: Issue to Production Job Card
  const handleIssue = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = stock.map((s) => {
      if (s.material_id === selectedMaterialId) {
        const newOnHand = Math.max(0, s.on_hand - issueQty);
        const newAvailable = Math.max(0, newOnHand - s.reserved);
        return {
          ...s,
          on_hand: newOnHand,
          available: newAvailable,
          is_low_stock: newAvailable < s.minimum_stock,
        };
      }
      return s;
    });
    setStock(updated);
    saveState(orders, storeCheckMap, updated);

    const mat = stock.find((s) => s.material_id === selectedMaterialId);
    const targetOrder = orders.find((o) => o.id === issueSalesOrderId);
    addAuditLog({
      user_id: "usr-store-issue",
      entity_type: "stock_ledgers",
      entity_id: issueJobCard,
      action: "CREATE",
      details: `Issued ${issueQty} units of ${mat?.material_name || "Material"} to shopfloor for Job Card ${issueJobCard}${targetOrder ? ` against Sales Order ${targetOrder.order_number}` : ""}.`,
    });

    setIssueModalOpen(false);
    showToast(
      "success",
      `Issued ${issueQty} units to shopfloor for Job Card ${issueJobCard}${targetOrder ? ` (${targetOrder.order_number})` : ""}`
    );
  };

  const filteredOrders = orders.filter(
    (o) =>
      o.order_number.toLowerCase().includes(orderSearch.toLowerCase()) ||
      o.customer_name.toLowerCase().includes(orderSearch.toLowerCase())
  );

  const filteredStock = stock.filter(
    (s) =>
      s.material_code.toLowerCase().includes(search.toLowerCase()) ||
      s.material_name.toLowerCase().includes(search.toLowerCase())
  );

  const storeColDefs = useMemo<ColDef<StoreCheckItem>[]>(() => {
    return [
      {
        headerName: "#",
        field: "item_number",
        width: 55,
        minWidth: 50,
        maxWidth: 65,
        resizable: false,
        headerClass: "ag-header-center",
        cellClass: "ag-cell-center font-mono font-bold text-amber-400 text-xs",
      },
      {
        headerName: "Sales Order & Customer",
        flex: 2,
        minWidth: 190,
        cellRenderer: (params: any) => {
          const item = params.data as StoreCheckItem;
          if (!item) return null;
          const ord = orders.find((o) => o.id === item.order_id || o.order_number === item.order_number);
          const dateVal = (item as any)?.order_date || ord?.target_date || ord?.created_at;
          return (
            <div className="flex flex-col justify-center h-full py-0.5 leading-tight w-full">
              <div className="flex items-center gap-1.5">
                <a
                  href={`/sales-orders/${item.order_id}`}
                  className="font-mono font-bold text-sky-400 hover:text-sky-300 hover:underline text-xs"
                  title="View Sales Order Details"
                >
                  {item.order_number || "SO-ORDER"}
                </a>
              </div>
              <div className="text-[11px] text-slate-300 font-medium truncate max-w-[200px]" title={item.customer_name}>
                {item.customer_name || "—"}
              </div>
              {dateVal && (
                <div className="text-[10px] text-slate-500 font-mono">
                  {formatDate(dateVal)}
                </div>
              )}
            </div>
          );
        },
      },
      {
        headerName: "Component & Specification",
        flex: 2.8,
        minWidth: 260,
        cellRenderer: (params: any) => {
          const item = params.data as StoreCheckItem;
          if (!item) return null;
          const compName = item.component_description || item.material_name || "—";
          const hasGrade = item.grade && item.grade !== "Standard" && item.grade !== "—";
          const hasSize = item.size && item.size !== "—";
          return (
            <div className="flex flex-col justify-center h-full py-0.5 leading-tight w-full pr-2">
              <span className="font-semibold text-slate-100 text-xs truncate" title={compName}>
                {compName}
              </span>
              <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-slate-400 flex-wrap">
                {item.part_number && item.part_number !== "—" && (
                  <span className="font-mono text-amber-400/90 bg-amber-500/10 px-1.5 py-0.2 rounded border border-amber-500/20">
                    {item.part_number}
                  </span>
                )}
                {hasGrade && (
                  <span className="text-slate-300 bg-slate-800/80 px-1.5 py-0.2 rounded border border-slate-700/60 font-mono">
                    {item.grade}
                  </span>
                )}
                {hasSize && (
                  <span className="text-slate-300 bg-slate-800/80 px-1.5 py-0.2 rounded border border-slate-700/60 font-mono">
                    {item.size}
                  </span>
                )}
              </div>
            </div>
          );
        },
      },
      {
        headerName: "Req. Qty",
        field: "required_quantity",
        flex: 1,
        minWidth: 100,
        headerClass: "ag-header-right",
        cellClass: "ag-cell-right",
        cellRenderer: (params: any) => {
          const item = params.data as StoreCheckItem;
          if (!item) return null;
          return (
            <div className="flex items-center justify-end w-full h-full font-mono font-bold text-slate-100 text-xs">
              <span>{item.required_quantity}</span>
              <span className="ml-1 text-[10px] font-normal text-slate-400">{item.unit || "NOS"}</span>
            </div>
          );
        },
      },
      {
        headerName: "Available Stock",
        field: "free_stock",
        flex: 1.25,
        minWidth: 125,
        headerClass: "ag-header-right",
        cellClass: "ag-cell-right",
        cellRenderer: (params: any) => {
          const item = params.data as StoreCheckItem;
          if (!item) return null;
          const isCustom = customStockInputs[item.id];

          if (isCustom) {
            return (
              <div className="flex items-center justify-end gap-1 w-full h-full">
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  defaultValue={item.free_stock}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      const val = parseFloat((e.target as HTMLInputElement).value);
                      handleUpdateItemStock(item, isNaN(val) ? 0 : val);
                      setCustomStockInputs((prev) => ({ ...prev, [item.id]: false }));
                    } else if (e.key === "Escape") {
                      setCustomStockInputs((prev) => ({ ...prev, [item.id]: false }));
                    }
                  }}
                  id={`stock-input-${item.id}`}
                  className="w-16 px-1.5 py-0.5 text-right font-mono font-bold bg-slate-950 border border-amber-500 rounded text-amber-300 text-xs focus:outline-none"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById(`stock-input-${item.id}`) as HTMLInputElement;
                    const val = el ? parseFloat(el.value) : item.free_stock;
                    handleUpdateItemStock(item, isNaN(val) ? 0 : val);
                    setCustomStockInputs((prev) => ({ ...prev, [item.id]: false }));
                  }}
                  className="p-1 rounded bg-emerald-600 text-white hover:bg-emerald-500"
                  title="Save"
                >
                  <Check className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setCustomStockInputs((prev) => ({ ...prev, [item.id]: false }))}
                  className="p-1 rounded bg-slate-800 text-slate-400 hover:text-white"
                  title="Cancel"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          }

          return (
            <div className="flex items-center justify-end gap-1.5 w-full h-full group">
              <span className={`font-mono font-bold text-xs ${item.free_stock === 0 ? "text-slate-500" : "text-emerald-400"}`}>
                {item.free_stock}
              </span>
              <span className="text-[10px] text-slate-400 font-mono">{item.unit || "NOS"}</span>
              <button
                type="button"
                onClick={() => setCustomStockInputs((prev) => ({ ...prev, [item.id]: true }))}
                className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-amber-400 transition-opacity"
                title="Click to adjust stock value"
              >
                <Edit3 className="w-3 h-3" />
              </button>
            </div>
          );
        },
      },
      {
        headerName: "Shortage",
        field: "shortage_quantity",
        flex: 1,
        minWidth: 100,
        headerClass: "ag-header-right",
        cellClass: "ag-cell-right",
        cellRenderer: (params: any) => {
          const item = params.data as StoreCheckItem;
          if (!item) return null;
          return (
            <div className="flex items-center justify-end w-full h-full font-mono text-xs">
              {item.shortage_quantity > 0 ? (
                <span className="text-rose-400 bg-rose-500/15 px-2 py-0.5 rounded border border-rose-500/30 font-bold whitespace-nowrap">
                  {item.shortage_quantity} {item.unit || "NOS"}
                </span>
              ) : (
                <span className="text-emerald-400 font-medium whitespace-nowrap">0.0</span>
              )}
            </div>
          );
        },
      },
      {
        headerName: "Status",
        field: "availability_status",
        flex: 1.15,
        minWidth: 115,
        headerClass: "ag-header-center",
        cellClass: "ag-cell-center",
        cellRenderer: (params: any) => {
          const item = params.data as StoreCheckItem;
          if (!item) return null;
          if (item.reservation_id) {
            return (
              <div className="flex items-center justify-center w-full h-full">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  <Lock className="w-2.5 h-2.5" />
                  Reserved
                </span>
              </div>
            );
          }
          if (item.availability_status === "AVAILABLE") {
            return (
              <div className="flex items-center justify-center w-full h-full">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  <CheckCircle className="w-2.5 h-2.5" />
                  Available
                </span>
              </div>
            );
          }
          if (item.availability_status === "PARTIALLY_AVAILABLE") {
            return (
              <div className="flex items-center justify-center w-full h-full">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  <AlertTriangle className="w-2.5 h-2.5" />
                  Partial
                </span>
              </div>
            );
          }
          return (
            <div className="flex items-center justify-center w-full h-full">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">
                <XCircle className="w-2.5 h-2.5" />
                Shortage
              </span>
            </div>
          );
        },
      },
      {
        headerName: "Action",
        width: 70,
        minWidth: 65,
        maxWidth: 75,
        resizable: false,
        headerClass: "ag-header-center",
        cellClass: "ag-cell-center",
        cellRenderer: (params: any) => {
          const item = params.data as StoreCheckItem;
          if (!item) return null;
          return (
            <div className="flex items-center justify-center w-full h-full">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  setMenuAnchor({
                    top: rect.bottom + 4,
                    left: Math.max(10, rect.right - 224),
                    item,
                  });
                }}
                className="p-1.5 rounded-lg border border-slate-700/80 bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors shadow-sm"
                title="Options"
              >
                <MoreVertical className="w-4 h-4" />
              </button>
            </div>
          );
        },
      },
    ];
  }, [customStockInputs, orders, handleUpdateItemStock]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-xl border shadow-2xl backdrop-blur-md transition-all ${
            toast.type === "success"
              ? "bg-emerald-950/90 border-emerald-500/50 text-emerald-200"
              : toast.type === "error"
              ? "bg-rose-950/90 border-rose-500/50 text-rose-200"
              : "bg-indigo-950/90 border-indigo-500/50 text-indigo-200"
          }`}
        >
          {toast.type === "success" && <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />}
          {toast.type === "error" && <XCircle className="w-5 h-5 text-rose-400 shrink-0" />}
          {toast.type === "info" && <Info className="w-5 h-5 text-indigo-400 shrink-0" />}
          <span className="text-xs font-semibold">{toast.message}</span>
        </div>
      )}

      {/* Module 4 Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-amber-500/10 text-amber-400 border border-amber-500/30">
              Module 4: Store
            </span>
            <span className="text-xs text-slate-500 font-mono">Trigger: BOM Completed</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-100 flex items-center gap-2.5">
            <Boxes className="w-7 h-7 text-amber-400" />
            Store – Material Availability & Allocation
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-3xl">
            Evaluate raw material availability per BOM item. System computes shortages, reserves free stock against Sales Orders,
            auto-generates Purchase Requirements, maintains full CRUD audit logs, and moves 100% available orders to Production Planning.
          </p>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setInwardModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors shadow-lg shadow-emerald-950/50 border border-emerald-400/30"
          >
            <ArrowDownLeft className="w-3.5 h-3.5 stroke-[2.5]" />
            Receive Inward Stock (GRN)
          </button>
          <button
            onClick={() => setIssueModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600/90 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors shadow-lg shadow-indigo-950/50 border border-indigo-400/30"
          >
            <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5]" />
            Issue to Production
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-800">
        <button
          onClick={() => setActiveTab("store-check")}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === "store-check"
              ? "border-amber-400 text-amber-300 bg-amber-500/10 rounded-t-lg"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-amber-400" />
          Material Availability & Store Check
        </button>
        <button
          onClick={() => setActiveTab("stock-ledger")}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === "stock-ledger"
              ? "border-indigo-400 text-indigo-300 bg-indigo-500/10 rounded-t-lg"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Boxes className="w-4 h-4 text-indigo-400" />
          Warehouse Stock Ledger
        </button>
        <button
          onClick={() => setActiveTab("reservations")}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === "reservations"
              ? "border-emerald-400 text-emerald-300 bg-emerald-500/10 rounded-t-lg"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Lock className="w-4 h-4 text-emerald-400" />
          Active Stock Reservations
        </button>
        <button
          onClick={() => setActiveTab("audit-trail")}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === "audit-trail"
              ? "border-sky-400 text-sky-300 bg-sky-500/10 rounded-t-lg"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Activity className="w-4 h-4 text-sky-400" />
          Audit Logs & Activity Trail
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-sky-500/20 text-sky-300 font-mono">
            {auditLogs.length}
          </span>
        </button>
      </div>

      {/* TAB 1: Material Availability & Store Check (Unified Table - Only Approved BOMs) */}
      {activeTab === "store-check" && (
        <div className="space-y-5">
          {/* Top KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 shadow-lg">
              <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Approved BOMs Queue</div>
              <div className="text-xl font-black text-slate-100 mt-1 flex items-baseline gap-2">
                <span>{storeKpiStats.totalOrders} Orders</span>
                <span className="text-[11px] text-emerald-400 font-medium">✓ BOM Approved</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 shadow-lg">
              <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Total Store Items</div>
              <div className="text-xl font-black text-slate-100 mt-1 flex items-baseline gap-2">
                <span>{storeKpiStats.totalItems} Items</span>
                <span className="text-[11px] text-slate-400 font-medium">BOM Components</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/70 border border-emerald-900/40 shadow-lg">
              <div className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider flex items-center gap-1.5">
                <CheckCircle className="w-3 h-3 text-emerald-400" />
                100% Ready in Store
              </div>
              <div className="text-xl font-black text-emerald-300 mt-1 flex items-baseline gap-2">
                <span>{storeKpiStats.availableItems} Items</span>
                <span className="text-[11px] text-emerald-500 font-medium">Allocatable</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/70 border border-rose-900/40 shadow-lg">
              <div className="text-[10px] uppercase font-bold text-rose-400 tracking-wider flex items-center gap-1.5">
                <AlertTriangle className="w-3 h-3 text-rose-400" />
                Warehouse Shortages
              </div>
              <div className="text-xl font-black text-rose-300 mt-1 flex items-baseline gap-2">
                <span>{storeKpiStats.partialItems + storeKpiStats.notAvailableItems} Items</span>
                <span className="text-[11px] text-rose-400 font-medium font-mono">
                  ({storeKpiStats.totalShortages} qty short)
                </span>
              </div>
            </div>
          </div>

          {/* Action Toolbar & Filters */}
          <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 shadow-lg flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
              {/* Order Filter Dropdown */}
              <div className="relative">
                <select
                  value={selectedOrderFilter}
                  onChange={(e) => setSelectedOrderFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:border-amber-500 cursor-pointer"
                  title="Filter by approved Sales Order / BOM"
                >
                  <option value="ALL">All Approved BOMs ({approvedOrders.length} Orders)</option>
                  {approvedOrders.map((ord) => (
                    <option key={ord.id} value={ord.id}>
                      {ord.order_number} • {ord.customer_name} ({ord.bom_number})
                    </option>
                  ))}
                </select>
              </div>

              {/* Status Filter Dropdown */}
              <select
                value={availabilityFilter}
                onChange={(e) => setAvailabilityFilter(e.target.value)}
                className="bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:border-amber-500 cursor-pointer"
              >
                <option value="ALL">All Store Statuses</option>
                <option value="AVAILABLE">✓ Available (100% In Stock)</option>
                <option value="PARTIALLY_AVAILABLE">⚠️ Partially Available</option>
                <option value="NOT_AVAILABLE">✕ Not Available</option>
                <option value="SHORTAGE">🔴 Any Shortages Only</option>
              </select>

              {/* Table Search Input */}
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search item, order #, BOM #, size, grade..."
                  value={storeTableSearch}
                  onChange={(e) => setStoreTableSearch(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Quick Bulk Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleRunStoreCheck}
                disabled={loadingAction === "check"}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all border border-slate-700 disabled:opacity-50"
                title="Re-evaluate available stock against warehouse ledger"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingAction === "check" ? "animate-spin" : ""}`} />
                Run Stock Check
              </button>

              <button
                onClick={handleReserveAvailable}
                disabled={loadingAction === "reserve" || storeKpiStats.availableItems === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition-all shadow-lg shadow-amber-600/20 disabled:opacity-40"
                title="Lock and reserve available free stock"
              >
                <Lock className="w-3.5 h-3.5" />
                Reserve Available Stock
              </button>

              {storeKpiStats.totalShortages > 0 && (
                <button
                  onClick={handleCreatePR}
                  disabled={loadingAction === "pr"}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold transition-all shadow-lg shadow-rose-600/30 border border-rose-400/30 disabled:opacity-50"
                  title="Auto-create PR for all shortages"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Create PR for Shortages ({storeKpiStats.totalShortages} qty)
                </button>
              )}

              <button
                onClick={handleMoveToPlanning}
                disabled={loadingAction === "planning" || storeKpiStats.totalShortages > 0}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all ${
                  storeKpiStats.totalShortages === 0 && storeKpiStats.totalItems > 0
                    ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/30 border border-emerald-400/30 cursor-pointer"
                    : "bg-slate-800/80 text-slate-500 border border-slate-800 cursor-not-allowed opacity-60"
                }`}
                title={
                  storeKpiStats.totalShortages === 0
                    ? "Order has 100% material ready — Send to Planning"
                    : "Resolve shortages before moving to Planning"
                }
              >
                <Send className="w-3.5 h-3.5" />
                Move to Production Planning
              </button>
            </div>
          </div>

          {/* Full-Width Unified Store Material Availability Table */}
          <div className="rounded-2xl bg-slate-900/70 border border-slate-800 overflow-hidden shadow-2xl">
            <div className="px-5 py-3 border-b border-slate-800 bg-slate-950/60 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-bold text-slate-200">
                  Store Material Availability Table
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  {filteredStoreItems.length} Components
                </span>
              </div>
              <div className="text-[11px] text-slate-400 flex items-center gap-1.5 font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>Active Store Queue</span>
              </div>
            </div>

            <div className="w-full h-[640px]">
              <AgGridReact<StoreCheckItem>
                ref={gridRef}
                rowData={filteredStoreItems}
                columnDefs={storeColDefs}
                theme={pitchBlackAgTheme}
                pagination={true}
                paginationPageSize={20}
                paginationPageSizeSelector={[10, 20, 50, 100]}
                animateRows={true}
                autoSizeStrategy={{
                  type: "fitGridWidth",
                  defaultMinWidth: 65,
                }}
                defaultColDef={{
                  sortable: true,
                  filter: true,
                  resizable: true,
                }}
                quickFilterText={storeTableSearch}
                overlayNoRowsTemplate="<span>No approved BOM items match your filter criteria</span>"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Warehouse Stock Ledger */}
      {activeTab === "stock-ledger" && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search material code or description..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="text-xs text-slate-400">
              Formula: <span className="font-mono text-indigo-300">Free Available = On-Hand – Reserved</span>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900/60 border border-slate-800 overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/40 text-slate-400 uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Material Code</th>
                    <th className="py-3 px-4">Specification / Description</th>
                    <th className="py-3 px-4 text-right">On Hand Balance</th>
                    <th className="py-3 px-4 text-right">Allocated / Reserved</th>
                    <th className="py-3 px-4 text-right">Free Available</th>
                    <th className="py-3 px-4">Reserved Sales Orders</th>
                    <th className="py-3 px-4 text-right">Safety Threshold</th>
                    <th className="py-3 px-4 text-center">Alert Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-200">
                  {filteredStock.map((s) => (
                    <tr key={s.material_id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-amber-400">{s.material_code}</td>
                      <td className="py-3.5 px-4 font-medium text-slate-300">{s.material_name}</td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-100">
                        {s.on_hand} {s.unit}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-amber-400/90 font-medium">
                        {s.reserved} {s.unit}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-indigo-400">
                        {s.available} {s.unit}
                      </td>
                      <td className="py-3.5 px-4">
                        {s.reserved_orders && s.reserved_orders.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {s.reserved_orders.map((so) => (
                              <span
                                key={so}
                                className="px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-500/30 font-mono text-[10px] font-bold text-sky-300"
                              >
                                {so}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-500 text-[11px] font-mono">None</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-slate-500">
                        {s.minimum_stock} {s.unit}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {s.is_low_stock ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                            <AlertTriangle className="w-3 h-3 text-rose-400" />
                            LOW STOCK
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            HEALTHY
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Active Order Reservations */}
      {activeTab === "reservations" && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-400" />
              Active Material Reservations Locked Against Sales Orders
            </h3>
            <span className="text-xs text-slate-400 font-mono">Immutable stock lock</span>
          </div>

          <div className="rounded-2xl bg-slate-900/60 border border-slate-800 overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/40 text-slate-400 uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Reservation ID</th>
                    <th className="py-3 px-4">Sales Order No</th>
                    <th className="py-3 px-4">Sales Order Date</th>
                    <th className="py-3 px-4">Material Code & Name</th>
                    <th className="py-3 px-4 text-right">Locked Quantity</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4">Remarks</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-200">
                  {allReservationsList.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-amber-400">{item.id}</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-100">
                        <a
                          href={`/sales-orders/${item.sales_order_id}`}
                          className="font-mono font-bold text-sky-400 hover:text-sky-300 hover:underline"
                        >
                          {item.order_number}
                        </a>
                        {item.customer_name && item.customer_name !== "—" && (
                          <div className="text-[10px] text-slate-400 font-normal">{item.customer_name}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-300">
                        {formatDate(item.created_at || item.reservation_date)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-200">{item.material_name}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{item.material_code}</div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-400">
                        {item.reserved_quantity} {item.unit || "units"}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                          ACTIVE (LOCKED)
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-400 text-[11px]">{item.remarks}</td>
                      <td className="py-3.5 px-4 text-center">
                        <button
                          onClick={() =>
                            handleOpenUnreserve(
                              item.id,
                              item.material_code || "",
                              item.material_name || "",
                              item.reserved_quantity,
                              item.order_number
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-[11px] font-medium transition-colors"
                        >
                          <Unlock className="w-3 h-3" />
                          Unreserve
                        </button>
                      </td>
                    </tr>
                  ))}
                  {allReservationsList.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-500 text-xs">
                        No active material reservations locked against sales orders.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Audit Logs & Activity Trail (CRUD Activity) */}
      {activeTab === "audit-trail" && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder="Filter logs by keyword..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500"
                />
              </div>

              {/* Action Filter */}
              <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px]">
                {["ALL", "CREATE", "UPDATE", "DELETE", "RESERVE", "STATUS_CHANGE"].map((act) => (
                  <button
                    key={act}
                    onClick={() => setAuditActionFilter(act)}
                    className={`px-2 py-1 rounded-lg font-bold transition-all ${
                      auditActionFilter === act
                        ? "bg-sky-500/20 text-sky-300 border border-sky-500/30 shadow-sm"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {act === "STATUS_CHANGE" ? "STATUS" : act}
                  </button>
                ))}
              </div>

              {/* Entity Filter Dropdown */}
              <select
                value={auditEntityFilter}
                onChange={(e) => setAuditEntityFilter(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-sky-500"
              >
                <option value="ALL">All Entities</option>
                <option value="store_checks">Store Checks</option>
                <option value="store_check_items">Check Line Items</option>
                <option value="material_reservations">Stock Reservations</option>
                <option value="purchase_requirements">Purchase Requirements</option>
                <option value="stock_ledgers">Stock Ledgers (GRN/Issue)</option>
              </select>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Immutable Audit Trail: {filteredAuditLogs.length} events</span>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900/60 border border-slate-800 overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/40 text-slate-400 uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4 text-center">CRUD Action</th>
                    <th className="py-3 px-4">Entity Type & ID</th>
                    <th className="py-3 px-4">User / Actor</th>
                    <th className="py-3 px-4">Event Description</th>
                    <th className="py-3 px-4">Field Value Diff</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-200">
                  {filteredAuditLogs.map((log) => {
                    const action = log.action.toUpperCase();
                    return (
                      <tr key={log.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="py-3.5 px-4 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                          {formatDateTime(log.timestamp)}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          {action === "CREATE" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                              + CREATE
                            </span>
                          )}
                          {action === "UPDATE" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-sky-500/20 text-sky-300 border border-sky-500/30">
                              ✎ UPDATE
                            </span>
                          )}
                          {action === "DELETE" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500/20 text-rose-300 border border-rose-500/30">
                              🗑 DELETE
                            </span>
                          )}
                          {action === "RESERVE" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/30">
                              🔒 RESERVE
                            </span>
                          )}
                          {action === "STATUS_CHANGE" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-purple-500/20 text-purple-300 border border-purple-500/30">
                              ⚡ STATUS
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-mono font-bold text-slate-200 text-[11px]">{log.entity_type}</div>
                          <div className="text-[10px] text-slate-500 font-mono">{log.entity_id}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-300">
                            {log.user_id}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-300 max-w-xs">{log.details || "—"}</td>
                        <td className="py-3.5 px-4 text-[11px]">
                          {log.field_name ? (
                            <div className="space-y-0.5">
                              <span className="font-mono text-[10px] text-slate-400">{log.field_name}:</span>
                              <div className="flex items-center gap-1.5 font-mono text-[10px]">
                                <span className="text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded line-through">
                                  {log.old_value || "null"}
                                </span>
                                <span className="text-slate-500">➔</span>
                                <span className="text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                                  {log.new_value || "null"}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-500 italic text-[10px]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredAuditLogs.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500 text-xs">
                        No audit events match your filter criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Edit Item Modal */}
      <Modal
        isOpen={editItemModalOpen}
        onClose={() => setEditItemModalOpen(false)}
        title="Edit Store Check Item Remarks (UPDATE)"
        description="Modify line item remarks or manually update availability override. Generates an immutable UPDATE audit log."
      >
        {editingItem && (
          <form onSubmit={handleSaveEditItem} className="space-y-4">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <div className="text-xs font-bold text-slate-200">{editingItem.material_name}</div>
              <div className="text-[11px] font-mono text-slate-400">Code: {editingItem.material_code}</div>
              <div className="text-[11px] text-slate-400">
                Required: <span className="font-bold text-slate-200">{editingItem.required_quantity}</span> | Shortage:{" "}
                <span className="font-bold text-rose-400">{editingItem.shortage_quantity}</span>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Availability Status</label>
              <select
                value={editAvailabilityStatus}
                onChange={(e) => setEditAvailabilityStatus(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value="AVAILABLE">AVAILABLE (100% In Stock)</option>
                <option value="PARTIALLY_AVAILABLE">PARTIALLY_AVAILABLE (Partial Shortage)</option>
                <option value="NOT_AVAILABLE">NOT_AVAILABLE (Zero Stock)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Inspection Remarks & Notes</label>
              <textarea
                rows={3}
                required
                value={editRemarks}
                onChange={(e) => setEditRemarks(e.target.value)}
                placeholder="Enter store check remarks (e.g., Stock in rack A-12, waiting for vendor GRN)..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditItemModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs shadow-lg shadow-sky-600/30"
              >
                Save & Record Audit Log
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Cancel Check Confirmation Modal (DELETE action) */}
      <Modal
        isOpen={cancelCheckModalOpen}
        onClose={() => setCancelCheckModalOpen(false)}
        title="Cancel Store Check Inspection (DELETE)"
        description="Are you sure you want to cancel this store check? This marks the check as CANCELLED and writes an immutable DELETE audit log."
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Warning:</span> Canceling this store check stops material allocation for{" "}
              <strong>{selectedOrder?.order_number}</strong>. This action will be permanently recorded in the system audit trail.
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setCancelCheckModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium"
            >
              Keep Store Check
            </button>
            <button
              type="button"
              onClick={handleConfirmCancelCheck}
              className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs shadow-lg shadow-rose-600/30"
            >
              Confirm Cancel (Log Delete)
            </button>
          </div>
        </div>
      </Modal>

      {/* Unreserve Confirmation Modal (DELETE reservation action) */}
      <Modal
        isOpen={unreserveModalOpen}
        onClose={() => setUnreserveModalOpen(false)}
        title="Unreserve Stock Allocation (DELETE Reservation)"
        description="Releases locked material stock back to warehouse Free Available balance and logs a DELETE audit event."
      >
        {unreservingItem && (
          <div className="space-y-4">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1 text-xs">
              <div>
                <span className="text-slate-400">Reservation ID:</span>{" "}
                <span className="font-mono font-bold text-amber-400">{unreservingItem.reservationId}</span>
              </div>
              <div>
                <span className="text-slate-400">Sales Order:</span>{" "}
                <span className="font-mono font-bold text-slate-200">{unreservingItem.orderNumber}</span>
              </div>
              <div>
                <span className="text-slate-400">Material:</span>{" "}
                <span className="font-semibold text-slate-200">{unreservingItem.materialName}</span> ({unreservingItem.materialCode})
              </div>
              <div>
                <span className="text-slate-400">Quantity to Unlock:</span>{" "}
                <span className="font-mono font-bold text-emerald-400">{unreservingItem.quantity} units</span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setUnreserveModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmUnreserve}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs shadow-lg shadow-rose-600/30"
              >
                Confirm Unlock & Unreserve
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Inward Modal */}
      <Modal
        isOpen={inwardModalOpen}
        onClose={() => setInwardModalOpen(false)}
        title="Record Goods Inward Receipt (GRN)"
        description="Creates an immutable inward transaction in the stock ledger with batch provenance and logs a CREATE audit event."
      >
        <form onSubmit={handleInward} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Select Material</label>
            <select
              value={selectedMaterialId}
              onChange={(e) => setSelectedMaterialId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              {stock.map((m) => (
                <option key={m.material_id} value={m.material_id}>
                  {m.material_code} — {m.material_name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Received Quantity</label>
              <input
                type="number"
                min={0.1}
                step="any"
                required
                value={inwardQty}
                onChange={(e) => setInwardQty(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Batch / Heat Number</label>
              <input
                type="text"
                required
                value={batchNo}
                onChange={(e) => setBatchNo(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setInwardModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-lg shadow-emerald-600/30"
            >
              Record Inward Receipt
            </button>
          </div>
        </form>
      </Modal>

      {/* Issue Modal */}
      <Modal
        isOpen={issueModalOpen}
        onClose={() => setIssueModalOpen(false)}
        title="Issue Material to Production Job"
        description="Deducts stock from free balance, logs consumption against shopfloor Job Card, and writes a CREATE audit log."
      >
        <form onSubmit={handleIssue} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Select Material</label>
            <select
              value={selectedMaterialId}
              onChange={(e) => setSelectedMaterialId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              {stock.map((m) => (
                <option key={m.material_id} value={m.material_id}>
                  {m.material_code} — {m.material_name} (Avail: {m.available} {m.unit})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Target Sales Order (Optional)</label>
            <select
              value={issueSalesOrderId}
              onChange={(e) => setIssueSalesOrderId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="">-- No Specific Sales Order (General Shopfloor) --</option>
              {orders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.order_number} — {o.customer_name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Issue Quantity</label>
              <input
                type="number"
                min={0.1}
                step="any"
                required
                value={issueQty}
                onChange={(e) => setIssueQty(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Target Job Card</label>
              <input
                type="text"
                required
                value={issueJobCard}
                onChange={(e) => setIssueJobCard(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setIssueModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-lg shadow-indigo-600/30"
            >
              Issue to Shopfloor
            </button>
          </div>
        </form>
      </Modal>

      {/* 3-Dot Floating Action Menu */}
      {menuAnchor && (
        <div
          style={{ top: `${menuAnchor.top}px`, left: `${menuAnchor.left}px` }}
          onClick={(e) => e.stopPropagation()}
          className="fixed z-50 w-64 rounded-2xl bg-slate-900/95 border border-slate-700/80 shadow-2xl p-1.5 space-y-1 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800/80 flex items-center justify-between">
            <span className="text-slate-300">Item Options</span>
            <span className="font-mono text-sky-400 font-bold">{menuAnchor.item.order_number}</span>
          </div>

          <div className="px-3 py-1.5 text-xs text-slate-300 font-medium truncate" title={menuAnchor.item.component_description || menuAnchor.item.material_name}>
            {menuAnchor.item.component_description || menuAnchor.item.material_name}
          </div>

          <div className="py-1 space-y-0.5">
            {!menuAnchor.item.reservation_id && menuAnchor.item.free_stock > 0 && (
              <button
                type="button"
                onClick={() => {
                  handleItemReserveSingle(menuAnchor.item);
                  setMenuAnchor(null);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/15 rounded-xl transition-colors text-left"
              >
                <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Reserve Available ({menuAnchor.item.free_stock} {menuAnchor.item.unit})</span>
              </button>
            )}

            {!menuAnchor.item.purchase_requirement_item_id && menuAnchor.item.shortage_quantity > 0 && (
              <button
                type="button"
                onClick={() => {
                  handleItemCreatePRSingle(menuAnchor.item);
                  setMenuAnchor(null);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/15 rounded-xl transition-colors text-left"
              >
                <FileText className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span>Create PR ({menuAnchor.item.shortage_quantity} {menuAnchor.item.unit} short)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                handleOpenEditItem(menuAnchor.item);
                setMenuAnchor(null);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 rounded-xl transition-colors text-left"
            >
              <Edit3 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>Edit Remarks & Status</span>
            </button>

            {menuAnchor.item.reservation_id && (
              <button
                type="button"
                onClick={() => {
                  handleOpenUnreserve(
                    menuAnchor.item.reservation_id!,
                    menuAnchor.item.material_code || "",
                    menuAnchor.item.material_name || "",
                    menuAnchor.item.reserved_stock || menuAnchor.item.required_quantity,
                    menuAnchor.item.order_number || selectedOrder?.order_number || ""
                  );
                  setMenuAnchor(null);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/15 rounded-xl transition-colors text-left"
              >
                <Unlock className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span>Unreserve Stock Lock</span>
              </button>
            )}

            <a
              href={`/sales-orders/${menuAnchor.item.order_id}`}
              onClick={() => setMenuAnchor(null)}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 rounded-xl transition-colors text-left border-t border-slate-800/80"
            >
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>View Sales Order Details</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
