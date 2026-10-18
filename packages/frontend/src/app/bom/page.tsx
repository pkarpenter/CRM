"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Layers,
  CheckCircle2,
  AlertTriangle,
  ShoppingCart,
  Boxes,
  Plus,
  RefreshCw,
  Lock,
  Unlock,
  ShieldCheck,
  ArrowRight,
  Download,
  Trash2,
  Edit3,
  Search,
  Filter,
  Eye,
  FileSpreadsheet,
  Building2,
  Calendar,
  Clock,
  Sparkles,
  Check,
  X,
  PackageCheck,
  AlertCircle,
  ChevronRight,
  Info,
  MoreVertical,
  History,
  Tag,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Drawer } from "@/components/ui/Drawer";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import { BOM, BOMItem, SalesOrder, Drawing } from "@/types";
import api from "@/lib/api";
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
  headerBackgroundColor: "#121215",
  headerTextColor: "#a1a1aa",
  borderColor: "#27272a",
  rowBorder: true,
  borderRadius: 12,
  accentColor: "#f59e0b",
  headerFontSize: 12,
  fontSize: 12,
  rowHeight: 52,
  headerHeight: 42,
});

interface MasterMaterial {
  id: string;
  code: string;
  name: string;
  grade?: string;
  size?: string;
  unit?: string;
}

// Approved-drawing status check (BR-1): tolerant to case/whitespace variants
// such as "Approved", "APPROVED" or " approved ".
const isApprovedDrawingStatus = (status?: string | null): boolean =>
  (status || "").trim().toLowerCase() === "approved";

