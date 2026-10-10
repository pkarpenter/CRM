"use client";

import React, { useState, useEffect, useMemo } from "react";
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
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { api } from "@/lib/api";
import { MOCK_STOCK } from "@/lib/mockData";
import { StockSummary, StoreCheckItem, AuditLog } from "@/types";

interface DemoOrder {
  id: string;
  order_number: string;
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
      bom_item_id: "bi-1",
      material_id: "mat-01",
      material_code: "PL-SA516-25",
      material_name: "Steel Plate SA516 Gr 70 (25mm Thk)",
      required_quantity: 8.5,
      available_stock: 14.2,
      reserved_stock: 0,
      free_stock: 14.2,
      shortage_quantity: 0.0,
      availability_status: "AVAILABLE",
      remarks: "100% Stock on hand in Bay 2",
    },
    {
      id: "sci-101-2",
      store_check_id: "sc-101",
      bom_item_id: "bi-2",
      material_id: "mat-02",
      material_code: "FL-ANSI-150-12",
      material_name: "ANSI 150# 12-inch WNRF Flange A105",
      required_quantity: 4.0,
      available_stock: 1.0,
      reserved_stock: 0,
      free_stock: 1.0,
      shortage_quantity: 3.0,
      availability_status: "PARTIALLY_AVAILABLE",
      remarks: "1 unit on hand, Shortage of 3 units requires PR",
    },
    {
      id: "sci-101-3",
      store_check_id: "sc-101",
      bom_item_id: "bi-3",
      material_id: "mat-03",
      material_code: "WLD-E7018-40",
      material_name: "E7018 Welding Electrodes 4.0mm",
      required_quantity: 120.0,
      available_stock: 450.0,
      reserved_stock: 0,
      free_stock: 450.0,
      shortage_quantity: 0.0,
      availability_status: "AVAILABLE",
      remarks: "Consumable rack A-04",
    },
    {
      id: "sci-101-4",
      store_check_id: "sc-101",
      bom_item_id: "bi-4",
      material_id: "mat-04",
      material_code: "GSK-SPWD-12",
      material_name: 'Spiral Wound Gasket 12" Class 150 SS316/Graphite',
      required_quantity: 4.0,
      available_stock: 0.0,
      reserved_stock: 0,
      free_stock: 0.0,
      shortage_quantity: 4.0,
      availability_status: "NOT_AVAILABLE",
      remarks: "Zero stock in store. Immediate PR needed.",
    },
  ],
  "so-102": [
    {
      id: "sci-102-1",
      store_check_id: "sc-102",
      bom_item_id: "bi-102-1",
      material_id: "mat-05",
      material_code: "PL-SS304L-16",
      material_name: "Stainless Steel Plate SS304L (16mm Thk)",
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
      bom_item_id: "bi-102-2",
      material_id: "mat-06",
      material_code: "NOZ-SS304L-4",
      material_name: 'Forged Nozzle Neck SS304L 4" Sch 40',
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
      bom_item_id: "bi-103-1",
      material_id: "mat-01",
      material_code: "PL-SA516-25",
      material_name: "Steel Plate SA516 Gr 70 (25mm Thk)",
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
      bom_item_id: "bi-103-2",
      material_id: "mat-03",
      material_code: "WLD-E7018-40",
      material_name: "E7018 Welding Electrodes 4.0mm",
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
  const [storeCheckMap, setStoreCheckMap] = useState<Record<string, StoreCheckItem[]>>(DEFAULT_STORE_CHECK_ITEMS);
  const [stock, setStock] = useState<StockSummary[]>(MOCK_STOCK);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(DEFAULT_AUDIT_LOGS);
  const [search, setSearch] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [loadingAction, setLoadingAction] = useState<string | null>(null);

  // Audit trail filtering
  const [auditActionFilter, setAuditActionFilter] = useState<string>("ALL");
  const [auditEntityFilter, setAuditEntityFilter] = useState<string>("ALL");
  const [auditSearch, setAuditSearch] = useState<string>("");

  // Inward modal
  const [inwardModalOpen, setInwardModalOpen] = useState(false);
  const [selectedMaterialId, setSelectedMaterialId] = useState(MOCK_STOCK[0].material_id);
  const [inwardQty, setInwardQty] = useState(10);
  const [batchNo, setBatchNo] = useState("BATCH-2026-OCT-01");

  // Issue modal
  const [issueModalOpen, setIssueModalOpen] = useState(false);
  const [issueQty, setIssueQty] = useState(2);
  const [issueJobCard, setIssueJobCard] = useState("JOB-SO-2026-0042");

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

  // Load persistence from localStorage
  useEffect(() => {
    try {
      const cachedOrders = localStorage.getItem("crm_store_orders_cache");
      if (cachedOrders) {
        setOrders(JSON.parse(cachedOrders));
      }
      const cachedChecks = localStorage.getItem("crm_store_checks_cache");
      if (cachedChecks) {
        setStoreCheckMap(JSON.parse(cachedChecks));
      }
      const cachedStock = localStorage.getItem("crm_stock_cache");
      if (cachedStock) {
        setStock(JSON.parse(cachedStock));
      }
      const cachedLogs = localStorage.getItem("crm_store_audit_logs_cache");
      if (cachedLogs) {
        setAuditLogs(JSON.parse(cachedLogs));
      }
    } catch {
      // fallback to initial defaults
    }

    // Try fetching live audit logs from backend
    api
      .get("/audit-logs?page_size=20")
      .then((res) => {
        if (res.data?.data && Array.isArray(res.data.data) && res.data.data.length > 0) {
          setAuditLogs((prev) => {
            const existingIds = new Set(prev.map((l) => l.id));
            const fresh = res.data.data.filter((l: any) => !existingIds.has(l.id));
            return [...fresh, ...prev];
          });
        }
      })
      .catch(() => {
        // Backend optional fallback
      });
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

  const selectedOrder = useMemo(() => {
    return orders.find((o) => o.id === selectedOrderId) || orders[0];
  }, [orders, selectedOrderId]);

  const currentItems = useMemo(() => {
    return storeCheckMap[selectedOrder?.id] || [];
  }, [storeCheckMap, selectedOrder]);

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
    if (!selectedOrder) return;
    setLoadingAction("check");
    try {
      try {
        await api.post(`/inventory/store-check/${selectedOrder.bom_id}`);
      } catch {
        // Backend fallback handles mock smoothly
      }

      // Recompute shortages locally based on current stock
      const updated = currentItems.map((item) => {
        const mat = stock.find((s) => s.material_id === item.material_id);
        const freeStock = mat ? mat.available : item.free_stock;
        const req = item.required_quantity;
        const shortage = Math.max(0, req - freeStock);
        let status: "AVAILABLE" | "PARTIALLY_AVAILABLE" | "NOT_AVAILABLE" = "AVAILABLE";

        if (shortage > 0) {
          status = freeStock === 0 ? "NOT_AVAILABLE" : "PARTIALLY_AVAILABLE";
        }

        return {
          ...item,
          free_stock: freeStock,
          shortage_quantity: shortage,
          availability_status: status,
        };
      });

      const nextChecks = { ...storeCheckMap, [selectedOrder.id]: updated };
      setStoreCheckMap(nextChecks);
      saveState(orders, nextChecks);

      addAuditLog({
        user_id: "usr-store-head",
        entity_type: "store_checks",
        entity_id: selectedOrder.bom_id,
        action: "CREATE",
        details: `Real-time Stock Availability evaluated for ${selectedOrder.order_number}: ${stats.available} Available, ${stats.partial} Partial, ${stats.notAvailable} Shortages.`,
      });

      showToast(
        "info",
        `Material Availability Check completed: ${stats.available} Available, ${stats.partial} Partially Available, ${stats.notAvailable} Shortages.`
      );
    } finally {
      setLoadingAction(null);
    }
  };

  // 2. CREATE / RESERVE: Handle Stock Reservation against Sales Order
  const handleReserveAvailable = async () => {
    if (!selectedOrder) return;
    setLoadingAction("reserve");
    try {
      let reservedCount = 0;
      let newStock = [...stock];

      const updated = currentItems.map((item) => {
        if (item.availability_status === "AVAILABLE" || item.availability_status === "PARTIALLY_AVAILABLE") {
          const reserveQty = item.availability_status === "AVAILABLE" ? item.required_quantity : item.free_stock;
          if (reserveQty > 0 && !item.reservation_id) {
            reservedCount++;
            const reservationId = `RES-${selectedOrder.order_number}-${item.material_code}`;

            newStock = newStock.map((s) => {
              if (s.material_id === item.material_id) {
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
              remarks: `Reserved ${reserveQty} units against ${selectedOrder.order_number}`,
            };
          }
        }
        return item;
      });

      setStock(newStock);
      const nextChecks = { ...storeCheckMap, [selectedOrder.id]: updated };
      setStoreCheckMap(nextChecks);
      saveState(orders, nextChecks, newStock);

      addAuditLog({
        user_id: "usr-store-head",
        entity_type: "material_reservations",
        entity_id: `RES-${selectedOrder.order_number}`,
        action: "RESERVE",
        details: `Locked & reserved ${reservedCount} materials against ${selectedOrder.order_number}. Deducted from Free Stock.`,
      });

      showToast(
        "success",
        `Successfully locked and reserved ${reservedCount} available materials against ${selectedOrder.order_number}. Free available stock updated!`
      );
    } finally {
      setLoadingAction(null);
    }
  };

  // 3. CREATE: Handle Automatic Purchase Requirement Creation for Shortages
  const handleCreatePR = async () => {
    if (!selectedOrder) return;
    setLoadingAction("pr");
    try {
      const prNumber = `PR-STORE-${selectedOrder.order_number.replace("SO-", "")}`;
      let createdPrCount = 0;

      const updated = currentItems.map((item) => {
        if ((item.availability_status === "NOT_AVAILABLE" || item.availability_status === "PARTIALLY_AVAILABLE") && item.shortage_quantity > 0) {
          createdPrCount++;
          return {
            ...item,
            purchase_requirement_item_id: `${prNumber}-ITEM-${item.item_number || item.id}`,
            remarks: `PR created for shortage quantity: ${item.shortage_quantity} (${item.availability_status === "PARTIALLY_AVAILABLE" ? "Partial shortage portion only" : "Full shortage"})`,
          };
        }
        return item;
      });

      const updatedOrders = orders.map((o) => (o.id === selectedOrder.id ? { ...o, status: "PURCHASE_PENDING" } : o));

      setOrders(updatedOrders);
      const nextChecks = { ...storeCheckMap, [selectedOrder.id]: updated };
      setStoreCheckMap(nextChecks);
      saveState(updatedOrders, nextChecks);

      addAuditLog({
        user_id: "usr-store-head",
        entity_type: "purchase_requirements",
        entity_id: prNumber,
        action: "CREATE",
        details: `Auto-generated Purchase Requirement ${prNumber} for ${createdPrCount} shortage items against ${selectedOrder.order_number}.`,
      });

      showToast(
        "success",
        `Purchase Requirement ${prNumber} auto-created for ${createdPrCount} shortage items! Routed to Purchase Department.`
      );
    } finally {
      setLoadingAction(null);
    }
  };

  // 4. UPDATE / STATUS_CHANGE: Move to Production Planning
  const handleMoveToPlanning = async () => {
    if (!selectedOrder) return;
    setLoadingAction("planning");
    try {
      const updatedOrders = orders.map((o) => (o.id === selectedOrder.id ? { ...o, status: "MATERIAL_READY" } : o));
      setOrders(updatedOrders);
      saveState(updatedOrders, storeCheckMap);

      addAuditLog({
        user_id: "usr-store-head",
        entity_type: "store_checks",
        entity_id: selectedOrder.id,
        action: "STATUS_CHANGE",
        field_name: "status",
        old_value: selectedOrder.status,
        new_value: "MATERIAL_READY",
        details: `100% material ready. Transferred order ${selectedOrder.order_number} to Production Planning with 1-day SLA.`,
      });

      showToast(
        "success",
        `Order ${selectedOrder.order_number} has 100% materials ready. Automatically sent to Production Planning with 1-day SLA!`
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
    if (!editingItem || !selectedOrder) return;
    const oldRemarks = editingItem.remarks || "";
    const oldStatus = editingItem.availability_status;

    try {
      await api.put(`/inventory/store-check/${selectedOrder.id}/items/${editingItem.id}`, {
        remarks: editRemarks,
        availability_status: editAvailabilityStatus,
      });
    } catch {
      // Offline fallback
    }

    const updated = currentItems.map((item) => {
      if (item.id === editingItem.id) {
        return {
          ...item,
          remarks: editRemarks,
          availability_status: editAvailabilityStatus as any,
        };
      }
      return item;
    });

    const nextChecks = { ...storeCheckMap, [selectedOrder.id]: updated };
    setStoreCheckMap(nextChecks);
    saveState(orders, nextChecks);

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
    addAuditLog({
      user_id: "usr-store-issue",
      entity_type: "stock_ledgers",
      entity_id: issueJobCard,
      action: "CREATE",
      details: `Issued ${issueQty} units of ${mat?.material_name || "Material"} to shopfloor for Job Card ${issueJobCard}.`,
    });

    setIssueModalOpen(false);
    showToast("success", `Issued ${issueQty} units to shopfloor for Job Card ${issueJobCard}`);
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

      {/* TAB 1: Material Availability & Store Check */}
      {activeTab === "store-check" && (
        <div className="space-y-6">
          {/* Business Rules Callout Banner */}
          <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 text-xs text-amber-200/90 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-bold text-amber-400">
                <Info className="w-4 h-4" />
                <span>Module 4 Standard Operating Procedure (SOP)</span>
              </div>
              <ul className="list-disc list-inside space-y-0.5 text-[11px] text-amber-300/80">
                <li>
                  <strong>Item-by-Item Availability:</strong> Required Quantity – Free Available Stock = Shortage Quantity.
                </li>
                <li>
                  <strong>Lock Stock:</strong> Reserved quantity is deducted from Free Available Stock so it cannot be
                  allocated to another Sales Order.
                </li>
                <li>
                  <strong>Partial Shortages:</strong> Partially Available items auto-create Purchase Requirements for the shortage portion only.
                </li>
                <li>
                  <strong>Move to Planning:</strong> Order moves to Production Planning only when 100% items are available (or received via Purchase).
                </li>
                <li>
                  <strong>Audit Trail (CRUD):</strong> All actions (Create check, Edit remarks, Cancel/Delete check, Reserve, PR creation) are logged with user and timestamps.
                </li>
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Orders Queue (Left Sidebar) */}
            <div className="lg:col-span-1 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-amber-400" />
                  Approved BOM Queue ({filteredOrders.length})
                </h3>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Filter order or customer..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                {filteredOrders.map((ord) => {
                  const isSelected = ord.id === selectedOrderId;
                  return (
                    <button
                      key={ord.id}
                      onClick={() => setSelectedOrderId(ord.id)}
                      className={`w-full text-left p-3.5 rounded-2xl border transition-all ${
                        isSelected
                          ? "bg-slate-900 border-amber-500/50 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500/30"
                          : "bg-slate-950/60 border-slate-800/80 hover:bg-slate-900/60 hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-mono font-bold text-xs text-slate-200">{ord.order_number}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            ord.status === "MATERIAL_READY"
                              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                              : ord.status === "PURCHASE_PENDING"
                              ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                              : ord.status === "CANCELLED"
                              ? "bg-slate-700/40 text-slate-400 border border-slate-600/40"
                              : "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                          }`}
                        >
                          {ord.status.replace("_", " ")}
                        </span>
                      </div>

                      <div className="text-[11px] font-semibold text-slate-300 truncate">{ord.customer_name}</div>
                      <div className="text-[10px] text-slate-400 mt-1 truncate">{ord.bom_number}</div>

                      <div className="mt-2 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-400">
                        <span className="flex items-center gap-1 font-mono text-slate-400">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          BOM Approved
                        </span>
                        <span className="flex items-center gap-1 text-slate-400">
                          <Calendar className="w-3 h-3 text-slate-500" />
                          {ord.target_date}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Store Inspection & Actions (Right Main Panel) */}
            <div className="lg:col-span-3 space-y-5">
              {/* Selected Order Summary Card */}
              <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 shadow-xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                      <span className="font-mono font-bold text-amber-400 text-sm">{selectedOrder.order_number}</span>
                      <span>•</span>
                      <span>{selectedOrder.customer_name}</span>
                    </div>
                    <h2 className="text-sm font-bold text-slate-100">{selectedOrder.product_description}</h2>
                    <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] text-slate-400 font-mono">
                      <span>BOM: {selectedOrder.bom_number}</span>
                      <span>•</span>
                      <span>Drawing: {selectedOrder.drawing_number}</span>
                    </div>
                  </div>

                  {/* Overall Status Badge & Cancel Action */}
                  <div className="flex flex-col sm:items-end gap-2">
                    <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Store Check Status</span>
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-extrabold uppercase tracking-wider border ${
                          selectedOrder.status === "MATERIAL_READY"
                            ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                            : selectedOrder.status === "PURCHASE_PENDING"
                            ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
                            : selectedOrder.status === "CANCELLED"
                            ? "bg-slate-700/40 text-slate-400 border-slate-600/40"
                            : "bg-amber-500/20 text-amber-300 border-amber-500/40"
                        }`}
                      >
                        {selectedOrder.status === "MATERIAL_READY" && <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />}
                        {selectedOrder.status === "PURCHASE_PENDING" && <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />}
                        {selectedOrder.status === "STORE_CHECK" && <Clock className="w-3.5 h-3.5 text-amber-400" />}
                        {selectedOrder.status === "CANCELLED" && <XCircle className="w-3.5 h-3.5 text-slate-400" />}
                        {selectedOrder.status.replace("_", " ")}
                      </span>

                      {selectedOrder.status !== "CANCELLED" && (
                        <button
                          onClick={() => setCancelCheckModalOpen(true)}
                          title="Cancel/Delete Store Check Inspection"
                          className="p-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 hover:border-rose-500/50 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* KPI Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-800/80">
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                    <div className="text-[10px] uppercase font-bold text-slate-500">BOM Line Items</div>
                    <div className="text-lg font-black text-slate-100 mt-0.5">{stats.total} Items</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-emerald-900/40">
                    <div className="text-[10px] uppercase font-bold text-emerald-400 flex items-center gap-1">
                      <CheckCircle className="w-3 h-3 text-emerald-400" />
                      100% Available
                    </div>
                    <div className="text-lg font-black text-emerald-300 mt-0.5">{stats.available} Items</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-amber-900/40">
                    <div className="text-[10px] uppercase font-bold text-amber-400 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 text-amber-400" />
                      Partially Available
                    </div>
                    <div className="text-lg font-black text-amber-300 mt-0.5">{stats.partial} Items</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-rose-900/40">
                    <div className="text-[10px] uppercase font-bold text-rose-400 flex items-center gap-1">
                      <XCircle className="w-3 h-3 text-rose-400" />
                      Not Available (Shortage)
                    </div>
                    <div className="text-lg font-black text-rose-300 mt-0.5">{stats.notAvailable} Items</div>
                  </div>
                </div>
              </div>

              {/* Action Buttons Toolbar */}
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleRunStoreCheck}
                    disabled={loadingAction === "check" || selectedOrder.status === "CANCELLED"}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all border border-slate-700 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingAction === "check" ? "animate-spin" : ""}`} />
                    Run Real-Time Stock Check
                  </button>

                  <button
                    onClick={handleReserveAvailable}
                    disabled={
                      loadingAction === "reserve" ||
                      (stats.available === 0 && stats.partial === 0) ||
                      selectedOrder.status === "CANCELLED"
                    }
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition-all shadow-lg shadow-amber-600/20 disabled:opacity-40"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Reserve Available Stock
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {stats.totalShortageQty > 0 && selectedOrder.status !== "CANCELLED" && (
                    <button
                      onClick={handleCreatePR}
                      disabled={loadingAction === "pr"}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold transition-all shadow-lg shadow-rose-600/30 border border-rose-400/30"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Create PR for Shortages ({stats.totalShortageQty} qty)
                    </button>
                  )}

                  <button
                    onClick={handleMoveToPlanning}
                    disabled={loadingAction === "planning" || !stats.isAllAvailable || selectedOrder.status === "CANCELLED"}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${
                      stats.isAllAvailable && selectedOrder.status !== "CANCELLED"
                        ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/30 border border-emerald-400/30 cursor-pointer"
                        : "bg-slate-800/80 text-slate-500 border border-slate-800 cursor-not-allowed opacity-60"
                    }`}
                  >
                    <Send className="w-3.5 h-3.5" />
                    Move to Production Planning
                  </button>
                </div>
              </div>

              {/* BOM Items Material Availability Table */}
              <div className="rounded-2xl bg-slate-900/60 border border-slate-800 overflow-hidden shadow-xl">
                <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-950/40 flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-200">
                      BOM Line Items Availability Inspector
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Formula: Required Quantity – Free Available Stock = Shortage Quantity
                    </p>
                  </div>
                  <span className="text-xs font-mono text-slate-400">{currentItems.length} Components Listed</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 uppercase tracking-wider text-[11px]">
                        <th className="py-3 px-4">Item #</th>
                        <th className="py-3 px-4">Component & Material Spec</th>
                        <th className="py-3 px-4 text-right">Required Qty</th>
                        <th className="py-3 px-4 text-right">Free Available Stock</th>
                        <th className="py-3 px-4 text-right">Shortage Qty</th>
                        <th className="py-3 px-4 text-center">Availability Status</th>
                        <th className="py-3 px-4 text-center">Reservation / PR Status</th>
                        <th className="py-3 px-4 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 text-slate-200">
                      {currentItems.map((item, idx) => {
                        const isAvail = item.availability_status === "AVAILABLE";
                        const isPart = item.availability_status === "PARTIALLY_AVAILABLE";
                        const isNot = item.availability_status === "NOT_AVAILABLE";

                        return (
                          <tr key={item.id || idx} className="hover:bg-slate-800/30 transition-colors">
                            <td className="py-3.5 px-4 font-mono font-bold text-slate-400">
                              #{item.item_number || idx + 1}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="font-semibold text-slate-100">{item.material_name}</div>
                              <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                                Code: {item.material_code}
                              </div>
                              {item.remarks && (
                                <div className="text-[10px] text-slate-500 italic mt-0.5">{item.remarks}</div>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-100">
                              {item.required_quantity}
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono font-medium text-slate-300">
                              {item.free_stock}
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono font-black">
                              {item.shortage_quantity > 0 ? (
                                <span className="text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-lg border border-rose-500/20">
                                  {item.shortage_quantity} Short
                                </span>
                              ) : (
                                <span className="text-emerald-400">0.0 (None)</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              {isAvail && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                  <CheckCircle className="w-3 h-3 text-emerald-400" />
                                  Available
                                </span>
                              )}
                              {isPart && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                                  <AlertTriangle className="w-3 h-3 text-amber-400" />
                                  Partially Available
                                </span>
                              )}
                              {isNot && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-rose-500/20 text-rose-300 border border-rose-500/40">
                                  <XCircle className="w-3 h-3 text-rose-400" />
                                  Not Available
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-center text-[11px]">
                              {item.reservation_id ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-950/60 text-emerald-300 border border-emerald-700/50 font-mono text-[10px]">
                                  <Lock className="w-2.5 h-2.5 text-emerald-400" />
                                  {item.reservation_id}
                                </span>
                              ) : item.purchase_requirement_item_id ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-950/60 text-rose-300 border border-rose-700/50 font-mono text-[10px]">
                                  <FileText className="w-2.5 h-2.5 text-rose-400" />
                                  PR Generated
                                </span>
                              ) : (
                                <span className="text-slate-500 italic text-[11px]">Pending action</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => handleOpenEditItem(item)}
                                  title="Edit Inspection Notes / Override"
                                  className="p-1.5 rounded-lg border border-slate-700 bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                {item.reservation_id && (
                                  <button
                                    onClick={() =>
                                      handleOpenUnreserve(
                                        item.reservation_id!,
                                        item.material_code || "",
                                        item.material_name || "",
                                        item.reserved_stock || item.required_quantity,
                                        selectedOrder.order_number
                                      )
                                    }
                                    title="Unreserve / Cancel Stock Lock"
                                    className="p-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition-colors"
                                  >
                                    <Unlock className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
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
                    <th className="py-3 px-4">Material Code & Name</th>
                    <th className="py-3 px-4 text-right">Locked Quantity</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4">Remarks</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-200">
                  {Object.entries(storeCheckMap).flatMap(([orderId, items]) => {
                    const ord = orders.find((o) => o.id === orderId);
                    return items
                      .filter((i) => i.reservation_id)
                      .map((item) => (
                        <tr key={item.reservation_id} className="hover:bg-slate-800/30 transition-colors">
                          <td className="py-3.5 px-4 font-mono font-bold text-amber-400">{item.reservation_id}</td>
                          <td className="py-3.5 px-4 font-mono font-bold text-slate-100">
                            {ord?.order_number || orderId}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-200">{item.material_name}</div>
                            <div className="text-[11px] text-slate-500 font-mono">{item.material_code}</div>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-400">
                            {item.reserved_stock || item.required_quantity} units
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
                                  item.reservation_id!,
                                  item.material_code || "",
                                  item.material_name || "",
                                  item.reserved_stock || item.required_quantity,
                                  ord?.order_number || orderId
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-[11px] font-medium transition-colors"
                            >
                              <Unlock className="w-3 h-3" />
                              Unreserve
                            </button>
                          </td>
                        </tr>
                      ));
                  })}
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
                          {new Date(log.timestamp).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })}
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
    </div>
  );
}