// 3-dot action cell for BOM line items: Edit / Delete (with confirm) / Logs.
// Uses React Portal (createPortal) to escape AG Grid's cell/row overflow:hidden clipping.
function ItemActionCell({
  item,
  viewIndex,
  disabled,
  onEdit,
  onDelete,
  onLogs,
}: {
  item: BOMItem;
  viewIndex: number;
  disabled: boolean;
  onEdit: (item: BOMItem, viewIndex: number) => void;
  onDelete: (item: BOMItem, viewIndex: number) => void;
  onLogs: (item: BOMItem) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; right: number }>({ top: 0, right: 0 });

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const dropdownHeight = 150;
      const wouldOverflowBottom = rect.bottom + dropdownHeight > window.innerHeight;
      const top = wouldOverflowBottom
        ? Math.max(10, rect.top - dropdownHeight)
        : rect.bottom + 6;
      const right = Math.max(12, window.innerWidth - rect.right);
      setMenuPos({ top, right });
    }
    setIsOpen((prev) => !prev);
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleClose = () => setIsOpen(false);
    window.addEventListener("scroll", handleClose, true);
    window.addEventListener("resize", handleClose);
    return () => {
      window.removeEventListener("scroll", handleClose, true);
      window.removeEventListener("resize", handleClose);
    };
  }, [isOpen]);

  if (!item) return null;

  return (
    <div className="flex items-center justify-center h-full">
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        title="Row actions"
        className={`inline-flex items-center justify-center p-1.5 rounded-lg border transition-colors cursor-pointer ${
          isOpen
            ? "bg-amber-600 border-amber-500 text-white shadow-md shadow-amber-600/30"
            : "bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-zinc-300 hover:text-white"
        }`}
      >
        <MoreVertical className="w-3.5 h-3.5" />
      </button>

      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999]"
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(false);
            }}
          >
            <div
              className="fixed w-44 bg-zinc-900/95 backdrop-blur-md border border-zinc-700/80 rounded-xl shadow-2xl p-1.5 z-[10000] animate-in fade-in zoom-in-95"
              style={{ top: `${menuPos.top}px`, right: `${menuPos.right}px` }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                disabled={disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                  onEdit(item, viewIndex);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs text-amber-400 hover:bg-amber-950/40 hover:text-amber-300 transition-colors text-left disabled:opacity-30 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Item</span>
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                  onDelete(item, viewIndex);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs text-rose-400 hover:bg-rose-950/40 hover:text-rose-300 transition-colors text-left font-medium disabled:opacity-30 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Item</span>
              </button>
              <div className="my-1 border-t border-zinc-800" />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                  onLogs(item);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs text-blue-400 hover:bg-blue-950/40 hover:text-blue-300 transition-colors text-left font-medium cursor-pointer"
              >
                <History className="w-3.5 h-3.5" />
                <span>View Logs</span>
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

export default function BOMPage() {
  // Data States
  const [salesOrders, setSalesOrders] = useState<SalesOrder[]>([]);
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      return urlParams.get("order_id") || localStorage.getItem("crm_bom_selected_order_id") || "";
    }
    return "";
  });
  const [currentBom, setCurrentBom] = useState<BOM | null>(null);

  // Master Dropdown States (BR-4)
  const [masterMaterials, setMasterMaterials] = useState<MasterMaterial[]>([]);
  const [masterGrades, setMasterGrades] = useState<string[]>([]);
  const [masterSizes, setMasterSizes] = useState<string[]>([]);
  const [masterUnits, setMasterUnits] = useState<string[]>(["NOS", "KG", "MTR", "SET", "PCS", "TON"]);

  // UI / Action States
  const [loading, setLoading] = useState<boolean>(true);
  const [checkingStore, setCheckingStore] = useState<boolean>(false);
  const [savingBom, setSavingBom] = useState<boolean>(false);
  const [savingItemModal, setSavingItemModal] = useState<boolean>(false);
  const [completingBom, setCompletingBom] = useState<boolean>(false);
  const [approvingBom, setApprovingBom] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);

  // Modals
  const [isItemModalOpen, setIsItemModalOpen] = useState<boolean>(false);
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null);
  const [isCompleteModalOpen, setIsCompleteModalOpen] = useState<boolean>(false);
  const [deleteTarget, setDeleteTarget] = useState<{ item: BOMItem; index: number } | null>(null);
  const [logsTarget, setLogsTarget] = useState<BOMItem | null>(null);
  const [isLogsModalOpen, setIsLogsModalOpen] = useState<boolean>(false);
  const [selectedLogView, setSelectedLogView] = useState<"ITEM" | "ALL">("ITEM");

  // Mandatory Reason for Item Approval / Rejection
  const [statusDecisionTarget, setStatusDecisionTarget] = useState<{
    item: BOMItem;
    targetStatus: "Approved" | "Rejected";
  } | null>(null);
  const [statusDecisionReason, setStatusDecisionReason] = useState<string>("");
  const [statusDecisionError, setStatusDecisionError] = useState<string>("");

  // Mandatory Reason for Bulk Approval
  const [bulkApproveModalOpen, setBulkApproveModalOpen] = useState<boolean>(false);
  const [bulkApproveReason, setBulkApproveReason] = useState<string>("");
  const [bulkApproveError, setBulkApproveError] = useState<string>("");

  // Per-item & BOM activity log (add / update / stock adjust / delete with date-time), persisted per order
  interface ItemLogEntry {
    id: string;
    itemId?: string;
    partNumber?: string;
    materialId?: string;
    materialCode?: string;
    itemNumber?: number;
    itemLabel: string;
    action: "ADDED" | "UPDATED" | "DELETED";
    reason?: string;
    details: string;
    at: string;
  }
  const [itemLogs, setItemLogs] = useState<ItemLogEntry[]>([]);

  const itemLabelFor = useCallback((item: BOMItem) => {
    const label = `#${item.item_number} ${item.part_number || ""} — ${item.component_description || item.description || item.material_name || "Item"}`;
    return label.trim();
  }, []);

  const recordItemLog = useCallback(
    (entry: Omit<ItemLogEntry, "id" | "at">) => {
      const full: ItemLogEntry = {
        ...entry,
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        at: new Date().toISOString(),
      };
      setItemLogs((prev) => {
        const next = [full, ...prev].slice(0, 500);
        if (typeof window !== "undefined") {
          try {
            if (selectedOrderId) {
              localStorage.setItem(`crm_bom_logs_${selectedOrderId}`, JSON.stringify(next));
            }
            localStorage.setItem("crm_bom_logs_recent", JSON.stringify(next.slice(0, 100)));
          } catch {}
        }
        return next;
      });
    },
    [selectedOrderId]
  );

  useEffect(() => {
    if (typeof window !== "undefined" && selectedOrderId) {
      try {
        const saved = localStorage.getItem(`crm_bom_logs_${selectedOrderId}`);
        if (saved) {
          setItemLogs(JSON.parse(saved));
        } else {
          const fallback = localStorage.getItem("crm_bom_logs_recent");
          setItemLogs(fallback ? JSON.parse(fallback) : []);
        }
      } catch {
        setItemLogs([]);
      }
    }
  }, [selectedOrderId]);

  // Robust item log matcher (matches by part_number, item_number, material_code, material_id, or itemId)
  const isLogForTarget = useCallback((log: ItemLogEntry, target: BOMItem): boolean => {
    if (!log || !target) return false;
    if (log.partNumber && target.part_number && log.partNumber.trim().toLowerCase() === target.part_number.trim().toLowerCase()) {
      return true;
    }
    if (log.itemId && target.id && log.itemId === target.id) {
      return true;
    }
    if (log.materialId && target.material_id && log.materialId === target.material_id) {
      return true;
    }
    if (log.materialCode && target.material_code && log.materialCode.trim().toLowerCase() === target.material_code.trim().toLowerCase()) {
      return true;
    }
    if (log.itemNumber && target.item_number && log.itemNumber === target.item_number) {
      return true;
    }
    return false;
  }, []);

  // Returns logs for target item, providing automatic baseline initialization if no prior logs exist
  const getDisplayLogsForTarget = useCallback(
    (target: BOMItem | null, logs: ItemLogEntry[]): ItemLogEntry[] => {
      if (!target) return [];
      const matched = logs.filter((l) => isLogForTarget(l, target));
      if (matched.length > 0) return matched;

      // Baseline fallback for existing items from drawing / database
      return [
        {
          id: `init-${target.id || target.part_number || target.item_number}`,
          itemId: target.id,
          partNumber: target.part_number,
          materialId: target.material_id,
          materialCode: target.material_code,
          itemNumber: target.item_number,
          itemLabel: itemLabelFor(target),
          action: "ADDED",
          details: `Initial component specification — Required: ${target.required_quantity} ${target.unit || "NOS"}, Store Stock: ${target.available_stock || 0}, Shortage: ${target.shortage || 0} (${target.availability_status || "AVAILABLE"})`,
          at: (currentBom as any)?.created_at || (currentBom as any)?.updated_at || new Date().toISOString(),
        },
      ];
    },
    [isLogForTarget, itemLabelFor, currentBom]
  );

  const displayedLogs = useMemo(() => {
    if (selectedLogView === "ITEM" && logsTarget) {
      return getDisplayLogsForTarget(logsTarget, itemLogs);
    }
    return itemLogs;
  }, [selectedLogView, logsTarget, itemLogs, getDisplayLogsForTarget]);

  // Filter / Search
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  // Form Item State
  const [formItem, setFormItem] = useState<Partial<BOMItem>>({
    item_number: 1,
    part_number: "",
    component_description: "",
    material_id: "",
    material_code: "",
    material_name: "",
    grade: "",
    size: "",
    required_quantity: 1,
    unit: "NOS",
    available_stock: 0,
    shortage: 1,
    status: "Pending",
    remarks: "",
  });

  const showToast = (type: "success" | "error" | "info", text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 5000);
  };

  // Helper to normalize BOM item fields so material name, code, etc. are always populated
  const normalizeBomItems = useCallback((items: any[] = []): BOMItem[] => {
    return items.map((it, idx) => ({
      id: it.id || `item-${Date.now()}-${idx}`,
      bom_header_id: it.bom_header_id || "",
      item_number: it.item_number || idx + 1,
      part_number: it.part_number || "",
      component_description: it.component_description || it.description || "",
      description: it.component_description || it.description || "",
      material_id: it.material_id || it.material?.id || "",
      material_code: it.material_code || it.material?.code || "",
      material_name: it.material_name || it.material?.name || "",
      grade: it.grade || it.material?.grade || "",
      size: it.size || it.material?.size || "",
      required_quantity: Number(it.required_quantity) || 1,
      unit: it.unit || it.material?.unit?.symbol || "NOS",
      available_stock: Number(it.available_stock) || 0,
      reserved_stock: Number(it.reserved_stock) || 0,
      shortage: Number(it.shortage) || 0,
      availability_status: it.availability_status || "AVAILABLE",
      status: it.status || "Pending",
      remarks: it.remarks || "",
    }));
  }, []);

  // Update selected order with URL & localStorage persistence
  const handleSelectOrder = (orderId: string) => {
    setSelectedOrderId(orderId);
    if (typeof window !== "undefined") {
      localStorage.setItem("crm_bom_selected_order_id", orderId);
      const url = new URL(window.location.href);
      url.searchParams.set("order_id", orderId);
      window.history.replaceState({}, "", url.toString());
    }
  };

  // 1. Initial Load: Sales Orders, Drawings, Master Dropdowns
  const loadInitialData = useCallback(async () => {
    setLoading(true);
    try {
      const [ordersRes, dwgRes, matsRes, gradesRes, sizesRes, unitsRes] = await Promise.allSettled([
        api.get("/sales-orders"),
        api.get("/design/drawings"),
        api.get("/masters/dropdowns/materials"),
        api.get("/masters/dropdowns/grades"),
        api.get("/masters/dropdowns/sizes"),
        api.get("/masters/units"),
      ]);

      let ordersList: SalesOrder[] = [];
      if (ordersRes.status === "fulfilled" && ordersRes.value?.data?.data) {
        ordersList = ordersRes.value.data.data;
        setSalesOrders(ordersList);
      }

      let dwgList: Drawing[] = [];
      if (dwgRes.status === "fulfilled" && dwgRes.value?.data?.data && dwgRes.value.data.data.length > 0) {
        dwgList = dwgRes.value.data.data;
        setDrawings(dwgList);
      } else if (typeof window !== "undefined") {
        const saved = localStorage.getItem("crm_drawings_cache");
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed) && parsed.length > 0) {
              dwgList = parsed;
              setDrawings(parsed);
            }
          } catch {}
        }
      }

      if (matsRes.status === "fulfilled" && matsRes.value?.data?.data) {
        setMasterMaterials(matsRes.value.data.data);
      }
      if (gradesRes.status === "fulfilled" && gradesRes.value?.data?.data) {
        setMasterGrades(gradesRes.value.data.data);
      }
      if (sizesRes.status === "fulfilled" && sizesRes.value?.data?.data) {
        setMasterSizes(sizesRes.value.data.data);
      }
      if (unitsRes.status === "fulfilled" && unitsRes.value?.data?.data) {
        const uList = unitsRes.value.data.data.map((u: any) => (typeof u === "string" ? u : u.code || u.name));
        if (uList.length > 0) setMasterUnits(uList);
      }

      // Choose the default order ONLY on first load — afterwards the user's
      // manual dropdown choice is never overridden. Priority: explicit URL >
      // order with an approved drawing > saved/current selection > first order.
      // (A stale saved id must not pin the page to an order without an
      // approved drawing — that silently disables Add Line Item.)
      if (!hasInitializedRef.current) {
        hasInitializedRef.current = true;
        const urlOrderId =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get("order_id")
            : null;
        const savedOrderId =
          typeof window !== "undefined"
            ? localStorage.getItem("crm_bom_selected_order_id")
            : null;

        const isValid = (id: string | null) => id && ordersList.some((o) => o.id === id) ? id : null;
        const validUrl = isValid(urlOrderId);
        const validSaved = isValid(savedOrderId);
        const validCurrent = isValid(selectedOrderId);

        const approvedOrder = ordersList.find((so) =>
          dwgList.some((dwg) => dwg.sales_order_id === so.id && isApprovedDrawingStatus(dwg.status))
        );
        const approvedOrderId = approvedOrder ? approvedOrder.id : null;

        const pick = validUrl || approvedOrderId || validSaved || validCurrent || (ordersList[0]?.id ?? null);
        if (pick && pick !== selectedOrderId) {
          handleSelectOrder(pick);
          if (approvedOrder && pick === approvedOrder.id && (validSaved || validCurrent) && validSaved !== approvedOrder.id && validCurrent !== approvedOrder.id) {
            showToast("info", `Switched to ${approvedOrder.order_number} — it has an approved drawing.`);
          }
        }
      }
    } catch (err) {
      console.error("Error loading BOM initial data:", err);
      showToast("error", "Failed to load workflow data. Please refresh.");
    } finally {
      setLoading(false);
    }
  }, [selectedOrderId]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Real-time synchronization when drawings are approved in Design module
  useEffect(() => {
    const handleSync = () => {
      loadInitialData();
    };
    if (typeof window !== "undefined") {
      window.addEventListener("crm_drawings_updated", handleSync);
      return () => window.removeEventListener("crm_drawings_updated", handleSync);
    }
  }, [loadInitialData]);

  // 2. Load BOM for Selected Sales Order (Server First, Cache Fallback)
  const loadOrderBom = useCallback(
    async (orderId: string) => {
      if (!orderId) return;

      // Check local storage cache as immediate fallback
      let localCachedBom: BOM | null = null;
      if (typeof window !== "undefined") {
        const cached = localStorage.getItem(`crm_bom_${orderId}`);
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            if (parsed) {
              localCachedBom = {
                ...parsed,
                items: normalizeBomItems(parsed.items || []),
              };
            }
          } catch {}
        }
      }

      try {
        const res = await api.get(`/bom/sales-order/${orderId}`);
        if (res.data?.data) {
          const serverBom = res.data.data;
          const normalizedItems = normalizeBomItems(serverBom.items || []);
          const fullServerBom: BOM = {
            ...serverBom,
            items: normalizedItems,
          };

          if (normalizedItems.length > 0) {
            // Merge with localCachedBom: if server item has Pending/empty status but local cache has Approved/Rejected, preserve the local decision!
            let hasLocalOverrides = false;
            const mergedItems = normalizedItems.map((sItem) => {
              const cItem = localCachedBom?.items?.find(
                (c) =>
                  (c.id && sItem.id && c.id === sItem.id) ||
                  (c.part_number && sItem.part_number && c.part_number === sItem.part_number) ||
                  (c.item_number && sItem.item_number && c.item_number === sItem.item_number)
              );
              if (
                cItem &&
                (cItem.status === "Approved" || cItem.status === "Rejected") &&
                sItem.status !== cItem.status
              ) {
                hasLocalOverrides = true;
                return {
                  ...sItem,
                  status: cItem.status,
                  remarks: cItem.remarks || sItem.remarks,
                };
              }
              return sItem;
            });

            const fullServerBom: BOM = {
              ...serverBom,
              items: mergedItems,
            };

            setCurrentBom(fullServerBom);
            currentBomRef.current = fullServerBom;
            if (typeof window !== "undefined") {
              localStorage.setItem(`crm_bom_${orderId}`, JSON.stringify(fullServerBom));
            }

            // If local decisions were retained that the server didn't reflect yet, sync them to backend
            if (hasLocalOverrides && serverBom.id) {
              const payloadItems = mergedItems.map((it, idx) => ({
                item_number: idx + 1,
                part_number: it.part_number,
                component_description: it.component_description || it.description || "",
                description: it.component_description || it.description || "",
                material_id: it.material_id,
                grade: it.grade || "",
                size: it.size || "",
                required_quantity: Number(it.required_quantity) || 1,
                unit: it.unit || "NOS",
                available_stock: Number(it.available_stock) || 0,
                status: it.status || "Pending",
                remarks: it.remarks || "",
              }));
              api
                .put(`/bom/${serverBom.id}`, {
                  remarks: serverBom.remarks || "",
                  items: payloadItems,
                })
                .catch((e) => console.warn("Background BOM status sync warning:", e));
            }
          } else if (localCachedBom && localCachedBom.items && localCachedBom.items.length > 0) {
            // Server has 0 items but local cache has newly added items: restore and background sync to DB
            const mergedBom: BOM = {
              ...localCachedBom,
              id: serverBom.id || localCachedBom.id,
              status: localCachedBom.status || serverBom.status,
            };
            setCurrentBom(mergedBom);
            currentBomRef.current = mergedBom;
            const payloadItems = mergedBom.items.map((it, idx) => ({
              item_number: idx + 1,
              part_number: it.part_number,
              component_description: it.component_description || it.description || "",
              description: it.component_description || it.description || "",
              material_id: it.material_id,
              grade: it.grade || "",
              size: it.size || "",
              required_quantity: Number(it.required_quantity) || 1,
              unit: it.unit || "NOS",
              available_stock: Number(it.available_stock) || 0,
              status: it.status || "Pending",
              remarks: it.remarks || "",
            }));
            if (mergedBom.id) {
              api
                .put(`/bom/${mergedBom.id}`, {
                  remarks: mergedBom.remarks || "",
                  items: payloadItems,
                })
                .catch((e) => console.warn("Background BOM sync warning:", e));
            }
          } else {
            setCurrentBom(fullServerBom);
            currentBomRef.current = fullServerBom;
            if (typeof window !== "undefined") {
              localStorage.setItem(`crm_bom_${orderId}`, JSON.stringify(fullServerBom));
            }
          }
        } else {
          // No BOM returned from API for this order
          if (localCachedBom) {
            setCurrentBom(localCachedBom);
          } else {
            // Create a blank template in UI
            const order = salesOrders.find((so) => so.id === orderId);
            const dwg = drawings.find((d) => d.sales_order_id === orderId);
            setCurrentBom({
              id: "",
              sales_order_id: orderId,
              sales_order_number: order?.order_number || "",
              drawing_id: dwg?.id,
              drawing_number: dwg?.drawing_number,
              drawing_status: dwg?.status,
              product_description: order?.title || order?.product_description || "",
              bom_number: `BOM-${order?.order_number || "NEW"}`,
              status: "Pending",
              version: 1,
              has_shortage: false,
              total_cost: 0,
              created_at: new Date().toISOString(),
              items: [],
            });
          }
        }
      } catch (err: any) {
        console.warn("No BOM found for order, checking local fallback:", err);
        if (localCachedBom) {
          setCurrentBom(localCachedBom);
        } else {
          const order = salesOrders.find((so) => so.id === orderId);
          const dwg = drawings.find((d) => d.sales_order_id === orderId);
          setCurrentBom({
            id: "",
            sales_order_id: orderId,
            sales_order_number: order?.order_number || "",
            drawing_id: dwg?.id,
            drawing_number: dwg?.drawing_number,
            drawing_status: dwg?.status,
            product_description: order?.title || "",
            bom_number: `BOM-${order?.order_number || "NEW"}`,
            status: "Pending",
            version: 1,
            has_shortage: false,
            total_cost: 0,
            created_at: new Date().toISOString(),
            items: [],
          });
        }
      }
    },
    [salesOrders, drawings, normalizeBomItems]
  );

  useEffect(() => {
    if (selectedOrderId) {
      loadOrderBom(selectedOrderId);
    }
  }, [selectedOrderId, loadOrderBom]);

  // Selected Order & Associated Drawing
  const selectedOrder = useMemo(
    () => salesOrders.find((so) => so.id === selectedOrderId),
    [salesOrders, selectedOrderId]
  );

  const selectedDrawing = useMemo(
    () => drawings.find((d) => d.sales_order_id === selectedOrderId),
    [drawings, selectedOrderId]
  );

  // BR-1: Check if BOM stage is unlocked
  const isDrawingApproved = useMemo(() => {
    if (!selectedDrawing) return false;
    return isApprovedDrawingStatus(selectedDrawing.status);
  }, [selectedDrawing]);

  // Drawings with approved status (used for one-click switching when locked)
  const approvedDrawings = useMemo(
    () => drawings.filter((d) => isApprovedDrawingStatus(d.status)),
    [drawings]
  );

  // Tracks whether the initial default order has been chosen — afterwards the
  // user's manual dropdown choice is never overridden.
  const hasInitializedRef = useRef(false);

  // Refs mirror state so inline grid edits (cell renderers) can persist
  // without stale closures: localStorage write is synchronous, server sync
  // is debounced below.
  const currentBomRef = useRef<BOM | null>(null);
  const selectedOrderIdRef = useRef<string>("");
  const inlineSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    currentBomRef.current = currentBom;
  }, [currentBom]);

  useEffect(() => {
    selectedOrderIdRef.current = selectedOrderId;
  }, [selectedOrderId]);

  // Flush any pending inline-stock server sync on unmount.
  useEffect(() => {
    return () => {
      if (inlineSyncTimerRef.current) {
        clearTimeout(inlineSyncTimerRef.current);
        inlineSyncTimerRef.current = null;
      }
    };
  }, []);

  // Items Summary KPIs
  const totalItems = currentBom?.items?.length || 0;
  const shortageItems = useMemo(
    () => currentBom?.items?.filter((it) => (it.shortage || 0) > 0 || it.availability_status === "SHORTAGE") || [],
    [currentBom]
  );
  const availableItemsCount = totalItems - shortageItems.length;
  const approvedItems = useMemo(
    () => currentBom?.items?.filter((it) => (it.status || "").toLowerCase() === "approved") || [],
    [currentBom]
  );
  const approvedItemsCount = approvedItems.length;
  const pendingItemsCount = totalItems - approvedItemsCount;

  // Filtered items list
  const filteredItems = useMemo(() => {
    if (!currentBom?.items) return [];
    return currentBom.items.filter((item) => {
      const matchesSearch =
        (item.part_number?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
        (item.component_description?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
        (item.material_code?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
        (item.material_name?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
        (item.grade?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
        (item.size?.toLowerCase() || "").includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;
      if (statusFilter === "SHORTAGE") return (item.shortage || 0) > 0 || item.availability_status === "SHORTAGE";
      if (statusFilter === "AVAILABLE") return (item.shortage || 0) === 0;
      if (statusFilter === "APPROVED") return (item.status || "").toLowerCase() === "approved";
      if (statusFilter === "PENDING_APPROVAL") return (item.status || "").toLowerCase() !== "approved";
      return true;
    });
  }, [currentBom, searchQuery, statusFilter]);

  // Materials already in the table stay out of the form dropdown.
  // In edit mode (editingItemIndex !== null), keep the row being edited out
  // of the used set so its own material remains visible.
  const { usedMaterialIds, usedMaterialCodes } = useMemo(() => {
    const ids = new Set<string>();
    const codes = new Set<string>();

    (currentBom?.items || []).forEach((it, idx) => {
      // In edit mode, allow the item currently being edited to keep its material
      if (editingItemIndex !== null && idx === editingItemIndex) {
        return;
      }
      if (it.material_id) ids.add(String(it.material_id).trim());
      if ((it as any).material?.id) ids.add(String((it as any).material.id).trim());
      if (it.material_code) codes.add(String(it.material_code).trim().toLowerCase());
      if ((it as any).material?.code) codes.add(String((it as any).material.code).trim().toLowerCase());
    });

    return { usedMaterialIds: ids, usedMaterialCodes: codes };
  }, [currentBom, editingItemIndex]);

  // Only materials NOT YET IN THE TABLE are shown in the form dropdown
  const availableMasterMaterials = useMemo(() => {
    return masterMaterials.filter((m) => {
      const idMatch = m.id && usedMaterialIds.has(String(m.id).trim());
      const codeMatch = m.code && usedMaterialCodes.has(String(m.code).trim().toLowerCase());
      return !idMatch && !codeMatch;
    });
  }, [masterMaterials, usedMaterialIds, usedMaterialCodes]);

  // Text search inside the Add/Edit material dropdown
  const [materialSearch, setMaterialSearch] = useState<string>("");
  const filteredAvailableMaterials = useMemo(() => {
    const q = materialSearch.toLowerCase().trim();
    if (!q) return availableMasterMaterials;
    return availableMasterMaterials.filter((m) =>
      (m.code || "").toLowerCase().includes(q) ||
      (m.name || "").toLowerCase().includes(q) ||
      (m.grade || "").toLowerCase().includes(q) ||
      (m.size || "").toLowerCase().includes(q)
    );
  }, [availableMasterMaterials, materialSearch]);

  // Master Material Selector Handler (Auto-fill Grade, Size, Unit, Description)
  const handleMaterialSelect = (materialId: string) => {
    const mat = masterMaterials.find((m) => m.id === materialId);
    if (!mat) {
      setFormItem((prev) => ({
        ...prev,
        material_id: "",
        material_code: "",
        material_name: "",
      }));
      return;
    }

    setFormItem((prev) => {
      const req = prev.required_quantity || 1;
      const avail = prev.available_stock || 0;
      const shortage = Math.max(0, req - avail);
      return {
        ...prev,
        material_id: mat.id,
        material_code: mat.code,
        material_name: mat.name,
        component_description: prev.component_description || mat.name,
        grade: mat.grade || prev.grade || "",
        size: mat.size || prev.size || "",
        unit: mat.unit || prev.unit || "NOS",
        shortage,
        availability_status: shortage > 0 ? "SHORTAGE" : "AVAILABLE",
      };
    });
  };

  // Quantity Change Handler (BR-5 dynamic shortage calculation)
  const handleQuantityChange = (qty: number) => {
    const req = Math.max(0, qty);
    const avail = formItem.available_stock || 0;
    const shortage = Math.max(0, req - avail);
    setFormItem((prev) => ({
      ...prev,
      required_quantity: req,
      shortage,
      availability_status: shortage > 0 ? (avail > 0 ? "PARTIAL" : "SHORTAGE") : "AVAILABLE",
    }));
  };

  // Available Stock Change Handler — user-editable, shortage recalculated live
  const handleAvailableStockChange = (stock: number) => {
    const avail = Math.max(0, stock);
    const req = formItem.required_quantity || 0;
    const shortage = Math.max(0, req - avail);
    setFormItem((prev) => ({
      ...prev,
      available_stock: avail,
      shortage,
      availability_status: shortage > 0 ? (avail > 0 ? "PARTIAL" : "SHORTAGE") : "AVAILABLE",
    }));
  };

  // Debounced server persistence for inline Available Stock edits.
  // Local state + localStorage are updated synchronously by the caller, so a
  // refresh never loses numbers; this syncs the same values to the backend.
  const scheduleInlineStockSync = useCallback(() => {
    if (inlineSyncTimerRef.current) {
      clearTimeout(inlineSyncTimerRef.current);
    }
    inlineSyncTimerRef.current = setTimeout(async () => {
      inlineSyncTimerRef.current = null;
      const bom = currentBomRef.current;
      if (!bom?.id || !bom.items) return;
      try {
        await api.put(`/bom/${bom.id}`, {
          remarks: bom.remarks || "",
          items: bom.items.map((it, idx) => ({
            item_number: idx + 1,
            part_number: it.part_number,
            component_description: it.component_description || it.description || "",
            description: it.component_description || it.description || "",
            material_id: it.material_id,
            grade: it.grade || "",
            size: it.size || "",
            required_quantity: Number(it.required_quantity) || 1,
            unit: it.unit || "NOS",
            available_stock: Number(it.available_stock) || 0,
            status: it.status || "Pending",
            remarks: it.remarks || "",
          })),
        });
        // NOTE: server response intentionally NOT applied to state — local
        // state already holds the newest values; applying it could clobber
        // newer keystrokes typed while the request was in flight.
      } catch (err) {
        console.warn("Inline stock sync warning:", err);
      }
    }, 800);
  }, []);

  // Inline Available Stock Change directly from AG Grid table row
  const handleTableAvailableStockChange = useCallback((item: BOMItem, newStock: number) => {
    const avail = Math.max(0, newStock);
    const req = Number(item.required_quantity) || 0;
    const shortage = Math.max(0, req - avail);
    const status = shortage === 0 ? "AVAILABLE" : avail > 0 ? "PARTIAL" : "SHORTAGE";

    const prevBom = currentBomRef.current;
    if (!prevBom?.items) return;
    const updatedItems = prevBom.items.map((it) => {
      const isMatch =
        (item.id && it.id === item.id) ||
        (item.item_number && it.item_number === item.item_number) ||
        (item.material_id && it.material_id === item.material_id);
      if (!isMatch) return it;
      return {
        ...it,
        available_stock: avail,
        shortage,
        availability_status: status,
      };
    });

    const hasShortage = updatedItems.some((it) => (it.shortage || 0) > 0);
    const updatedBom: BOM = {
      ...prevBom,
      items: updatedItems,
      has_shortage: hasShortage,
    };

    // 1. Update UI instantly
    currentBomRef.current = updatedBom;
    setCurrentBom(updatedBom);

    // 2. Persist locally synchronously — refresh-safe
    const orderId = selectedOrderIdRef.current;
    if (typeof window !== "undefined" && orderId) {
      try {
        localStorage.setItem(`crm_bom_${orderId}`, JSON.stringify(updatedBom));
      } catch (e) {
        console.warn("localStorage save failed", e);
      }
    }

    // 3. Debounced backend sync (includes available_stock)
    scheduleInlineStockSync();

    recordItemLog({
      itemId: item.id,
      partNumber: item.part_number,
      materialId: item.material_id,
      materialCode: item.material_code,
      itemNumber: item.item_number,
      itemLabel: itemLabelFor(item),
      action: "UPDATED",
      details: `Available Stock adjusted: ${item.available_stock || 0} ➔ ${avail} (Shortage: ${shortage}, Store Status: ${status})`,
    });
  }, [itemLabelFor, recordItemLog, scheduleInlineStockSync]);

  // Open Add Item Modal — default-select from materials not yet in the table
  const handleOpenAddItem = () => {
    setEditingItemIndex(null);

    // Filter available materials strictly
    const currentUsedIds = new Set((currentBom?.items || []).map((it) => it.material_id || (it as any).material?.id).filter(Boolean));
    const currentUsedCodes = new Set((currentBom?.items || []).map((it) => it.material_code || (it as any).material?.code).filter(Boolean).map(c => String(c).toLowerCase()));
    const remainingMaterials = masterMaterials.filter(
      (m) => !currentUsedIds.has(m.id) && !currentUsedCodes.has(String(m.code).toLowerCase())
    );

    if (masterMaterials.length > 0 && remainingMaterials.length === 0) {
      showToast("info", "All master materials are already added in the BOM table.");
      return;
    }

    const defaultMat = remainingMaterials[0] || null;
    const nextItemNumber = (currentBom?.items?.length || 0) + 1;
    setFormItem({
      item_number: nextItemNumber,
      part_number: `PRT-${selectedOrder?.order_number?.replace("SO-", "") || "01"}-${String(nextItemNumber).padStart(2, "0")}`,
      component_description: defaultMat?.name || "",
      material_id: defaultMat?.id || "",
      material_code: defaultMat?.code || "",
      material_name: defaultMat?.name || "",
      grade: defaultMat?.grade || masterGrades[0] || "",
      size: defaultMat?.size || masterSizes[0] || "",
      required_quantity: 1,
      unit: defaultMat?.unit || masterUnits[0] || "NOS",
      available_stock: 0,
      shortage: 1,
      availability_status: "SHORTAGE",
      status: "Pending",
      remarks: "",
    });
    setMaterialSearch("");
    setIsItemModalOpen(true);
  };

  // Open Edit Item Modal (resolves the real index by id — grid rowIndex
  // is unreliable when the grid is filtered or sorted)
  const handleOpenEditItem = (item: BOMItem, index: number) => {
    let realIndex = index;
    if (item?.id && currentBom?.items) {
      const found = currentBom.items.findIndex((it) => it.id === item.id);
      if (found !== -1) realIndex = found;
    }
    setEditingItemIndex(realIndex);
    setFormItem({ ...item, status: item.status || "Pending" });
    setMaterialSearch("");
    setIsItemModalOpen(true);
  };

  // Save Item (Add or Update in BOM with Immediate Server & Local Storage Persistence)
  const handleSaveItemModal = async () => {
    if (!formItem.component_description && !formItem.material_name) {
      showToast("error", "Component description or Material is required");
      return;
    }

    if (!formItem.material_id && availableMasterMaterials.length > 0) {
      formItem.material_id = availableMasterMaterials[0].id;
      formItem.material_code = availableMasterMaterials[0].code;
      formItem.material_name = availableMasterMaterials[0].name;
    }

    // Duplicate guard: check if material is already added (ignore in edit mode for current item)
    const duplicate = (currentBom?.items || []).find((it, idx) => {
      if (editingItemIndex !== null && idx === editingItemIndex) return false;
      const sameId = it.material_id && formItem.material_id && it.material_id === formItem.material_id;
      const sameCode =
        it.material_code &&
        formItem.material_code &&
        String(it.material_code).toLowerCase() === String(formItem.material_code).toLowerCase();
      return sameId || sameCode;
    });

    if (duplicate) {
      showToast("error", "This material is already added in the BOM table. Please select a different material.");
      return;
    }

    if ((formItem.status === "Approved" || formItem.status === "Rejected") && !formItem.remarks?.trim()) {
      showToast("error", `Remarks / Reason is required when item status is set to ${formItem.status}.`);
      return;
    }

    const newItem: BOMItem = {
      id: formItem.id || `item-${Date.now()}`,
      bom_header_id: currentBom?.id,
      item_number: formItem.item_number || ((currentBom?.items?.length || 0) + 1),
      part_number: formItem.part_number || `PRT-${Date.now().toString().slice(-4)}`,
      component_description: formItem.component_description || "",
      description: formItem.component_description,
      material_id: formItem.material_id || "",
      material_code: formItem.material_code || "",
      material_name: formItem.material_name || "",
      grade: formItem.grade || "",
      size: formItem.size || "",
      required_quantity: Number(formItem.required_quantity) || 1,
      unit: formItem.unit || "NOS",
      available_stock: Number(formItem.available_stock) || 0,
      shortage: Number(formItem.shortage) || 0,
      availability_status: formItem.availability_status || "AVAILABLE",
      status: formItem.status || "Pending",
      remarks: formItem.remarks || "",
    };

    let updatedItems: BOMItem[] = [];
    if (editingItemIndex !== null && currentBom?.items) {
      updatedItems = [...currentBom.items];
      updatedItems[editingItemIndex] = newItem;
    } else {
      updatedItems = [...(currentBom?.items || []), newItem];
    }

    // Recalculate status & shortage
    const hasShortage = updatedItems.some((it) => (it.shortage || 0) > 0);

    const localUpdatedBom: BOM = currentBom
      ? {
          ...currentBom,
          status: currentBom.status === "Pending" ? "In Preparation" : currentBom.status,
          items: updatedItems,
          has_shortage: hasShortage,
        }
      : {
          id: "",
          sales_order_id: selectedOrderId,
          sales_order_number: selectedOrder?.order_number || "",
          drawing_id: selectedDrawing?.id,
          drawing_number: selectedDrawing?.drawing_number,
          bom_number: `BOM-${selectedOrder?.order_number || "NEW"}`,
          status: "In Preparation",
          version: 1,
          has_shortage: hasShortage,
          created_at: new Date().toISOString(),
          items: updatedItems,
        };

    // 1. Immediately update UI & local storage cache so there is 0ms delay
    setCurrentBom(localUpdatedBom);
    if (typeof window !== "undefined") {
      localStorage.setItem(`crm_bom_${selectedOrderId}`, JSON.stringify(localUpdatedBom));
    }
    setIsItemModalOpen(false);
    recordItemLog({
      itemId: newItem.id,
      partNumber: newItem.part_number,
      materialId: newItem.material_id,
      materialCode: newItem.material_code,
      itemNumber: newItem.item_number,
      itemLabel: itemLabelFor(newItem),
      action: editingItemIndex !== null ? "UPDATED" : "ADDED",
      reason: (newItem.status === "Approved" || newItem.status === "Rejected") ? newItem.remarks : undefined,
      details:
        editingItemIndex !== null
          ? `Updated line item: Required: ${newItem.required_quantity} ${newItem.unit || "NOS"}, Store Stock: ${newItem.available_stock || 0}, Shortage: ${newItem.shortage || 0}, Status: ${newItem.status || "Pending"}${newItem.remarks ? `, Reason/Remarks: "${newItem.remarks}"` : ""}`
          : `Added new line item: ${newItem.material_name || "Material"}${newItem.grade ? ` (${newItem.grade})` : ""}, Required: ${newItem.required_quantity} ${newItem.unit || "NOS"}, Store Stock: ${newItem.available_stock || 0}, Status: ${newItem.status || "Pending"}${newItem.remarks ? `, Reason/Remarks: "${newItem.remarks}"` : ""}`,
    });
    showToast(
      "success",
      `Item #${newItem.item_number} ${editingItemIndex !== null ? "updated" : "added"} and saved!`
    );

    try {
      const payloadItems = updatedItems.map((it, idx) => ({
        item_number: idx + 1,
        part_number: it.part_number,
        component_description: it.component_description || it.description || "",
        description: it.component_description || it.description || "",
        material_id: it.material_id,
        grade: it.grade || "",
        size: it.size || "",
        required_quantity: Number(it.required_quantity) || 1,
        unit: it.unit || "NOS",
        available_stock: Number(it.available_stock) || 0,
        status: it.status || "Pending",
        remarks: it.remarks || "",
      }));

      let savedBom: BOM | null = null;
      if (currentBom?.id) {
        const res = await api.put(`/bom/${currentBom.id}`, {
          remarks: currentBom.remarks || "",
          items: payloadItems,
        });
        savedBom = res.data?.data;
      } else {
        const res = await api.post("/bom", {
          sales_order_id: selectedOrderId,
          remarks: currentBom?.remarks || "",
          items: payloadItems,
        });
        savedBom = res.data?.data;
      }

      if (savedBom) {
        const normalized = {
          ...savedBom,
          items: normalizeBomItems(savedBom.items || []),
        };
        setCurrentBom(normalized);
        if (typeof window !== "undefined") {
          localStorage.setItem(`crm_bom_${selectedOrderId}`, JSON.stringify(normalized));
        }
      }
    } catch (err: any) {
      console.warn("Backend persistence warning for BOM item:", err);
      const msg = err.response?.data?.error?.message || err.response?.data?.detail || "Saved locally";
      showToast("info", `Item saved locally. ${msg}`);
    }
  };

  // Delete Line Item (with Immediate Server & Local Persistence)
  const handleDeleteItem = async (index: number) => {
    if (!currentBom?.items) return;
    const removed = currentBom.items[index];
    if (removed) {
      recordItemLog({
        itemId: removed.id,
        partNumber: removed.part_number,
        materialId: removed.material_id,
        materialCode: removed.material_code,
        itemNumber: removed.item_number,
        itemLabel: itemLabelFor(removed),
        action: "DELETED",
        details: `Deleted line item #${removed.item_number} ${removed.part_number || ""} — ${removed.component_description || removed.material_name || "Material"} (Required Qty was ${removed.required_quantity} ${removed.unit || "NOS"})`,
      });
    }
    const updated = currentBom.items.filter((_, idx) => idx !== index);
    const renumbered = updated.map((it, idx) => ({ ...it, item_number: idx + 1 }));
    const hasShortage = renumbered.some((it) => (it.shortage || 0) > 0);

    const localUpdatedBom: BOM = {
      ...currentBom,
      items: renumbered,
      has_shortage: hasShortage,
    };
    setCurrentBom(localUpdatedBom);
    if (typeof window !== "undefined") {
      localStorage.setItem(`crm_bom_${selectedOrderId}`, JSON.stringify(localUpdatedBom));
    }

    const payloadItems = renumbered.map((it, idx) => ({
      item_number: idx + 1,
      part_number: it.part_number,
      component_description: it.component_description || it.description || "",
      description: it.component_description || it.description || "",
      material_id: it.material_id,
      grade: it.grade || "",
      size: it.size || "",
      required_quantity: Number(it.required_quantity) || 1,
      unit: it.unit || "NOS",
      available_stock: Number(it.available_stock) || 0,
      status: it.status || "Pending",
      remarks: it.remarks || "",
    }));

    if (currentBom.id) {
      try {
        const res = await api.put(`/bom/${currentBom.id}`, {
          remarks: currentBom.remarks || "",
          items: payloadItems,
        });
        if (res.data?.data) {
          const normalized = {
            ...res.data.data,
            items: normalizeBomItems(res.data.data.items || []),
          };
          setCurrentBom(normalized);
          if (typeof window !== "undefined") {
            localStorage.setItem(`crm_bom_${selectedOrderId}`, JSON.stringify(normalized));
          }
        }
      } catch (err) {
        console.warn("Delete item backend sync warning:", err);
      }
    }
    showToast("info", "Line item removed");
  };

  // Resolve the real array index by id (grid rowIndex is unreliable when
  // the grid is filtered or sorted).
  const resolveRealIndex = useCallback(
    (item: BOMItem, fallback: number) => {
      if (item?.id && currentBom?.items) {
        const found = currentBom.items.findIndex((it) => it.id === item.id);
        if (found !== -1) return found;
      }
      return fallback;
    },
    [currentBom]
  );

  const handleOpenDeleteConfirm = useCallback(
    (item: BOMItem, viewIndex: number) => {
      setDeleteTarget({ item, index: resolveRealIndex(item, viewIndex) });
    },
    [resolveRealIndex]
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    await handleDeleteItem(target.index);
  }, [deleteTarget, handleDeleteItem]);

  const handleOpenItemLogs = useCallback((item: BOMItem) => {
    setLogsTarget(item);
    setSelectedLogView("ITEM");
    setIsLogsModalOpen(true);
  }, []);

  const handleOpenAllLogs = useCallback(() => {
    setLogsTarget(null);
    setSelectedLogView("ALL");
    setIsLogsModalOpen(true);
  }, []);

  // Execute item status decision (with mandatory reason for Approved / Rejected)
  const handleExecuteItemStatusDecision = useCallback(
    async (item: BOMItem, newStatus: string, reason: string) => {
      if (!currentBom) return;

      const prevStatus = item.status || "Pending";
      const trimmedReason = reason.trim();

      const updatedItems = (currentBom.items || []).map((it) => {
        const matches =
          (item.id && it.id === item.id) ||
          (item.item_number && it.item_number === item.item_number);
        if (matches) {
          const updatedRemarks = trimmedReason
            ? it.remarks
              ? `${it.remarks} | [${newStatus}]: ${trimmedReason}`
              : `[${newStatus}]: ${trimmedReason}`
            : it.remarks;
          return { ...it, status: newStatus, remarks: updatedRemarks };
        }
        return it;
      });

      const updatedBom: BOM = {
        ...currentBom,
        items: updatedItems,
        status: currentBom.status === "Pending" ? "In Preparation" : currentBom.status,
      };

      setCurrentBom(updatedBom);
      currentBomRef.current = updatedBom;
      if (typeof window !== "undefined") {
        localStorage.setItem(`crm_bom_${selectedOrderId}`, JSON.stringify(updatedBom));
      }

      // Record Activity Log with reason clearly preserved
      recordItemLog({
        itemId: item.id,
        partNumber: item.part_number,
        itemNumber: item.item_number,
        itemLabel: itemLabelFor(item),
        action: "UPDATED",
        reason: trimmedReason || undefined,
        details: trimmedReason
          ? `Status changed: ${prevStatus} ➔ ${newStatus}. Reason: "${trimmedReason}"`
          : `Status changed: ${prevStatus} ➔ ${newStatus}`,
      });

      showToast(
        newStatus === "Approved" ? "success" : newStatus === "Rejected" ? "error" : "info",
        `Item #${item.item_number} marked as ${newStatus}`
      );

      const payloadItems = updatedItems.map((it, idx) => ({
        item_number: idx + 1,
        part_number: it.part_number,
        component_description: it.component_description || it.description || "",
        description: it.component_description || it.description || "",
        material_id: it.material_id,
        grade: it.grade || "",
        size: it.size || "",
        required_quantity: Number(it.required_quantity) || 1,
        unit: it.unit || "NOS",
        available_stock: Number(it.available_stock) || 0,
        status: it.status || "Pending",
        remarks: it.remarks || "",
      }));

      // Persist to backend
      if (currentBom.id) {
        api
          .put(`/bom/${currentBom.id}`, {
            remarks: currentBom.remarks || "",
            items: payloadItems,
          })
          .then((res) => {
            if (res.data?.data) {
              const serverUpdated = {
                ...res.data.data,
                items: normalizeBomItems(res.data.data.items || []),
              };
              currentBomRef.current = serverUpdated;
              if (typeof window !== "undefined") {
                localStorage.setItem(`crm_bom_${selectedOrderId}`, JSON.stringify(serverUpdated));
              }
            }
          })
          .catch((e) => console.warn("Background item status sync warning:", e));
      } else {
        api
          .post("/bom", {
            sales_order_id: selectedOrderId,
            remarks: currentBom.remarks || "",
            items: payloadItems,
          })
          .then((res) => {
            if (res.data?.data) {
              const created = {
                ...res.data.data,
                items: normalizeBomItems(res.data.data.items || []),
              };
              setCurrentBom(created);
              currentBomRef.current = created;
              if (typeof window !== "undefined") {
                localStorage.setItem(`crm_bom_${selectedOrderId}`, JSON.stringify(created));
              }
            }
          })
          .catch((e) => console.warn("Background item status create warning:", e));
      }

      setStatusDecisionTarget(null);
      setStatusDecisionReason("");
      setStatusDecisionError("");
    },
    [currentBom, selectedOrderId, recordItemLog, itemLabelFor, showToast, normalizeBomItems]
  );

  // Trigger item status change — intercepts Approved & Rejected to require a reason
  const handleItemStatusChange = useCallback(
    (item: BOMItem, newStatus: string) => {
      if (!currentBom) return;
      if (!isDrawingApproved) {
        showToast("error", "BOM stage is locked until Drawing Status = Approved (BR-1)");
        return;
      }
      if (currentBom.status === "Approved") {
        showToast("info", "BOM is already approved and locked.");
        return;
      }

      const prevStatus = item.status || "Pending";
      if (prevStatus === newStatus) return;

      if (newStatus === "Approved" || newStatus === "Rejected") {
        setStatusDecisionTarget({ item, targetStatus: newStatus as "Approved" | "Rejected" });
        setStatusDecisionReason("");
        setStatusDecisionError("");
        return;
      }

      // If switching back to Pending or In Preparation, update directly
      handleExecuteItemStatusDecision(item, newStatus, "");
    },
    [currentBom, isDrawingApproved, showToast, handleExecuteItemStatusDecision]
  );

  // Confirm single item status decision with mandatory reason check
  const handleConfirmStatusDecision = () => {
    if (!statusDecisionTarget) return;
    const trimmed = statusDecisionReason.trim();
    if (!trimmed) {
      setStatusDecisionError(
        `A mandatory reason is required to ${statusDecisionTarget.targetStatus.toLowerCase()} this line item.`
      );
      return;
    }
    handleExecuteItemStatusDecision(
      statusDecisionTarget.item,
      statusDecisionTarget.targetStatus,
      trimmed
    );
  };

  // Open Bulk Approve modal
  const handleOpenBulkApproveModal = useCallback(() => {
    if (!currentBom || !currentBom.items || currentBom.items.length === 0) return;
    if (!isDrawingApproved) {
      showToast("error", "BOM stage is locked until Drawing Status = Approved (BR-1)");
      return;
    }
    setBulkApproveReason("");
    setBulkApproveError("");
    setBulkApproveModalOpen(true);
  }, [currentBom, isDrawingApproved, showToast]);

  // Confirm bulk approval with mandatory reason check
  const handleConfirmBulkApprove = () => {
    const trimmed = bulkApproveReason.trim();
    if (!trimmed) {
      setBulkApproveError("A mandatory reason is required to bulk approve all line items.");
      return;
    }

    if (!currentBom || !currentBom.items) return;

    const updatedItems = currentBom.items.map((it) => ({
      ...it,
      status: "Approved",
      remarks: it.remarks
        ? `${it.remarks} | [Approved]: ${trimmed}`
        : `[Approved]: ${trimmed}`,
    }));

    const updatedBom: BOM = {
      ...currentBom,
      items: updatedItems,
      status: currentBom.status === "Pending" ? "In Preparation" : currentBom.status,
    };

    setCurrentBom(updatedBom);
    currentBomRef.current = updatedBom;
    if (typeof window !== "undefined") {
      localStorage.setItem(`crm_bom_${selectedOrderId}`, JSON.stringify(updatedBom));
    }

    recordItemLog({
      itemId: currentBom.id || "bom-header",
      itemNumber: 0,
      itemLabel: `BOM #${currentBom.bom_number}`,
      action: "UPDATED",
      reason: trimmed,
      details: `Bulk approved all ${updatedItems.length} BOM line items for STORE routing. Reason: "${trimmed}"`,
    });

    showToast("success", `All ${updatedItems.length} items marked as Approved!`);

    const payloadItems = updatedItems.map((it, idx) => ({
      item_number: idx + 1,
      part_number: it.part_number,
      component_description: it.component_description || it.description || "",
      description: it.component_description || it.description || "",
      material_id: it.material_id,
      grade: it.grade || "",
      size: it.size || "",
      required_quantity: Number(it.required_quantity) || 1,
      unit: it.unit || "NOS",
      available_stock: Number(it.available_stock) || 0,
      status: "Approved",
      remarks: it.remarks || "",
    }));

    if (currentBom.id) {
      api
        .put(`/bom/${currentBom.id}`, {
          remarks: currentBom.remarks || "",
          items: payloadItems,
        })
        .then((res) => {
          if (res.data?.data) {
            const serverUpdated = {
              ...res.data.data,
              items: normalizeBomItems(res.data.data.items || []),
            };
            currentBomRef.current = serverUpdated;
            if (typeof window !== "undefined") {
              localStorage.setItem(`crm_bom_${selectedOrderId}`, JSON.stringify(serverUpdated));
            }
          }
        })
        .catch((e) => console.warn("Bulk approve sync warning:", e));
    }

    setBulkApproveModalOpen(false);
  };

  const defaultColDef = useMemo<ColDef>(
    () => ({
      sortable: true,
      filter: true,
      resizable: true,
    }),
    []
  );

  const columnDefs = useMemo<ColDef<BOMItem>[]>(
    () => [
      // 1. SR NO.
      {
        headerName: "SR NO.",
        width: 75,
        pinned: "left",
        headerClass: "text-center",
        cellClass: "font-mono text-zinc-400 font-bold flex items-center justify-center text-xs",
        valueGetter: (params) => (params.node?.rowIndex ?? 0) + 1,
      },
      // 2. SALES ORDER NO
      {
        headerName: "SALES ORDER NO",
        width: 145,
        pinned: "left",
        cellRenderer: () => (
          <span className="font-mono font-bold text-sky-400 text-xs flex items-center h-full">
            {selectedOrder?.order_number || "—"}
          </span>
        ),
      },
      // 3. SO DATE (Sales Order Date)
      {
        headerName: "SO DATE",
        width: 130,
        cellRenderer: () => (
          <div className="flex items-center gap-1.5 h-full font-mono text-xs text-zinc-300">
            <Calendar className="w-3.5 h-3.5 text-emerald-400/80 shrink-0" />
            <span>{formatDate(selectedOrder?.order_date || selectedOrder?.created_at)}</span>
          </div>
        ),
      },
      // 4. DRAWING NUMBER
      {
        headerName: "DRAWING NUMBER",
        width: 170,
        cellRenderer: () => (
          <div className="flex items-center gap-1.5 h-full font-mono text-xs text-violet-400 font-bold">
            <Layers className="w-3.5 h-3.5 text-violet-400/80 shrink-0" />
            <span>{selectedDrawing?.drawing_number || "—"}</span>
            {selectedDrawing?.current_revision && (
              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-violet-950/60 text-violet-300 border border-violet-800/40">
                {selectedDrawing.current_revision}
              </span>
            )}
          </div>
        ),
      },
      // 5. ITEM NAME
      {
        headerName: "ITEM NAME",
        field: "component_description",
        minWidth: 220,
        flex: 2,
        cellClass: "font-semibold text-zinc-100 flex items-center text-xs",
        valueGetter: (params) => params.data?.component_description || params.data?.description || "—",
      },
      // 6. ITEM MOC (Material of Construction)
      {
        headerName: "ITEM MOC",
        field: "material_name",
        minWidth: 170,
        flex: 1.5,
        cellRenderer: (params: any) => {
          const item = params.data;
          if (!item) return null;
          const mocText = [item.material_name, item.grade].filter(Boolean).join(" - ") || item.material_code || "—";
          return (
            <div className="flex flex-col justify-center leading-tight py-1">
              <span className="font-semibold text-zinc-200 text-xs truncate">
                {mocText}
              </span>
              {item.material_code && item.material_name && (
                <span className="font-mono text-[10px] text-zinc-400 truncate">{item.material_code}</span>
              )}
            </div>
          );
        },
      },
      // 7. PART NUMBER
      {
        headerName: "PART NUMBER",
        field: "part_number",
        width: 135,
        cellRenderer: (params: any) => (
          <span className="font-mono font-medium text-amber-400 text-xs flex items-center h-full">
            {params.value || "—"}
          </span>
        ),
      },
      // 8. REQUIRED QTY
      {
        headerName: "REQUIRED QTY",
        field: "required_quantity",
        width: 130,
        headerClass: "text-right",
        cellClass: "font-mono font-bold text-zinc-100 flex items-center justify-end text-xs pr-3",
        valueGetter: (params) => Number(params.data?.required_quantity ?? (params.data as any)?.quantity ?? 0),
        cellRenderer: (params: any) => {
          const qty = params.value ?? 0;
          const unit = params.data?.unit || "NOS";
          return (
            <span>
              {qty} <span className="text-[10px] text-zinc-400 font-normal">{unit}</span>
            </span>
          );
        },
      },
      // 9. STOCK AVAILABLE QTY
      {
        headerName: "STOCK AVAILABLE QTY",
        field: "available_stock",
        width: 175,
        headerClass: "text-right",
        cellRenderer: (params: any) => {
          const avail = Number(params.data?.available_stock ?? params.data?.on_hand ?? 0);
          const req = Number(params.data?.required_quantity ?? (params.data as any)?.quantity ?? 0);
          const isShortage = avail < req;
          const unit = params.data?.unit || "NOS";
          return (
            <div className="flex items-center justify-end gap-1.5 h-full font-mono text-xs pr-3">
              <span className={isShortage ? "text-amber-400 font-bold" : "text-emerald-400 font-bold"}>
                {avail}
              </span>
              <span className="text-[10px] text-zinc-400 font-normal">{unit}</span>
              {isShortage && (
                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-950/60 text-amber-400 border border-amber-800/40">
                  Short {req - avail}
                </span>
              )}
            </div>
          );
        },
      },
      // 10. REMARK
      {
        headerName: "REMARK",
        field: "remarks",
        minWidth: 140,
        flex: 1,
        cellClass: "text-zinc-400 text-xs truncate flex items-center",
        valueFormatter: (params) => params.value || "—",
      },
      // 11. ITEM APPROVAL
      {
        headerName: "ITEM APPROVAL",
        field: "status",
        width: 175,
        headerClass: "text-center",
        cellRenderer: (params: any) => {
          const item = params.data;
          if (!item) return null;
          const status = item.status || "Pending";
          const isLocked = !isDrawingApproved || currentBom?.status === "Approved";

          return (
            <div className="flex items-center justify-center gap-1.5 h-full py-1">
              <select
                disabled={isLocked}
                value={status}
                onChange={(e) => {
                  e.stopPropagation();
                  handleItemStatusChange(item, e.target.value);
                }}
                onClick={(e) => e.stopPropagation()}
                className={`text-[11px] font-bold px-2 py-1 rounded-lg border focus:outline-none transition-colors cursor-pointer disabled:cursor-not-allowed ${
                  status === "Approved"
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                    : status === "In Preparation"
                    ? "bg-blue-500/20 text-blue-300 border-blue-500/40"
                    : status === "Rejected"
                    ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
                    : "bg-amber-500/20 text-amber-300 border-amber-500/40"
                }`}
                title="Change item approval status (Logs automatically recorded)"
              >
                <option value="Pending" className="bg-zinc-900 text-amber-300">⏳ Pending</option>
                <option value="In Preparation" className="bg-zinc-900 text-blue-300">⚙️ In Preparation</option>
                <option value="Approved" className="bg-zinc-900 text-emerald-300">✓ Approved</option>
                <option value="Rejected" className="bg-zinc-900 text-rose-300">✕ Rejected</option>
              </select>

              {status !== "Approved" && !isLocked && (
                <button
                  type="button"
                  title="Quick Approve this item"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleItemStatusChange(item, "Approved");
                  }}
                  className="p-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-400 hover:text-white border border-emerald-500/40 transition-colors shadow-sm cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        },
      },
      // 12. ACTIONS
      {
        headerName: "ACTIONS",
        width: 85,
        pinned: "right",
        cellClass: "flex items-center justify-center overflow-visible",
        headerClass: "text-center",
        sortable: false,
        filter: false,
        cellRenderer: (params: any) => {
          const idx = params.node?.rowIndex;
          const item = params.data;
          const disabled = !isDrawingApproved || currentBom?.status === "Completed" || currentBom?.status === "Approved";
          return (
            <ItemActionCell
              item={item}
              viewIndex={idx ?? 0}
              disabled={disabled}
              onEdit={handleOpenEditItem}
              onDelete={handleOpenDeleteConfirm}
              onLogs={handleOpenItemLogs}
            />
          );
        },
      },
    ],
    [
      isDrawingApproved,
      currentBom?.status,
      selectedOrder,
      selectedDrawing,
      handleOpenEditItem,
      handleOpenDeleteConfirm,
      handleOpenItemLogs,
      handleTableAvailableStockChange,
      handleItemStatusChange,
    ]
  );

  // Save BOM to Backend
  const handleSaveBom = async () => {
    if (!selectedOrderId) return;
    if (!isDrawingApproved) {
      showToast("error", "BOM stage is locked until Drawing Status = Approved (BR-1)");
      return;
    }

    setSavingBom(true);
    try {
      const payloadItems = (currentBom?.items || []).map((it, idx) => ({
        item_number: idx + 1,
        part_number: it.part_number,
        component_description: it.component_description || it.description || "",
        description: it.component_description || it.description || "",
        material_id: it.material_id,
        grade: it.grade || "",
        size: it.size || "",
        required_quantity: Number(it.required_quantity) || 1,
        unit: it.unit || "NOS",
        available_stock: Number(it.available_stock) || 0,
        status: it.status || "Pending",
        remarks: it.remarks || "",
      }));

      let savedBom: BOM | null = null;
      if (currentBom?.id) {
        // Update existing BOM
        const res = await api.put(`/bom/${currentBom.id}`, {
          remarks: currentBom.remarks || "",
          items: payloadItems,
        });
        savedBom = res.data?.data;
      } else {
        const res = await api.post("/bom", {
          sales_order_id: selectedOrderId,
          remarks: currentBom?.remarks || "",
          items: payloadItems,
        });
        savedBom = res.data?.data;
      }

      if (savedBom) {
        const normalized = {
          ...savedBom,
          items: normalizeBomItems(savedBom.items || []),
        };
        setCurrentBom(normalized);
        if (typeof window !== "undefined") {
          localStorage.setItem(`crm_bom_${selectedOrderId}`, JSON.stringify(normalized));
        }
        recordItemLog({
          itemId: currentBom?.id || "bom-header",
          partNumber: currentBom?.bom_number,
          itemNumber: 0,
          itemLabel: `BOM #${currentBom?.bom_number || selectedOrder?.order_number || "Draft"}`,
          action: "UPDATED",
          details: `Saved BOM draft with ${payloadItems.length} items. Total shortages: ${payloadItems.filter((it: any) => (Number(it.required_quantity) - (Number(it.available_stock) || 0)) > 0).length}.`,
        });
        showToast("success", "BOM saved successfully!");
      }
    } catch (err: any) {
      const msg = err.response?.data?.error?.message || err.response?.data?.detail || "Failed to save BOM";
      showToast("error", msg);
    } finally {
      setSavingBom(false);
    }
  };

  // Run Real-time Store Stock Check (BR-5)
  const handleRunStoreCheck = async () => {
    if (!currentBom?.id) {
      // If not yet saved to backend, save first
      await handleSaveBom();
      return;
    }

    setCheckingStore(true);
    try {
      const res = await api.post(`/bom/${currentBom.id}/store-check`);
      const checkResult = res.data.data;
      if (checkResult?.items) {
        // Reload fresh BOM from backend
        await loadOrderBom(selectedOrderId);
        showToast(
          checkResult.has_shortage ? "info" : "success",
          checkResult.has_shortage
            ? `Store Check Complete: ${checkResult.shortage_items_count} shortages detected.`
            : "Store Check Complete: 100% Stock Available in Raw Material Warehouse."
        );
      }
    } catch (err: any) {
      const msg = err.response?.data?.error?.message || "Store stock check failed";
      showToast("error", msg);
    } finally {
      setCheckingStore(false);
    }
  };

  // Complete BOM & Send to Store (BR-6)
  const handleConfirmCompleteBOM = async () => {
    if (!currentBom?.id) {
      showToast("error", "Please save the BOM before completing.");
      return;
    }

    if (approvedItemsCount === 0) {
      showToast("error", "No line items are marked as Approved! Please approve items before routing to STORE.");
      return;
    }

    setCompletingBom(true);
    try {
      const res = await api.post(`/bom/${currentBom.id}/complete`);
      const normalized = {
        ...res.data.data,
        items: normalizeBomItems(res.data.data?.items || []),
      };
      setCurrentBom(normalized);
      if (typeof window !== "undefined") {
        localStorage.setItem(`crm_bom_${selectedOrderId}`, JSON.stringify(normalized));
      }
      setIsCompleteModalOpen(false);
      showToast("success", "BOM Completed! Order has been automatically sent to STORE for material allocation (SLA: 1 day).");
      // Refresh order list to reflect STORE_CHECK status
      loadInitialData();
    } catch (err: any) {
      const msg = err.response?.data?.error?.message || err.response?.data?.detail || "Failed to complete BOM";
      showToast("error", msg);
    } finally {
      setCompletingBom(false);
    }
  };

  // Formally Approve BOM (BR lifecycle: Pending -> In Preparation -> Completed -> Approved)
  const handleApproveBOM = async () => {
    if (!currentBom?.id) {
      showToast("error", "No saved BOM found to approve.");
      return;
    }

    setApprovingBom(true);
    try {
      const res = await api.post(`/bom/${currentBom.id}/approve`);
      const normalized = {
        ...res.data.data,
        items: normalizeBomItems(res.data.data?.items || []),
      };
      setCurrentBom(normalized);
      if (typeof window !== "undefined") {
        localStorage.setItem(`crm_bom_${selectedOrderId}`, JSON.stringify(normalized));
      }
      recordItemLog({
        itemId: currentBom.id,
        partNumber: currentBom.bom_number,
        itemNumber: 0,
        itemLabel: `BOM #${currentBom.bom_number}`,
        action: "UPDATED",
        details: "BOM formally APPROVED.",
      });
      showToast("success", "BOM approved successfully!");
      loadInitialData();
    } catch (err: any) {
      const msg = err.response?.data?.error?.message || err.response?.data?.detail || "Failed to approve BOM";
      showToast("error", msg);
    } finally {
      setApprovingBom(false);
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    if (!currentBom?.items || currentBom.items.length === 0) {
      showToast("info", "No items to export");
      return;
    }

    const headers = [
      "SR NO.",
      "SALES ORDER NO",
      "SO DATE",
      "DRAWING NUMBER",
      "ITEM NAME",
      "ITEM MOC",
      "PART NUMBER",
      "REQUIRED QTY",
      "STOCK AVAILABLE QTY",
      "REMARK",
    ];

    const rows = currentBom.items.map((it, idx) => {
      const mocText = [it.material_name, it.grade].filter(Boolean).join(" - ") || it.material_code || "";
      return [
        idx + 1,
        `"${selectedOrder?.order_number || ""}"`,
        `"${formatDate(selectedOrder?.order_date || selectedOrder?.created_at)}"`,
        `"${selectedDrawing?.drawing_number || ""}"`,
        `"${it.component_description || it.description || ""}"`,
        `"${mocText}"`,
        `"${it.part_number || ""}"`,
        it.required_quantity,
        it.available_stock || 0,
        `"${it.remarks || ""}"`,
      ];
    });

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${currentBom.bom_number}_Export.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("success", "BOM CSV Exported");
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl border backdrop-blur-md transition-all ${
            toastMessage.type === "success"
              ? "bg-emerald-950/90 border-emerald-500/40 text-emerald-200"
              : toastMessage.type === "error"
              ? "bg-rose-950/90 border-rose-500/40 text-rose-200"
              : "bg-blue-950/90 border-blue-500/40 text-blue-200"
          }`}
        >
          {toastMessage.type === "success" && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
          {toastMessage.type === "error" && <AlertTriangle className="w-5 h-5 text-rose-400" />}
          {toastMessage.type === "info" && <Info className="w-5 h-5 text-blue-400" />}
          <span className="text-xs font-semibold">{toastMessage.text}</span>
          <button onClick={() => setToastMessage(null)} className="ml-2 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header & Meta Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-zinc-100 flex items-center gap-2">
                Bill of Materials (BOM) Preparation
              </h1>
              <div className="flex items-center gap-2 mt-0.5 text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1 font-medium text-amber-300">
                  <Building2 className="w-3.5 h-3.5" /> Responsible: BOM Department
                </span>
                <span>•</span>
                <span>Trigger: Drawing Approved</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <Clock className="w-3.5 h-3.5" /> Department Allowed SLA: 1 Day
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleRunStoreCheck}
            disabled={checkingStore || !isDrawingApproved}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/60 text-zinc-200 text-xs font-semibold transition-colors disabled:opacity-40"
            title="Recalculate stock and shortages against active store ledger"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${checkingStore ? "animate-spin" : ""}`} />
            {checkingStore ? "Checking Stores..." : "Run Store Check"}
          </button>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/60 text-zinc-200 text-xs font-semibold transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-zinc-400" />
            Export CSV
          </button>

          <button
            onClick={handleOpenAllLogs}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/60 text-zinc-200 text-xs font-semibold transition-colors"
            title="View complete change history for this BOM"
          >
            <History className="w-3.5 h-3.5 text-blue-400" />
            Activity Logs
            {itemLogs.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-blue-500/20 text-blue-300 font-mono font-bold">
                {itemLogs.length}
              </span>
            )}
          </button>

          <button
            onClick={handleSaveBom}
            disabled={savingBom || !isDrawingApproved || currentBom?.status === "Completed" || currentBom?.status === "Approved"}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors shadow-lg shadow-violet-600/20 disabled:opacity-40"
          >
            {savingBom ? "Saving..." : "Save BOM Draft"}
          </button>

          <button
            onClick={() => setIsCompleteModalOpen(true)}
            disabled={
              completingBom ||
              !isDrawingApproved ||
              !currentBom?.items ||
              currentBom.items.length === 0 ||
              currentBom?.status === "Completed" ||
              currentBom?.status === "Approved"
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors shadow-lg shadow-emerald-600/25 disabled:opacity-40"
          >
            <CheckCircle2 className="w-4 h-4" />
            {currentBom?.status === "Approved"
              ? "BOM Approved"
              : currentBom?.status === "Completed"
              ? "BOM Completed (Sent to STORE)"
              : "Complete BOM & Send to STORE"}
          </button>

          {currentBom?.status === "Completed" && (
            <button
              onClick={handleApproveBOM}
              disabled={approvingBom}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-colors shadow-lg shadow-purple-600/25 disabled:opacity-40"
              title="Formally approve this completed BOM"
            >
              <ShieldCheck className="w-4 h-4 text-purple-200" />
              {approvingBom ? "Approving..." : "Approve BOM"}
            </button>
          )}
        </div>
      </div>

      {/* Active Sales Order Bar */}
      <div className="p-3.5 px-4 rounded-2xl bg-zinc-950/80 border border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            Active Sales Order
          </label>
          <select
            value={selectedOrderId}
            onChange={(e) => handleSelectOrder(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-700/70 text-zinc-100 text-xs font-semibold focus:outline-none focus:border-amber-500 min-w-[280px]"
          >
            {salesOrders.map((so) => (
              <option key={so.id} value={so.id}>
                {so.order_number} — {so.title}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400">
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 font-mono">
            <Calendar className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>SO Date:</span>
            <strong className="text-emerald-400 font-bold">{formatDate(selectedOrder?.order_date || selectedOrder?.created_at)}</strong>
          </span>
          <span>Customer: <strong className="text-zinc-200">{selectedOrder?.customer_name || "N/A"}</strong></span>
          <span>Qty: <strong className="text-zinc-200">{selectedOrder?.quantity || 1}</strong></span>
          {selectedDrawing?.drawing_number && (
            <span className="font-mono text-zinc-300">
              Drawing: <strong className="text-amber-400">{selectedDrawing.drawing_number}</strong> ({selectedDrawing.current_revision || "Rev A"})
            </span>
          )}
        </div>
      </div>

      {/* BOM Status & Lifecycle Stepper (Pending -> In Preparation -> Completed -> Approved) */}
      <div className="p-4 rounded-2xl bg-zinc-950/90 border border-zinc-800/80 shadow-xl space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800/60 pb-3">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-500">BOM Reference & SLA</span>
              <div className="flex items-center gap-2.5 mt-0.5">
                <span className="font-mono font-bold text-sm text-amber-400">
                  {currentBom?.bom_number || `BOM-${selectedOrder?.order_number || "NEW"}`}
                </span>
                <span className="text-zinc-600">•</span>
                <span className="text-xs text-zinc-400 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-emerald-400" />
                  Target SLA: <strong className="text-emerald-400">1 Day</strong> (BOM Department)
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-400 font-medium">BOM Status:</span>
            {(() => {
              const st = (currentBom?.status || "Pending").trim().toLowerCase();
              if (st === "approved") {
                return (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-500/15 border border-purple-500/30 text-purple-300 shadow-sm">
                    <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
                    Approved
                  </span>
                );
              }
              if (st === "completed") {
                return (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 shadow-sm">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    Completed (Sent to STORE)
                  </span>
                );
              }
              if (st === "in preparation") {
                return (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-500/15 border border-blue-500/30 text-blue-300 shadow-sm">
                    <Clock className="w-3.5 h-3.5 text-blue-400" />
                    In Preparation
                  </span>
                );
              }
              return (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 border border-amber-500/30 text-amber-300 shadow-sm">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                  Pending
                </span>
              );
            })()}
          </div>
        </div>

        {/* 4-Step Visual Stepper */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
          {(() => {
            const rawStatus = (currentBom?.status || "Pending").trim().toLowerCase();
            const steps = [
              {
                id: "Pending",
                label: "Pending",
                desc: "Task auto-created on Drawing Approval",
                active: rawStatus === "pending",
                done: rawStatus === "in preparation" || rawStatus === "completed" || rawStatus === "approved",
              },
              {
                id: "In Preparation",
                label: "In Preparation",
                desc: "Adding line items & store stock check",
                active: rawStatus === "in preparation",
                done: rawStatus === "completed" || rawStatus === "approved",
              },
              {
                id: "Completed",
                label: "Completed",
                desc: "Auto-routed to STORE for material allocation",
                active: rawStatus === "completed",
                done: rawStatus === "approved",
              },
              {
                id: "Approved",
                label: "Approved",
                desc: "Final engineering & planning sign-off",
                active: rawStatus === "approved",
                done: rawStatus === "approved",
              },
            ];

            return steps.map((s, idx) => {
              const isCurrent = s.active;
              const isPassed = s.done && !isCurrent;

              return (
                <div
                  key={s.id}
                  className={`p-3 rounded-xl border transition-all ${
                    isCurrent
                      ? "bg-amber-500/10 border-amber-500/40 text-amber-200 shadow-md ring-1 ring-amber-500/20"
                      : isPassed
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                      : "bg-zinc-900/40 border-zinc-800 text-zinc-500"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                      {isPassed ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <span
                          className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-mono font-bold ${
                            isCurrent
                              ? "bg-amber-500 text-zinc-950"
                              : "bg-zinc-800 text-zinc-400"
                          }`}
                        >
                          {idx + 1}
                        </span>
                      )}
                      {s.label}
                    </span>
                    {isCurrent && (
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-bold uppercase bg-amber-500/20 text-amber-300">
                        Current
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-400 leading-tight">{s.desc}</p>
                </div>
              );
            });
          })()}
        </div>
      </div>

      {/* BR-1: BUSINESS RULE ENFORCEMENT BANNER (ONLY IF LOCKED) */}
      {!isDrawingApproved && (
        <div className="p-4 rounded-2xl bg-rose-950/30 border border-rose-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg shadow-rose-950/30">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-300 flex-shrink-0 mt-0.5">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold text-rose-200">
                  BOM Stage is Locked (Drawing Status: {selectedDrawing?.status || "Pending / Missing"})
                </h3>
              </div>
              <p className="text-[11px] text-zinc-300 mt-0.5 max-w-2xl">
                BOM preparation is locked until Drawing Status = <strong>Approved</strong>. Line item modifications,
                saving, and routing to Store are disabled until the Design department completes drawing approval.
              </p>
              {approvedDrawings.filter((d) => d.sales_order_id !== selectedOrderId).length > 0 && (
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <span className="text-[11px] text-zinc-400 font-semibold">Orders with approved drawings:</span>
                  {approvedDrawings
                    .filter((d) => d.sales_order_id !== selectedOrderId)
                    .slice(0, 3)
                    .map((d) => {
                      const orderNo =
                        salesOrders.find((so) => so.id === d.sales_order_id)?.order_number ||
                        d.sales_order_number ||
                        d.drawing_number;
                      return (
                        <button
                          key={d.id}
                          onClick={() => d.sales_order_id && handleSelectOrder(d.sales_order_id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold transition-colors"
                        >
                          Switch to {orderNo} <ArrowRight className="w-3 h-3" />
                        </button>
                      );
                    })}
                </div>
              )}
              {drawings.length === 0 && !loading && salesOrders.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <span className="text-[11px] text-amber-300 font-semibold">
                    Drawings could not be loaded — the list may be incomplete.
                  </span>
                  <button
                    onClick={() => loadInitialData()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-[11px] font-bold transition-colors"
                  >
                    <RefreshCw className="w-3 h-3" /> Retry loading
                  </button>
                </div>
              )}
            </div>
          </div>
          <Link
            href="/design"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs whitespace-nowrap transition-colors shadow-md shadow-rose-600/30 self-start sm:self-center"
          >
            Review & Approve in Design <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* KPI Stat Metrics (4 Clean Metric Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-zinc-950/60 border border-zinc-800/80 shadow-md">
          <div className="text-[11px] text-zinc-400 uppercase tracking-wider font-semibold">Total Line Items</div>
          <div className="text-2xl font-bold text-zinc-100 mt-1">{totalItems}</div>
          <div className="text-[11px] text-zinc-500 mt-0.5">Components & raw materials</div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-950/60 border border-zinc-800/80 shadow-md">
          <div className="text-[11px] text-purple-400 uppercase tracking-wider font-semibold">Approved for Store</div>
          <div className="text-2xl font-bold text-purple-300 mt-1">
            {approvedItemsCount} <span className="text-xs text-zinc-500 font-normal">/ {totalItems}</span>
          </div>
          <div className="text-[11px] text-zinc-500 mt-0.5">
            {pendingItemsCount > 0 ? `${pendingItemsCount} pending approval` : "All items approved"}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-950/60 border border-zinc-800/80 shadow-md">
          <div className="text-[11px] text-emerald-400 uppercase tracking-wider font-semibold">Ready in Store</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">{availableItemsCount}</div>
          <div className="text-[11px] text-zinc-500 mt-0.5">Free stock covers required qty</div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-950/60 border border-zinc-800/80 shadow-md">
          <div className="text-[11px] text-rose-400 uppercase tracking-wider font-semibold">Warehouse Shortages</div>
          <div className="text-2xl font-bold text-rose-400 mt-1">{shortageItems.length}</div>
          <div className="text-[11px] text-zinc-500 mt-0.5">
            {shortageItems.length > 0 ? "Requires purchase requisition" : "No shortages"}
          </div>
        </div>
      </div>

      {/* BOM Items Table Section */}
      <div className="p-6 rounded-2xl bg-zinc-950/80 border border-zinc-800/80 space-y-4 shadow-xl">
        {/* Table Header Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
          <div>
            <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-amber-400" />
              Bill of Materials Line Items ({totalItems})
              {approvedItemsCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  {approvedItemsCount} Approved for STORE
                </span>
              )}
            </h3>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Approve line items individually or in bulk. Only approved items will be routed to STORE Department.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                placeholder="Search description, part #, grade..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-700/60 text-zinc-200 text-xs focus:outline-none focus:border-amber-500 w-52"
              />
            </div>

            {/* Filter Toggle */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-700/60 text-zinc-200 text-xs focus:outline-none focus:border-amber-500 font-medium"
            >
              <option value="ALL">All Items ({totalItems})</option>
              <option value="APPROVED">✓ Approved Only ({approvedItemsCount})</option>
              <option value="PENDING_APPROVAL">⏳ Pending Approval ({pendingItemsCount})</option>
              <option value="SHORTAGE">⚠️ Shortages Only ({shortageItems.length})</option>
              <option value="AVAILABLE">📦 Available Only ({availableItemsCount})</option>
            </select>

            {/* Bulk Approve All Items Button */}
            {totalItems > 0 && pendingItemsCount > 0 && (
              <button
                type="button"
                onClick={handleOpenBulkApproveModal}
                disabled={!isDrawingApproved || currentBom?.status === "Approved"}
                title="Approve all pending line items for Store routing"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600/20 hover:bg-purple-600 text-purple-300 hover:text-white border border-purple-500/40 text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Check className="w-3.5 h-3.5" /> Approve All ({pendingItemsCount})
              </button>
            )}

            {/* Add Line Item Button */}
            <button
              onClick={handleOpenAddItem}
              disabled={!isDrawingApproved || currentBom?.status === "Completed" || currentBom?.status === "Approved"}
              title={
                !isDrawingApproved
                  ? `Locked — select a sales order with an approved drawing${selectedOrder ? ` (currently: ${selectedOrder.order_number})` : ""}`
                  : currentBom?.status === "Completed" || currentBom?.status === "Approved"
                    ? "BOM is finalized — no further edits allowed"
                    : "Add a new line item"
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white font-bold text-xs transition-colors shadow-md shadow-amber-600/25 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Line Item
            </button>
            {!isDrawingApproved && (
              <span className="text-[11px] text-rose-400 font-medium">
                Locked — needs an approved drawing
                {selectedOrder ? ` for ${selectedOrder.order_number}` : ""}. See the banner above to switch orders.
              </span>
            )}
          </div>
        </div>

        {/* AG-GRID Container */}
        <div className="w-full h-[520px] rounded-2xl overflow-hidden border border-zinc-800/90 bg-zinc-950 shadow-2xl">
          <AgGridReact<BOMItem>
            rowData={filteredItems}
            columnDefs={columnDefs}
            theme={pitchBlackAgTheme}
            defaultColDef={defaultColDef}
            pagination={true}
            paginationPageSize={10}
            paginationPageSizeSelector={[10, 25, 50, 100]}
            rowSelection="single"
            animateRows={true}
          />
        </div>
      </div>

      {/* ADD / EDIT LINE ITEM DRAWER (right slide-over with cross button) */}
      <Drawer
        isOpen={isItemModalOpen}
        onClose={() => setIsItemModalOpen(false)}
        title={editingItemIndex !== null ? `Edit BOM Item #${formItem.item_number}` : "Add BOM Line Item"}
        description={
          editingItemIndex !== null
            ? "Update component specification and quantities"
            : `New component for ${selectedOrder?.order_number || "sales order"}`
        }
        icon={editingItemIndex !== null ? Edit3 : Plus}
        maxWidth="lg"
        footer={
          <>
            <button
              onClick={() => setIsItemModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 font-semibold text-xs"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveItemModal}
              disabled={savingItemModal}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white font-bold text-xs transition-colors shadow-md shadow-amber-600/30 flex items-center gap-2"
            >
              {savingItemModal ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Saving...
                </>
              ) : editingItemIndex !== null ? (
                "Update Line Item"
              ) : (
                "Add to BOM"
              )}
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          {/* Component & Part */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-zinc-400 font-semibold block mb-1">
                Component Description <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Shell Plate, Nozzle Flange"
                value={formItem.component_description || ""}
                onChange={(e) => setFormItem({ ...formItem, component_description: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700/70 text-zinc-100 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="text-zinc-400 font-semibold block mb-1">Part Number</label>
              <input
                type="text"
                placeholder="e.g. PRT-CYL-01"
                value={formItem.part_number || ""}
                onChange={(e) => setFormItem({ ...formItem, part_number: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700/70 text-zinc-100 focus:outline-none focus:border-amber-500 font-mono"
              />
            </div>
          </div>

          {/* Master Material Dropdown (BR-4) — table items hidden, only remaining shown */}
          <div>
            <label className="text-zinc-400 font-semibold block mb-1">
              Material (From Master) <span className="text-rose-400">*</span>
              <span className="ml-2 text-[10px] font-normal text-zinc-500">
                ({availableMasterMaterials.length} available
                {usedMaterialIds.size > 0 ? `, ${usedMaterialIds.size} already in table — hidden` : ""})
              </span>
            </label>
            <div className="relative mb-2">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                placeholder="Search material by code, name, grade, size..."
                value={materialSearch}
                onChange={(e) => setMaterialSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700/70 text-zinc-100 text-xs placeholder-zinc-500 focus:outline-none focus:border-amber-500"
              />
            </div>
            <select
              value={formItem.material_id || ""}
              onChange={(e) => handleMaterialSelect(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700/70 text-zinc-100 focus:outline-none focus:border-amber-500"
            >
              <option value="">-- Select Master Material --</option>
              {filteredAvailableMaterials.map((mat) => (
                <option key={mat.id} value={mat.id}>
                  {mat.code} — {mat.name} {mat.grade ? `(${mat.grade})` : ""}
                </option>
              ))}
            </select>
            {filteredAvailableMaterials.length === 0 && availableMasterMaterials.length > 0 && (
              <p className="mt-1 text-[11px] text-amber-400">
                No materials match "{materialSearch}". Clear the search to see all {availableMasterMaterials.length} available materials.
              </p>
            )}
            {availableMasterMaterials.length === 0 && masterMaterials.length > 0 && (
              <p className="mt-1 text-[11px] text-amber-400">
                All master materials are already added in the table. Delete an item from the table to make it available again.
              </p>
            )}
          </div>

          {/* Master Grade & Size (BR-4) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-zinc-400 font-semibold block mb-1">Material Grade</label>
              <select
                value={formItem.grade || ""}
                onChange={(e) => setFormItem({ ...formItem, grade: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700/70 text-zinc-100 focus:outline-none focus:border-amber-500"
              >
                <option value="">-- Select Grade --</option>
                {masterGrades.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-zinc-400 font-semibold block mb-1">Size / Dimension</label>
              <select
                value={formItem.size || ""}
                onChange={(e) => setFormItem({ ...formItem, size: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700/70 text-zinc-100 focus:outline-none focus:border-amber-500"
              >
                <option value="">-- Select Size --</option>
                {masterSizes.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quantities & Unit (BR-5) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-zinc-400 font-semibold block mb-1">
                Required Quantity <span className="text-rose-400">*</span>
              </label>
              <input
                type="number"
                min="0.1"
                step="any"
                value={formItem.required_quantity || 1}
                onChange={(e) => handleQuantityChange(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700/70 text-zinc-100 focus:outline-none focus:border-amber-500 font-bold"
              />
            </div>

            <div>
              <label className="text-zinc-400 font-semibold block mb-1">Unit</label>
              <select
                value={formItem.unit || "NOS"}
                onChange={(e) => setFormItem({ ...formItem, unit: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700/70 text-zinc-100 focus:outline-none focus:border-amber-500"
              >
                {masterUnits.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-zinc-400 font-semibold block mb-1">Available Store Stock</label>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="Enter stock on hand..."
                value={formItem.available_stock ?? 0}
                onChange={(e) => handleAvailableStockChange(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700/70 text-zinc-100 focus:outline-none focus:border-amber-500 font-mono"
              />
            </div>
          </div>

          {/* Shortage Preview Card */}
          <div
            className={`p-3 rounded-xl border flex items-center justify-between ${
              (formItem.shortage || 0) > 0
                ? "bg-rose-950/20 border-rose-500/30 text-rose-300"
                : "bg-emerald-950/20 border-emerald-500/30 text-emerald-300"
            }`}
          >
            <div className="flex items-center gap-2">
              {(formItem.shortage || 0) > 0 ? (
                <AlertTriangle className="w-4 h-4 text-rose-400" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              )}
              <span className="font-semibold">
                {(formItem.shortage || 0) > 0 ? "Shortage Anticipated:" : "Stock Status:"}
              </span>
            </div>
            <div className="font-mono font-bold text-sm">
              {(formItem.shortage || 0) > 0
                ? `${formItem.shortage} ${formItem.unit || "NOS"} Shortage`
                : "100% In Stock"}
            </div>
          </div>

          {/* Item Approval Status */}
          <div>
            <label className="text-zinc-400 font-semibold block mb-1">Item Approval Status</label>
            <select
              value={formItem.status || "Pending"}
              onChange={(e) => setFormItem({ ...formItem, status: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700/70 text-zinc-100 focus:outline-none focus:border-amber-500 font-semibold"
            >
              <option value="Pending">⏳ Pending Approval</option>
              <option value="In Preparation">⚙️ In Preparation</option>
              <option value="Approved">✓ Approved (Ready to Route to STORE)</option>
              <option value="Rejected">✕ Rejected</option>
            </select>
          </div>

          {/* Remarks */}
          <div>
            <label className="text-zinc-400 font-semibold block mb-1">Remarks / Technical Specifications</label>
            <textarea
              rows={2}
              placeholder="e.g. Normalized heat treatment, Ultrasonic tested"
              value={formItem.remarks || ""}
              onChange={(e) => setFormItem({ ...formItem, remarks: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700/70 text-zinc-100 focus:outline-none focus:border-amber-500"
            />
          </div>

        </div>
      </Drawer>

      {/* DELETE LINE ITEM CONFIRMATION POPUP */}
      <Modal
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Delete Line Item"
        description="This action removes the item from the BOM table"
        maxWidth="md"
      >
        <div className="space-y-4 text-xs">
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300">
            <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-white">
                Delete {deleteTarget ? itemLabelFor(deleteTarget.item) : "this item"}?
              </p>
              {deleteTarget && (
                <>
                  <p className="text-zinc-400">
                    Material: <span className="text-zinc-200 font-semibold">{deleteTarget.item.material_name || "—"}</span>
                    {deleteTarget.item.material_code && (
                      <span className="font-mono text-zinc-500"> ({deleteTarget.item.material_code})</span>
                    )}
                  </p>
                  <p className="text-zinc-400">
                    Quantity: <span className="text-zinc-200 font-mono font-semibold">{deleteTarget.item.required_quantity} {deleteTarget.item.unit || "NOS"}</span>
                  </p>
                </>
              )}
              <p className="text-zinc-500">The item will return to the material dropdown after deletion.</p>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 font-semibold text-xs"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmDelete}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-colors shadow-md shadow-rose-600/30 flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete Item
            </button>
          </div>
        </div>
      </Modal>

      {/* LINE ITEM & BOM ACTIVITY LOGS (with date and time) */}
      <Modal
        isOpen={isLogsModalOpen}
        onClose={() => {
          setIsLogsModalOpen(false);
          setLogsTarget(null);
        }}
        title={
          logsTarget && selectedLogView === "ITEM"
            ? `Activity Logs — ${logsTarget.part_number || `Item #${logsTarget.item_number}`}`
            : `BOM Activity Logs — ${currentBom?.bom_number || selectedOrder?.order_number || "All Operations"}`
        }
        description={
          logsTarget && selectedLogView === "ITEM"
            ? itemLabelFor(logsTarget)
            : "Complete audit history of line items added, updated, stock adjusted, and deleted."
        }
        maxWidth="lg"
      >
        <div className="space-y-3 text-xs">
          {/* Tab Filter Switcher */}
          <div className="flex items-center gap-2 pb-2 border-b border-zinc-800">
            {logsTarget && (
              <button
                type="button"
                onClick={() => setSelectedLogView("ITEM")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                  selectedLogView === "ITEM"
                    ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                    : "bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800"
                }`}
              >
                <Tag className="w-3.5 h-3.5" />
                This Item ({getDisplayLogsForTarget(logsTarget, itemLogs).length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedLogView("ALL")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                selectedLogView === "ALL" || !logsTarget
                  ? "bg-blue-500/20 text-blue-300 border border-blue-500/40"
                  : "bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              All BOM Activity ({itemLogs.length})
            </button>
          </div>

          {/* Logs List */}
          <div className="max-h-[60vh] overflow-y-auto space-y-2 pr-1">
            {displayedLogs.length === 0 ? (
              <div className="p-8 text-center rounded-xl bg-zinc-900/50 border border-zinc-800">
                <History className="w-8 h-8 text-zinc-600 mx-auto mb-2" />
                <p className="font-semibold text-zinc-300">No activity recorded yet.</p>
                <p className="text-[11px] text-zinc-500 mt-1">
                  Add, update, stock adjustment, and delete actions will appear here with exact timestamp.
                </p>
              </div>
            ) : (
              displayedLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-xl bg-zinc-900/80 border border-zinc-800/80 hover:border-zinc-700 transition-all space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                        log.action === "ADDED"
                          ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                          : log.action === "UPDATED"
                            ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                            : "bg-rose-500/15 text-rose-300 border-rose-500/30"
                      }`}
                    >
                      {log.action}
                    </span>
                    <span className="text-[11px] font-mono text-zinc-400 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-zinc-500" />
                      {formatDateTime(log.at)}
                    </span>
                  </div>
                  <p className="font-semibold text-zinc-200">{log.itemLabel}</p>
                  <p className="text-[11px] text-zinc-400 font-mono bg-zinc-950/40 p-2 rounded-lg border border-zinc-800/50">
                    {log.details}
                  </p>
                  {log.reason && (
                    <div className="flex items-start gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200">
                      <span className="font-bold text-[10px] uppercase tracking-wider text-amber-400">
                        Reason:
                      </span>
                      <span className="italic font-medium">{log.reason}</span>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="pt-2 border-t border-zinc-800 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setIsLogsModalOpen(false);
                setLogsTarget(null);
              }}
              className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 font-semibold text-xs cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>

      {/* MANDATORY APPROVAL / REJECTION REASON MODAL */}
      <Modal
        isOpen={statusDecisionTarget !== null}
        onClose={() => setStatusDecisionTarget(null)}
        title={
          statusDecisionTarget?.targetStatus === "Approved"
            ? "Approve Line Item (Reason Required)"
            : "Reject Line Item (Reason Required)"
        }
        description="A mandatory justification is required and will be permanently recorded in the activity audit logs."
        maxWidth="md"
      >
        <div className="space-y-4 text-xs">
          {statusDecisionTarget && (
            <div
              className={`p-3.5 rounded-xl border space-y-1.5 ${
                statusDecisionTarget.targetStatus === "Approved"
                  ? "bg-emerald-950/20 border-emerald-500/30 text-emerald-300"
                  : "bg-rose-950/20 border-rose-500/30 text-rose-300"
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-white">
                {statusDecisionTarget.targetStatus === "Approved" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                )}
                <span>
                  {statusDecisionTarget.targetStatus === "Approved" ? "Approving" : "Rejecting"}{" "}
                  {itemLabelFor(statusDecisionTarget.item)}
                </span>
              </div>
              <div className="text-[11px] text-zinc-300 space-y-0.5 pt-1">
                <p>
                  Quantity: <strong className="font-mono text-zinc-100">{statusDecisionTarget.item.required_quantity} {statusDecisionTarget.item.unit || "NOS"}</strong>
                  {statusDecisionTarget.item.grade ? ` • Grade: ${statusDecisionTarget.item.grade}` : ""}
                  {statusDecisionTarget.item.size ? ` • Size: ${statusDecisionTarget.item.size}` : ""}
                </p>
                <p>
                  Store Stock: <strong className="font-mono text-zinc-100">{statusDecisionTarget.item.available_stock || 0}</strong> •
                  Shortage: <strong className="font-mono text-zinc-100">{statusDecisionTarget.item.shortage || 0}</strong>
                </p>
              </div>
            </div>
          )}

          <div>
            <label className="text-zinc-200 font-bold block mb-1">
              Reason / Justification <span className="text-rose-400">*</span>
            </label>
            <textarea
              rows={3}
              autoFocus
              value={statusDecisionReason}
              onChange={(e) => {
                setStatusDecisionReason(e.target.value);
                if (statusDecisionError) setStatusDecisionError("");
              }}
              placeholder={
                statusDecisionTarget?.targetStatus === "Approved"
                  ? "e.g. Dimensions and raw material grade verified against drawing Rev B. Ready for store allocation."
                  : "e.g. Material grade mismatch; 316L required instead of 304."
              }
              className={`w-full px-3 py-2 rounded-xl bg-zinc-900 border text-zinc-100 text-xs focus:outline-none ${
                statusDecisionError ? "border-rose-500 focus:border-rose-400" : "border-zinc-700/80 focus:border-amber-500"
              }`}
            />
            {statusDecisionError && (
              <p className="text-rose-400 text-[11px] mt-1 font-semibold flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> {statusDecisionError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-800">
            <button
              type="button"
              onClick={() => setStatusDecisionTarget(null)}
              className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 font-semibold text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmStatusDecision}
              className={`px-4 py-2 rounded-xl text-white font-bold text-xs transition-colors shadow-md flex items-center gap-1.5 cursor-pointer ${
                statusDecisionTarget?.targetStatus === "Approved"
                  ? "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/30"
                  : "bg-rose-600 hover:bg-rose-500 shadow-rose-600/30"
              }`}
            >
              {statusDecisionTarget?.targetStatus === "Approved" ? (
                <>
                  <Check className="w-3.5 h-3.5" /> Confirm Approval
                </>
              ) : (
                <>
                  <X className="w-3.5 h-3.5" /> Confirm Rejection
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>

      {/* BULK APPROVE MANDATORY REASON MODAL */}
      <Modal
        isOpen={bulkApproveModalOpen}
        onClose={() => setBulkApproveModalOpen(false)}
        title={`Bulk Approve Line Items (${pendingItemsCount} Items)`}
        description="A mandatory justification is required to approve all remaining items and will be permanently recorded in the audit logs."
        maxWidth="md"
      >
        <div className="space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-purple-950/20 border border-purple-500/30 text-purple-200 space-y-1">
            <p className="font-bold text-white flex items-center gap-1.5">
              <Check className="w-4 h-4 text-purple-400" /> Approve All {pendingItemsCount} Remaining Items
            </p>
            <p className="text-[11px] text-zinc-400">
              All line items currently marked as Pending or In Preparation will be updated to <strong>Approved</strong> and authorized for STORE routing.
            </p>
          </div>

          <div>
            <label className="text-zinc-200 font-bold block mb-1">
              Bulk Approval Justification <span className="text-rose-400">*</span>
            </label>
            <textarea
              rows={3}
              autoFocus
              value={bulkApproveReason}
              onChange={(e) => {
                setBulkApproveReason(e.target.value);
                if (bulkApproveError) setBulkApproveError("");
              }}
              placeholder="e.g. All assembly raw materials reviewed and verified against customer-approved CAD drawing."
              className={`w-full px-3 py-2 rounded-xl bg-zinc-900 border text-zinc-100 text-xs focus:outline-none ${
                bulkApproveError ? "border-rose-500 focus:border-rose-400" : "border-zinc-700/80 focus:border-purple-500"
              }`}
            />
            {bulkApproveError && (
              <p className="text-rose-400 text-[11px] mt-1 font-semibold flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> {bulkApproveError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-800">
            <button
              type="button"
              onClick={() => setBulkApproveModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 font-semibold text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmBulkApprove}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition-colors shadow-md shadow-purple-600/30 flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" /> Confirm Bulk Approval
            </button>
          </div>
        </div>
      </Modal>

      {/* COMPLETE BOM & SEND TO STORE MODAL (BR-6) */}
      <Modal
        isOpen={isCompleteModalOpen}
        onClose={() => setIsCompleteModalOpen(false)}
        title="Complete BOM & Route to STORE Department"
      >
        <div className="space-y-4 text-xs text-zinc-300">
          <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400">BOM Number:</span>
              <span className="font-mono font-bold text-amber-400">{currentBom?.bom_number}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400">Sales Order:</span>
              <span className="font-semibold text-zinc-100">{selectedOrder?.order_number}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400">Approved Drawing:</span>
              <span className="font-mono text-emerald-400">{selectedDrawing?.drawing_number}</span>
            </div>
            <div className="flex items-center justify-between text-xs pt-2 border-t border-zinc-800">
              <span className="text-zinc-400">Total Line Items:</span>
              <span className="font-bold text-zinc-100">{totalItems} Items</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400">Approved for STORE:</span>
              <span className="font-bold text-emerald-400">{approvedItemsCount} of {totalItems} Items</span>
            </div>
            {pendingItemsCount > 0 && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-amber-400">Pending Approval:</span>
                <span className="font-bold text-amber-400">{pendingItemsCount} Items (Will not be routed)</span>
              </div>
            )}
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400">Stock Availability:</span>
              <span className={shortageItems.length > 0 ? "text-rose-400 font-bold" : "text-emerald-400 font-bold"}>
                {shortageItems.length > 0
                  ? `${shortageItems.length} Shortages Detected`
                  : "100% Stock Available"}
              </span>
            </div>
          </div>

          {/* List of Approved items going to store */}
          <div className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-zinc-200">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <Check className="w-3.5 h-3.5" /> Items to Route to STORE ({approvedItemsCount})
              </span>
              {pendingItemsCount > 0 && (
                <button
                  type="button"
                  onClick={handleOpenBulkApproveModal}
                  className="text-[11px] font-bold text-amber-400 hover:text-amber-300 underline cursor-pointer"
                >
                  Approve Remaining ({pendingItemsCount})
                </button>
              )}
            </div>
            <div className="max-h-36 overflow-y-auto space-y-1 pr-1 font-mono text-[11px]">
              {approvedItems.length === 0 ? (
                <div className="text-rose-400 italic py-1">
                  ⚠️ No items are marked "Approved" yet. Only approved items will be received by Store!
                </div>
              ) : (
                approvedItems.map((item, idx) => (
                  <div key={item.id || idx} className="flex items-center justify-between py-1 px-2 rounded bg-zinc-950/60 border border-zinc-800/60 text-zinc-300">
                    <span className="truncate max-w-[220px]">#{item.item_number} {item.part_number || item.material_name}</span>
                    <span className="text-emerald-400 font-bold">{item.required_quantity} {item.unit || "NOS"}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Workflow Explanation */}
          <div className="p-3.5 rounded-xl bg-blue-950/30 border border-blue-500/30 text-blue-200 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-xs text-blue-300">
              <Boxes className="w-4 h-4" /> Store Hand-off Details (BR-6)
            </div>
            <p className="text-[11px] leading-relaxed">
              Completing this BOM will mark the BOM task <strong>Completed</strong> and automatically route <strong>only the {approvedItemsCount} approved line items</strong> to the <strong>STORE Department</strong> for Material Allocation (1-day SLA target date).
            </p>
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-800">
            <button
              onClick={() => setIsCompleteModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 font-semibold"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmCompleteBOM}
              disabled={completingBom}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-colors shadow-lg shadow-emerald-600/30 flex items-center gap-2"
            >
              {completingBom ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Routing to Store...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" /> Confirm & Send to STORE
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
