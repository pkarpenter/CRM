"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Truck,
  Plus,
  ShoppingCart,
  FileText,
  IndianRupee,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Search,
  Filter,
  RefreshCw,
  Send,
  ArrowDownLeft,
  XCircle,
  Eye,
  Pencil,
  Trash2,
  Building2,
  Calendar,
  Layers,
  History,
  Check,
  ChevronRight,
  Receipt,
  Boxes,
  ShieldCheck,
  Info,
  MoreVertical,
  ArrowRight,
  X,
  ExternalLink,
  Package,
} from "lucide-react";
import { AgGridReact } from "ag-grid-react";
import {
  AllCommunityModule,
  ModuleRegistry,
  ColDef,
  GridReadyEvent,
  themeQuartz,
  colorSchemeDark,
} from "ag-grid-community";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Drawer } from "@/components/ui/Drawer";
import { api } from "@/lib/api";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import {
  MaterialShortageItem,
  PurchaseDashboardSummary,
  PurchaseOrder,
  PurchaseRequirement,
  PurchaseStatus,
  SupplierQuotation,
  AuditLog,
} from "@/types";

// Register AG Grid Community Modules
ModuleRegistry.registerModules([AllCommunityModule]);

// AG Grid custom Pitch-Black theme with Amber accent for Purchase Department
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
  rowHeight: 54,
  headerHeight: 44,
});

// The 10 Purchase Statuses per Module 5 Specification
const PURCHASE_STATUSES: PurchaseStatus[] = [
  "Purchase Required",
  "RFQ Sent",
  "Quotation Received",
  "PO Pending",
  "PO Released",
  "Material In Transit",
  "Material Received",
  "QC/Inspection Pending",
  "Accepted",
  "Rejected",
];

// Helper to format dates safely
function safeDate(d?: string | null): string {
  if (!d) return "—";
  try {
    return formatDate(d);
  } catch {
    return String(d).split("T")[0] || "—";
  }
}

// -------------------------------------------------------------
// Action Dropdown Menu Components (3-Dots on AG-Grid rows)
// -------------------------------------------------------------

function ShortageActionDropdownCell({
  item,
  onView,
  onStatus,
  onInward,
  onReject,
  onEdit,
  onLogs,
  onDelete,
}: {
  item: MaterialShortageItem;
  onView: (it: MaterialShortageItem) => void;
  onStatus: (it: MaterialShortageItem) => void;
  onInward: (it: MaterialShortageItem) => void;
  onReject: (it: MaterialShortageItem) => void;
  onEdit: (it: MaterialShortageItem) => void;
  onLogs: (it: MaterialShortageItem) => void;
  onDelete: (it: MaterialShortageItem) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, right: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const approxHeight = 310;
      const spaceBelow = window.innerHeight - rect.bottom;
      const top = spaceBelow < approxHeight ? Math.max(10, rect.top - approxHeight) : rect.bottom + 6;
      setMenuPos({
        top,
        right: Math.max(10, window.innerWidth - rect.right),
      });
    }
    setIsOpen(!isOpen);
  };

  useEffect(() => {
    function handleScroll() {
      if (isOpen) setIsOpen(false);
    }
    if (isOpen) {
      window.addEventListener("scroll", handleScroll, true);
      window.addEventListener("resize", handleScroll);
    }
    return () => {
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", handleScroll);
    };
  }, [isOpen]);

  if (!item) return null;

  return (
    <div className="flex items-center justify-center w-full h-full">
      {/* Single 3-Dots More Actions Button */}
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        title="More Actions"
        className={`inline-flex items-center justify-center p-1.5 rounded-lg border transition-colors cursor-pointer ${
          isOpen
            ? "bg-amber-600 border-amber-500 text-white shadow-md shadow-amber-600/30"
            : "bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-zinc-300 hover:text-white"
        }`}
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {/* 3-Dots Portal Dropdown Menu */}
      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[9998]"
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(false);
            }}
          >
            <div
              className="fixed w-56 bg-zinc-900/95 backdrop-blur-md border border-zinc-700/80 rounded-xl shadow-2xl p-1.5 z-[9999] animate-in fade-in zoom-in-95"
              style={{ top: `${menuPos.top}px`, right: `${menuPos.right}px` }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                  onView(item);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-zinc-200 hover:bg-zinc-800 hover:text-white transition-colors text-left cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-sky-400" />
                <span>View Shortage Details</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                  onStatus(item);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-amber-400 hover:bg-amber-950/40 transition-colors text-left cursor-pointer font-medium"
              >
                <ChevronRight className="w-3.5 h-3.5 text-amber-400" />
                <span>Update Status (10-Stage)</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                  onInward(item);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-emerald-400 hover:bg-emerald-950/40 transition-colors text-left cursor-pointer font-medium"
              >
                <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-400" />
                <span>Process Inward to Store</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                  onReject(item);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-rose-400 hover:bg-rose-950/40 transition-colors text-left cursor-pointer font-medium"
              >
                <XCircle className="w-3.5 h-3.5 text-rose-400" />
                <span>Reject Material (Auto-Reopen)</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                  onEdit(item);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-blue-400 hover:bg-blue-950/40 transition-colors text-left cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5 text-blue-400" />
                <span>Edit Item Details</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                  onLogs(item);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-indigo-400 hover:bg-indigo-950/40 transition-colors text-left cursor-pointer"
              >
                <History className="w-3.5 h-3.5 text-indigo-400" />
                <span>Audit Logs & History</span>
              </button>

              <div className="my-1 border-t border-zinc-800" />

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                  onDelete(item);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-rose-400 hover:bg-rose-950/40 transition-colors text-left font-medium cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span>Delete Item</span>
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

function POActionDropdownCell({
  order,
  onView,
  onRelease,
  onInward,
  onEdit,
  onLogs,
  onDelete,
}: {
  order: PurchaseOrder;
  onView: (o: PurchaseOrder) => void;
  onRelease: (o: PurchaseOrder) => void;
  onInward: (o: PurchaseOrder) => void;
  onEdit: (o: PurchaseOrder) => void;
  onLogs: (o: PurchaseOrder) => void;
  onDelete: (o: PurchaseOrder) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, right: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setMenuPos({
        top: rect.bottom + 6,
        right: window.innerWidth - rect.right,
      });
    }
    setIsOpen(!isOpen);
  };

  useEffect(() => {
    function handleScroll() {
      if (isOpen) setIsOpen(false);
    }
    if (isOpen) {
      window.addEventListener("scroll", handleScroll, true);
      window.addEventListener("resize", handleScroll);
    }
    return () => {
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", handleScroll);
    };
  }, [isOpen]);

  if (!order) return null;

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
              className="fixed w-48 bg-zinc-900/95 backdrop-blur-md border border-zinc-700/80 rounded-xl shadow-2xl p-1.5 z-[10000] animate-in fade-in zoom-in-95"
              style={{ top: `${menuPos.top}px`, right: `${menuPos.right}px` }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                  onView(order);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-zinc-200 hover:bg-zinc-800 hover:text-white transition-colors text-left cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-zinc-400" />
                <span>View PO Details</span>
              </button>

              {order.status === "PO_PENDING" ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsOpen(false);
                    onRelease(order);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-emerald-400 hover:bg-emerald-950/40 hover:text-emerald-300 transition-colors text-left cursor-pointer font-medium"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Release PO</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsOpen(false);
                    onInward(order);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-emerald-400 hover:bg-emerald-950/40 hover:text-emerald-300 transition-colors text-left cursor-pointer font-medium"
                >
                  <ArrowDownLeft className="w-3.5 h-3.5" />
                  <span>Inward (GRN)</span>
                </button>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                  onEdit(order);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-amber-400 hover:bg-amber-950/40 hover:text-amber-300 transition-colors text-left cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit PO</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                  onLogs(order);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-indigo-400 hover:bg-indigo-950/40 hover:text-indigo-300 transition-colors text-left cursor-pointer"
              >
                <History className="w-3.5 h-3.5" />
                <span>Audit Logs</span>
              </button>

              <div className="my-1 border-t border-zinc-800" />

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                  onDelete(order);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-rose-400 hover:bg-rose-950/40 hover:text-rose-300 transition-colors text-left font-medium cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete PO</span>
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

function PRActionDropdownCell({
  pr,
  onView,
  onEdit,
  onLogs,
  onDelete,
}: {
  pr: PurchaseRequirement;
  onView: (p: PurchaseRequirement) => void;
  onEdit: (p: PurchaseRequirement) => void;
  onLogs: (p: PurchaseRequirement) => void;
  onDelete: (p: PurchaseRequirement) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, right: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const approxHeight = 200;
      const spaceBelow = window.innerHeight - rect.bottom;
      const top = spaceBelow < approxHeight ? Math.max(10, rect.top - approxHeight) : rect.bottom + 6;
      setMenuPos({
        top,
        right: Math.max(10, window.innerWidth - rect.right),
      });
    }
    setIsOpen(!isOpen);
  };

  useEffect(() => {
    function handleScroll() {
      if (isOpen) setIsOpen(false);
    }
    if (isOpen) {
      window.addEventListener("scroll", handleScroll, true);
      window.addEventListener("resize", handleScroll);
    }
    return () => {
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", handleScroll);
    };
  }, [isOpen]);

  if (!pr) return null;

  return (
    <div className="flex items-center justify-center w-full h-full">
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        title="More Actions"
        className={`inline-flex items-center justify-center p-1.5 rounded-lg border transition-colors cursor-pointer ${
          isOpen
            ? "bg-amber-600 border-amber-500 text-white shadow-md shadow-amber-600/30"
            : "bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-zinc-300 hover:text-white"
        }`}
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[9998]"
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(false);
            }}
          >
            <div
              className="fixed w-52 bg-zinc-900/95 backdrop-blur-md border border-zinc-700/80 rounded-xl shadow-2xl p-1.5 z-[9999] animate-in fade-in zoom-in-95"
              style={{ top: `${menuPos.top}px`, right: `${menuPos.right}px` }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                  onView(pr);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-zinc-200 hover:bg-zinc-800 hover:text-white transition-colors text-left cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-sky-400" />
                <span>View PR Items</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                  onEdit(pr);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-amber-400 hover:bg-amber-950/40 transition-colors text-left cursor-pointer font-medium"
              >
                <Pencil className="w-3.5 h-3.5 text-amber-400" />
                <span>Edit Requisition</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                  onLogs(pr);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-indigo-400 hover:bg-indigo-950/40 transition-colors text-left cursor-pointer"
              >
                <History className="w-3.5 h-3.5 text-indigo-400" />
                <span>Audit Logs & History</span>
              </button>
              <div className="my-1 border-t border-zinc-800" />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                  onDelete(pr);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-rose-400 hover:bg-rose-950/40 transition-colors text-left font-medium cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span>Delete Requisition</span>
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

// -------------------------------------------------------------
// MAIN PURCHASE PAGE COMPONENT
// -------------------------------------------------------------

export default function PurchasePage() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") || "shortages";

  // Tab State
  const [activeTab, setActiveTab] = useState<"shortages" | "orders" | "quotations" | "requirements" | "logs">(
    (initialTab as any) || "shortages"
  );

  // Data States
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [shortages, setShortages] = useState<MaterialShortageItem[]>([]);
  const [summary, setSummary] = useState<PurchaseDashboardSummary | null>(null);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [requirements, setRequirements] = useState<PurchaseRequirement[]>([]);
  const [quotations, setQuotations] = useState<SupplierQuotation[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  // Filter & Search States
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [delayedOnly, setDelayedOnly] = useState<boolean>(false);

  // Master Data Dropdown States
  const [suppliers, setSuppliers] = useState<{ id: string; name: string; code: string }[]>([]);
  const [materials, setMaterials] = useState<{ id: string; name: string; code: string; grade?: string; size?: string }[]>([]);
  const [salesOrders, setSalesOrders] = useState<{ id: string; order_number: string; title: string; customer_name?: string; order_date?: string; created_at?: string }[]>([]);

  // Modal States
  const [createPRModal, setCreatePRModal] = useState(false);
  const [createPOModal, setCreatePOModal] = useState(false);
  const [statusModal, setStatusModal] = useState<{ open: boolean; item?: MaterialShortageItem }>({ open: false });
  const [editItemModal, setEditItemModal] = useState<{ open: boolean; item?: MaterialShortageItem }>({ open: false });
  const [editPOModal, setEditPOModal] = useState<{ open: boolean; po?: PurchaseOrder }>({ open: false });
  const [rejectModal, setRejectModal] = useState<{ open: boolean; item?: MaterialShortageItem }>({ open: false });
  const [inwardModal, setInwardModal] = useState<{ open: boolean; item?: MaterialShortageItem; po?: PurchaseOrder }>({ open: false });
  const [deleteConfirmModal, setDeleteConfirmModal] = useState<{
    open: boolean;
    id?: string;
    type?: "PR" | "ITEM" | "PO" | "QUOTE";
    title?: string;
  }>({ open: false });

  // Drawer States (For View Details & Audit Logs)
  const [activeDrawer, setActiveDrawer] = useState<{
    isOpen: boolean;
    type: "AUDIT_LOGS" | "VIEW_ITEM" | "VIEW_PO" | "VIEW_PR" | null;
    title: string;
    data: any;
  }>({
    isOpen: false,
    type: null,
    title: "",
    data: null,
  });

  // Action Form States
  const [selectedStatus, setSelectedStatus] = useState<string>("Purchase Required");
  const [statusRemarks, setStatusRemarks] = useState("");
  const [statusRemarksError, setStatusRemarksError] = useState("");
  const loadedTabs = useRef<Set<string>>(new Set(["shortages"]));
  const masterDataLoaded = useRef<boolean>(false);
  const [rejectionQty, setRejectionQty] = useState<number>(1);
  const [rejectionReason, setRejectionReason] = useState("");
  const [inwardBatch, setInwardBatch] = useState("");
  const [inwardInvoice, setInwardInvoice] = useState("");

  // Edit Item Form State
  const [editItemReqQty, setEditItemReqQty] = useState<number>(0);
  const [editItemAvailQty, setEditItemAvailQty] = useState<number>(0);
  const [editItemShortageQty, setEditItemShortageQty] = useState<number>(0);
  const [editItemSupplierId, setEditItemSupplierId] = useState<string>("");
  const [editItemReqDate, setEditItemReqDate] = useState<string>("");
  const [editItemRemarks, setEditItemRemarks] = useState<string>("");

  // Edit PO Form State
  const [editPODeliveryDate, setEditPODeliveryDate] = useState<string>("");
  const [editPOPaymentTerms, setEditPOPaymentTerms] = useState<string>("");
  const [editPORemarks, setEditPORemarks] = useState<string>("");

  // Create PR Form State (Independent or Shortage-Based)
  const [isManualPR, setIsManualPR] = useState(false);
  const [newPRSalesOrderId, setNewPRSalesOrderId] = useState("");
  const [newPRRequiredBy, setNewPRRequiredBy] = useState("");
  const [newPRRemarks, setNewPRRemarks] = useState("");
  const [newPRItems, setNewPRItems] = useState<{ material_id: string; required_quantity: number; unit: string; shortage_quantity: number }[]>([
    { material_id: "", required_quantity: 1, unit: "NOS", shortage_quantity: 1 },
  ]);

  // Create PO Form State (Independent: all fields optional except Supplier)
  const [isIndependentPO, setIsIndependentPO] = useState(true);
  const [newPOSupplierId, setNewPOSupplierId] = useState("");
  const [newPOSalesOrderId, setNewPOSalesOrderId] = useState("");
  const [newPODeliveryDate, setNewPODeliveryDate] = useState("");
  const [newPOPaymentTerms, setNewPOPaymentTerms] = useState("Net 30 Days");
  const [newPORemarks, setNewPORemarks] = useState("");
  const [newPOItems, setNewPOItems] = useState<{ material_id: string; quantity: number; unit: string; unit_price: number }[]>([
    { material_id: "", quantity: 1, unit: "NOS", unit_price: 0 },
  ]);

  // Notification Toast State
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Sync tab with URL if changed
  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab && ["shortages", "orders", "quotations", "requirements", "logs"].includes(tab)) {
      setActiveTab(tab as any);
    }
  }, [searchParams]);

  // Tab-based Lazy Data Loader (Fetches only active tab on-demand)
  const loadTab = useCallback(async (tab: string) => {
    if (tab === "orders" && !loadedTabs.current.has("orders")) {
      loadedTabs.current.add("orders");
      try {
        const res = await api.get("/purchase/orders");
        if (res.data?.data) setOrders(res.data.data);
      } catch (e) {
        console.error("Failed to load orders:", e);
      }
    } else if (tab === "quotations" && !loadedTabs.current.has("quotations")) {
      loadedTabs.current.add("quotations");
      try {
        const res = await api.get("/purchase/quotations");
        if (res.data?.data) setQuotations(res.data.data);
      } catch (e) {
        console.error("Failed to load quotations:", e);
      }
    } else if (tab === "requirements" && !loadedTabs.current.has("requirements")) {
      loadedTabs.current.add("requirements");
      try {
        const res = await api.get("/purchase/requirements");
        if (res.data?.data) setRequirements(res.data.data);
      } catch (e) {
        console.error("Failed to load requirements:", e);
      }
    } else if (tab === "logs" && !loadedTabs.current.has("logs")) {
      loadedTabs.current.add("logs");
      try {
        const res = await api.get("/purchase/audit-logs");
        if (res.data?.data) setAuditLogs(res.data.data);
      } catch (e) {
        console.error("Failed to load audit logs:", e);
      }
    }
  }, []);

  // Lazy Master Data Loader (Only on Demand, avoids congesting dashboard load)
  const loadMasterData = useCallback(async () => {
    if (masterDataLoaded.current) return;
    masterDataLoaded.current = true;
    try {
      const [suppsRes, matsRes, soRes] = await Promise.allSettled([
        api.get("/masters/suppliers"),
        api.get("/masters/materials"),
        api.get("/sales-orders"),
      ]);
      if (suppsRes.status === "fulfilled" && suppsRes.value.data?.data) {
        setSuppliers(suppsRes.value.data.data);
      }
      if (matsRes.status === "fulfilled" && matsRes.value.data?.data) {
        setMaterials(matsRes.value.data.data);
      }
      if (soRes.status === "fulfilled" && soRes.value.data?.data) {
        setSalesOrders(soRes.value.data.data);
      }
    } catch (e) {
      console.error("Failed to load master data:", e);
    }
  }, []);

  // Fetch Dashboard & Shortages (High-speed initial load: 2 lightweight endpoints instead of 9)
  const fetchData = async (isManualRefresh = false) => {
    try {
      if (isManualRefresh) setRefreshing(true);
      const [shortagesRes, summaryRes] = await Promise.allSettled([
        api.get("/purchase/shortages"),
        api.get("/purchase/dashboard"),
      ]);

      if (shortagesRes.status === "fulfilled" && shortagesRes.value.data?.data) {
        setShortages(shortagesRes.value.data.data);
      }
      if (summaryRes.status === "fulfilled" && summaryRes.value.data?.data) {
        setSummary(summaryRes.value.data.data);
      }

      if (isManualRefresh) {
        // Invalidate active tab cache and re-fetch it
        loadedTabs.current.delete(activeTab);
        loadTab(activeTab);
      }
    } catch (err) {
      console.error("Error loading purchase data:", err);
      showToast("Error loading purchase department data", "error");
    } finally {
      setLoading(false);
      if (isManualRefresh) setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Warm up master data in idle background after initial paint
    const timer = setTimeout(() => {
      loadMasterData();
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    loadTab(activeTab);
  }, [activeTab, loadTab]);

  // Filter Shortages
  const filteredShortages = useMemo(() => {
    return shortages.filter((item) => {
      const matchesSearch =
        searchQuery === "" ||
        item.pr_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.sales_order_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.material_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.material_grade?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.material_size?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.supplier_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.po_number?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus = statusFilter === "ALL" || item.status === statusFilter;
      const matchesDelayed = !delayedOnly || item.is_delayed;

      return matchesSearch && matchesStatus && matchesDelayed;
    });
  }, [shortages, searchQuery, statusFilter, delayedOnly]);

  // Handler: Status Update (Optimistic 0ms UI update with MANDATORY Remarks / Reason)
  const handleUpdateStatus = async () => {
    if (!statusModal.item) return;

    const trimmedRemarks = statusRemarks.trim();
    if (!trimmedRemarks) {
      setStatusRemarksError("Reason / Remarks is required to update status.");
      showToast("Reason / remarks is required for status update!", "error");
      return;
    }

    const item = statusModal.item;
    const itemId = item.id;
    const newStatus = selectedStatus;
    const oldStatus = item.status;
    const oldRemarks = item.remarks;

    // 1. Instant Optimistic UI Update (0 ms latency for user!)
    setShortages((prev) =>
      prev.map((it) =>
        it.id === itemId
          ? {
              ...it,
              status: newStatus,
              remarks: trimmedRemarks,
              actual_inward_date:
                ["Material Received", "Accepted"].includes(newStatus)
                  ? (it.actual_inward_date || new Date().toISOString())
                  : it.actual_inward_date,
            }
          : it
      )
    );

    // Close drawer immediately
    setStatusModal({ open: false });
    setStatusRemarks("");
    setStatusRemarksError("");
    showToast(`Status updated to '${newStatus}'`, "success");

    // 2. Perform backend update smoothly in background
    try {
      await api.put(`/purchase/requirements/items/${itemId}/status`, {
        status: newStatus,
        remarks: trimmedRemarks,
      });

      // Quietly update dashboard summary in background without blocking UI
      api.get("/purchase/dashboard").then((res) => {
        if (res.data?.data) setSummary(res.data.data);
      }).catch(() => {});
    } catch (err: any) {
      // Revert on error
      setShortages((prev) =>
        prev.map((it) =>
          it.id === itemId
            ? { ...it, status: oldStatus, remarks: oldRemarks }
            : it
        )
      );
      showToast(err.response?.data?.detail || "Failed to update status on server. Reverted.", "error");
    }
  };

  // Handler: Rejection with Auto-Reopen (Business Rule 4)
  const handleRejectMaterial = async () => {
    if (!rejectModal.item) return;
    try {
      await api.post(`/purchase/requirements/items/${rejectModal.item.id}/reject`, {
        rejected_quantity: Number(rejectionQty),
        rejection_reason: rejectionReason || "QC Inspection Failure",
        remarks: "Rejected during inspection",
      });
      showToast(
        `Material rejected (${rejectionQty} units). Requirement re-opened automatically!`,
        "success"
      );
      setRejectModal({ open: false });
      setRejectionReason("");
      fetchData();
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Failed to process rejection", "error");
    }
  };

  // Handler: Purchase -> Inward -> Store
  const handleInwardMaterial = async () => {
    try {
      if (inwardModal.item) {
        await api.put(`/purchase/requirements/items/${inwardModal.item.id}/status`, {
          status: "Accepted",
          remarks: `Inward GRN processed. Batch: ${inwardBatch}, Invoice: ${inwardInvoice}`,
          actual_inward_date: new Date().toISOString(),
        });
        showToast("Material inwarded into Store stock successfully!", "success");
      } else if (inwardModal.po) {
        await api.post(`/purchase/orders/${inwardModal.po.id}/inward`, {
          batch_number: inwardBatch,
          invoice_number: inwardInvoice,
          remarks: "Inward received from PO registry",
        });
        showToast(`PO ${inwardModal.po.po_number} inwarded into Store successfully!`, "success");
      }
      setInwardModal({ open: false });
      setInwardBatch("");
      setInwardInvoice("");
      fetchData();
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Failed to inward material", "error");
    }
  };

  // Handler: Release PO (Business Rule 3: notifies Store, Planning, Management)
  const handleReleasePO = async (po: PurchaseOrder) => {
    try {
      await api.post(`/purchase/orders/${po.id}/release`);
      showToast(
        `PO ${po.po_number} released! Notified Store, Production Planning & Management.`,
        "success"
      );
      fetchData();
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Failed to release PO", "error");
    }
  };

  // Handler: Edit PR Item
  const handleSaveItemEdit = async () => {
    if (!editItemModal.item) return;
    try {
      await api.put(`/purchase/requirements/items/${editItemModal.item.id}`, {
        required_quantity: Number(editItemReqQty),
        available_quantity: Number(editItemAvailQty),
        shortage_quantity: Number(editItemShortageQty),
        supplier_id: editItemSupplierId || null,
        required_by_date: editItemReqDate ? new Date(editItemReqDate).toISOString() : null,
        remarks: editItemRemarks,
      });
      showToast("Shortage item updated successfully!", "success");
      setEditItemModal({ open: false });
      fetchData();
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Failed to update item", "error");
    }
  };

  // Handler: Edit PO
  const handleSavePOEdit = async () => {
    if (!editPOModal.po) return;
    try {
      await api.put(`/purchase/orders/${editPOModal.po.id}`, {
        expected_delivery_date: editPODeliveryDate ? new Date(editPODeliveryDate).toISOString() : null,
        payment_terms: editPOPaymentTerms,
        remarks: editPORemarks,
      });
      showToast("Purchase order updated successfully!", "success");
      setEditPOModal({ open: false });
      fetchData();
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Failed to update PO", "error");
    }
  };

  // Handler: Create PR (Independent or Shortage-Based)
  const handleCreatePR = async () => {
    if (!isManualPR && !newPRSalesOrderId) {
      showToast("Please select a Sales Order for shortage requirement or toggle Direct Purchase", "error");
      return;
    }
    try {
      await api.post("/purchase/requirements", {
        sales_order_id: isManualPR ? null : (newPRSalesOrderId || null),
        is_manual: isManualPR,
        order_type: isManualPR ? "MANUAL" : "SHORTAGE_BASED",
        required_by_date: newPRRequiredBy ? new Date(newPRRequiredBy).toISOString() : null,
        remarks: newPRRemarks,
        items: newPRItems.filter((i) => i.material_id),
      });
      showToast("Purchase Requirement created successfully!", "success");
      setCreatePRModal(false);
      setNewPRSalesOrderId("");
      setNewPRRemarks("");
      fetchData();
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Failed to create PR", "error");
    }
  };

  // Handler: Create PO (Independent: only supplier mandatory, all other fields optional)
  const handleCreatePO = async () => {
    if (!newPOSupplierId) {
      showToast("Supplier is mandatory for creating Purchase Order", "error");
      return;
    }
    try {
      await api.post("/purchase/orders", {
        supplier_id: newPOSupplierId,
        sales_order_id: isIndependentPO ? null : (newPOSalesOrderId || null),
        expected_delivery_date: newPODeliveryDate ? new Date(newPODeliveryDate).toISOString() : null,
        payment_terms: newPOPaymentTerms || "Net 30 Days",
        remarks: newPORemarks || null,
        items: newPOItems.filter((i) => i.material_id),
      });
      showToast("Purchase Order created successfully!", "success");
      setCreatePOModal(false);
      setNewPOSupplierId("");
      setNewPOSalesOrderId("");
      setNewPORemarks("");
      fetchData();
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Failed to create PO", "error");
    }
  };

  // Handler: Delete Confirm
  const handleDeleteConfirm = async () => {
    if (!deleteConfirmModal.id || !deleteConfirmModal.type) return;
    try {
      if (deleteConfirmModal.type === "PR") {
        await api.delete(`/purchase/requirements/${deleteConfirmModal.id}`);
        showToast("Purchase Requirement deleted", "info");
      } else if (deleteConfirmModal.type === "ITEM") {
        await api.delete(`/purchase/requirements/items/${deleteConfirmModal.id}`);
        showToast("Shortage item removed", "info");
      } else if (deleteConfirmModal.type === "PO") {
        await api.delete(`/purchase/orders/${deleteConfirmModal.id}`);
        showToast("Purchase Order deleted", "info");
      } else if (deleteConfirmModal.type === "QUOTE") {
        await api.delete(`/purchase/quotations/${deleteConfirmModal.id}`);
        showToast("Quotation deleted", "info");
      }
      setDeleteConfirmModal({ open: false });
      fetchData();
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Failed to delete item", "error");
    }
  };

  // Open Edit Item modal with prefilled data
  const openEditItemModal = (item: MaterialShortageItem) => {
    setEditItemReqQty(item.required_quantity);
    setEditItemAvailQty(item.available_quantity);
    setEditItemShortageQty(item.shortage_quantity);
    setEditItemSupplierId(item.supplier_id || "");
    setEditItemReqDate(item.required_by_date ? item.required_by_date.split("T")[0] : "");
    setEditItemRemarks(item.remarks || "");
    setEditItemModal({ open: true, item });
  };

  // Open Edit PO modal with prefilled data
  const openEditPOModal = (po: PurchaseOrder) => {
    setEditPODeliveryDate(po.expected_delivery_date ? po.expected_delivery_date.split("T")[0] : "");
    setEditPOPaymentTerms(po.payment_terms || "");
    setEditPORemarks(po.remarks || "");
    setEditPOModal({ open: true, po });
  };

  // Export Purchase Orders CSV
  const handleExportPOCSV = () => {
    if (!orders || orders.length === 0) {
      showToast("No purchase orders to export", "info");
      return;
    }

    const headers = [
      "SR NO",
      "SALES ORDER NO",
      "SO DATE",
      "INDENT NO",
      "ITEM TYPE",
      "ITEM DISCRIPTION",
      "QTY",
      "UNIT PRICE",
      "TOTAL",
      "SUPPLIER",
      "STATUS",
    ];

    const rows = orders.map((po, idx) => {
      const so = salesOrders.find((s) => s.id === po.sales_order_id);
      const orderNum = po.sales_order_number || so?.order_number || "Independent PO";
      const soDate = po.sales_order_date || so?.order_date || so?.created_at;
      const indentNum =
        po.indent_number ||
        po.requirement?.pr_number ||
        (po.requirement_id ? `PR-${po.requirement_id.slice(0, 8).toUpperCase()}` : null) ||
        po.po_number;
      const firstItem = po.items?.[0];
      const rawType =
        po.item_type ||
        firstItem?.material?.category_name ||
        (firstItem?.material as any)?.category?.name ||
        "Raw Material";
      const itemNames =
        po.items && po.items.length > 0
          ? po.items
              .map((it: any) => it.material?.name || it.material?.code || "")
              .filter(Boolean)
              .join("; ")
          : po.remarks || "";
      const totalQty =
        po.items && po.items.length > 0
          ? po.items.reduce((acc: number, it: any) => acc + (Number(it.quantity) || 0), 0)
          : "";
      const unitPrice = firstItem?.unit_price ?? "";
      const total =
        po.total_amount ??
        po.items?.reduce((acc: number, it: any) => acc + (Number(it.total_price) || 0), 0) ??
        "";

      return [
        idx + 1,
        `"${orderNum}"`,
        `"${soDate ? formatDate(soDate) : ""}"`,
        `"${indentNum}"`,
        `"${rawType}"`,
        `"${itemNames.replace(/"/g, '""')}"`,
        totalQty,
        unitPrice,
        total,
        `"${po.supplier?.name || ""}"`,
        `"${po.status}"`,
      ];
    });

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Purchase_Orders_Export_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Purchase Orders CSV Exported", "success");
  };

  // -------------------------------------------------------------
  // AG-Grid Column Definitions
  // -------------------------------------------------------------

  // Tab 1: Shortages Grid Columns
  const shortageColDefs: ColDef<MaterialShortageItem>[] = useMemo(() => [
    {
      headerName: "Purchase Requirement No.",
      field: "pr_number",
      width: 185,
      pinned: "left",
      cellRenderer: (params: any) => {
        const item = params.data;
        if (!item) return null;
        return (
          <button
            type="button"
            onClick={() =>
              setActiveDrawer({
                isOpen: true,
                type: "VIEW_ITEM",
                title: `Shortage Details: ${item.pr_number}`,
                data: item,
              })
            }
            className="font-mono text-amber-400 hover:text-amber-300 hover:underline font-semibold text-xs cursor-pointer flex items-center gap-1"
          >
            {item.pr_number}
          </button>
        );
      },
    },
    {
      headerName: "Sales Order No.",
      field: "sales_order_number",
      width: 145,
      cellRenderer: (params: any) => {
        const val = params.value;
        const isManual = params.data?.is_manual || val === "Direct Purchase";
        return isManual ? (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-purple-950/60 text-purple-300 border border-purple-800/40">
            Direct Purchase
          </span>
        ) : params.data?.sales_order_id ? (
          <a
            href={`/sales-orders/${params.data.sales_order_id}`}
            className="font-mono text-sky-400 hover:text-sky-300 hover:underline text-xs font-semibold"
            title="View original Sales Order details"
          >
            {val || "—"}
          </a>
        ) : (
          <span className="font-mono text-zinc-300 text-xs">{val || "—"}</span>
        );
      },
    },
    {
      headerName: "Sales Order Date",
      field: "sales_order_date" as any,
      width: 140,
      cellRenderer: (params: any) => {
        const item = params.data;
        const so = salesOrders.find(
          (s) => s.id === item?.sales_order_id || s.order_number === item?.sales_order_number
        );
        const dateVal = item?.sales_order_date || so?.order_date || so?.created_at || item?.created_at;
        const isManual = item?.is_manual || item?.sales_order_number === "Direct Purchase";
        return (
          <div className="flex items-center gap-1.5 h-full font-mono text-xs text-zinc-300">
            <Calendar className="w-3.5 h-3.5 text-amber-400/80 shrink-0" />
            <span>{!isManual && item?.sales_order_number ? formatDate(dateVal) : "—"}</span>
          </div>
        );
      },
    },
    {
      headerName: "Customer",
      field: "customer_name",
      width: 160,
      cellRenderer: (params: any) => (
        <span className="text-zinc-300 text-xs truncate block" title={params.value}>
          {params.value || "Direct / Internal"}
        </span>
      ),
    },
    {
      headerName: "Material Description",
      field: "material_name",
      width: 200,
      cellRenderer: (params: any) => {
        const item = params.data;
        if (!item) return null;
        return (
          <div className="flex flex-col justify-center leading-tight py-1">
            <span className="text-zinc-100 font-medium text-xs truncate" title={item.material_name || ""}>
              {item.material_name}
            </span>
            <span className="font-mono text-[10px] text-zinc-500">{item.material_code || ""}</span>
          </div>
        );
      },
    },
    {
      headerName: "Grade",
      field: "material_grade",
      width: 110,
      cellRenderer: (params: any) => (
        <span className="font-mono text-xs text-zinc-400">{params.value || "—"}</span>
      ),
    },
    {
      headerName: "Size",
      field: "material_size",
      width: 110,
      cellRenderer: (params: any) => (
        <span className="font-mono text-xs text-zinc-400">{params.value || "—"}</span>
      ),
    },
    {
      headerName: "Required Qty",
      field: "required_quantity",
      width: 120,
      cellRenderer: (params: any) => (
        <span className="font-mono text-xs text-zinc-200">
          {params.value} <span className="text-[10px] text-zinc-500">{params.data?.unit || "NOS"}</span>
        </span>
      ),
    },
    {
      headerName: "Avail Qty",
      field: "available_quantity",
      width: 100,
      cellRenderer: (params: any) => (
        <span className="font-mono text-xs text-zinc-400">{params.value ?? 0}</span>
      ),
    },
    {
      headerName: "Shortage Qty",
      field: "shortage_quantity",
      width: 125,
      cellRenderer: (params: any) => {
        const val = params.value;
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-amber-950/60 text-amber-300 border border-amber-800/50 font-mono">
            {val}
          </span>
        );
      },
    },
    {
      headerName: "Required By",
      field: "required_by_date",
      width: 135,
      cellRenderer: (params: any) => {
        const item = params.data;
        const d = safeDate(params.value);
        if (!item) return d;
        return (
          <div className="flex flex-col justify-center leading-tight">
            <span className={`text-xs ${item.is_delayed ? "text-rose-400 font-semibold" : "text-zinc-300"}`}>
              {d}
            </span>
            {item.is_delayed && (
              <span className="text-[10px] text-rose-400 font-bold tracking-tight">
                OVERDUE – {item.delay_days} {item.delay_days === 1 ? "DAY" : "DAYS"}
              </span>
            )}
          </div>
        );
      },
    },
    {
      headerName: "Supplier",
      field: "supplier_name",
      width: 150,
      cellRenderer: (params: any) => (
        <span className="text-zinc-300 text-xs truncate block">{params.value || "Not Assigned"}</span>
      ),
    },
    {
      headerName: "PO Number",
      field: "po_number",
      width: 130,
      cellRenderer: (params: any) => {
        const val = params.value;
        return val ? (
          <span className="font-mono text-emerald-400 text-xs">{val}</span>
        ) : (
          <span className="text-zinc-600 text-xs italic">PO Pending</span>
        );
      },
    },
    {
      headerName: "PO Date",
      field: "po_date",
      width: 110,
      cellRenderer: (params: any) => (
        <span className="text-zinc-400 text-xs">{safeDate(params.value)}</span>
      ),
    },
    {
      headerName: "Expected Inward",
      field: "expected_inward_date",
      width: 130,
      cellRenderer: (params: any) => (
        <span className="text-zinc-400 text-xs">{safeDate(params.value)}</span>
      ),
    },
    {
      headerName: "Actual Inward",
      field: "actual_inward_date",
      width: 120,
      cellRenderer: (params: any) => {
        const val = params.value;
        return val ? (
          <span className="text-emerald-400 text-xs font-semibold">{safeDate(val)}</span>
        ) : (
          <span className="text-zinc-600 text-xs">—</span>
        );
      },
    },
    {
      headerName: "Purchase Status",
      field: "status",
      width: 160,
      cellRenderer: (params: any) => {
        const item = params.data;
        if (!item) return null;
        return (
          <div
            onClick={() => {
              setSelectedStatus(item.status || "Purchase Required");
              setStatusRemarks("");
              setStatusRemarksError("");
              setStatusModal({ open: true, item });
            }}
            className="cursor-pointer group flex items-center gap-1.5 h-full"
            title="Click to update status"
          >
            <StatusBadge status={params.value || "Purchase Required"} />
            <Pencil className="w-3 h-3 text-zinc-500 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        );
      },
    },
    {
      headerName: "Action",
      width: 70,
      minWidth: 65,
      maxWidth: 80,
      pinned: "right",
      sortable: false,
      filter: false,
      headerClass: "ag-header-center",
      cellClass: "ag-cell-center",
      cellRenderer: (params: any) => (
        <ShortageActionDropdownCell
          item={params.data}
          onView={(it) =>
            setActiveDrawer({
              isOpen: true,
              type: "VIEW_ITEM",
              title: `Shortage Details: ${it.material_name}`,
              data: it,
            })
          }
          onStatus={(it) => {
            setSelectedStatus(it.status || "Purchase Required");
            setStatusRemarks("");
            setStatusModal({ open: true, item: it });
          }}
          onInward={(it) => {
            setInwardBatch("");
            setInwardInvoice("");
            setInwardModal({ open: true, item: it });
          }}
          onReject={(it) => {
            setRejectionQty(it.shortage_quantity || 1);
            setRejectionReason("");
            setRejectModal({ open: true, item: it });
          }}
          onEdit={(it) => openEditItemModal(it)}
          onLogs={(it) =>
            setActiveDrawer({
              isOpen: true,
              type: "AUDIT_LOGS",
              title: `Audit Logs & Timeline: ${it.material_name}`,
              data: it,
            })
          }
          onDelete={(it) =>
            setDeleteConfirmModal({
              open: true,
              id: it.id,
              type: "ITEM",
              title: `Shortage Item: ${it.material_name} (${it.pr_number})`,
            })
          }
        />
      ),
    },
  ], []);

  // Tab 2: Purchase Orders Grid Columns
  const poColDefs: ColDef<PurchaseOrder>[] = useMemo(() => [
    // 1. SR NO
    {
      headerName: "SR NO",
      width: 75,
      pinned: "left",
      headerClass: "text-center",
      cellClass: "font-mono text-zinc-400 font-bold flex items-center justify-center text-xs",
      valueGetter: (params) => (params.node?.rowIndex ?? 0) + 1,
    },
    // 2. SALES ORDER NO
    {
      headerName: "SALES ORDER NO",
      width: 150,
      pinned: "left",
      cellRenderer: (params: any) => {
        const po = params.data;
        if (!po) return null;
        const so = salesOrders.find((s) => s.id === po.sales_order_id);
        const orderNum = po.sales_order_number || so?.order_number;
        return orderNum ? (
          <span className="font-mono font-bold text-sky-400 text-xs flex items-center h-full">
            {orderNum}
          </span>
        ) : (
          <div className="flex items-center h-full">
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-purple-950/60 text-purple-300 border border-purple-800/40">
              Independent PO
            </span>
          </div>
        );
      },
    },
    // 3. SO DATE (Sales Order Date)
    {
      headerName: "SO DATE",
      width: 130,
      cellRenderer: (params: any) => {
        const po = params.data;
        const so = salesOrders.find((s) => s.id === po?.sales_order_id);
        const dateVal = po?.sales_order_date || so?.order_date || so?.created_at;
        return (
          <div className="flex items-center gap-1.5 h-full font-mono text-xs text-zinc-300">
            <Calendar className="w-3.5 h-3.5 text-emerald-400/80 shrink-0" />
            <span>{dateVal ? formatDate(dateVal) : "—"}</span>
          </div>
        );
      },
    },
    // 4. INDENT NO
    {
      headerName: "INDENT NO",
      field: "indent_number" as any,
      width: 155,
      cellRenderer: (params: any) => {
        const po = params.data;
        if (!po) return null;
        const indentNum =
          po.indent_number ||
          po.requirement?.pr_number ||
          (po.requirement_id ? `PR-${po.requirement_id.slice(0, 8).toUpperCase()}` : null) ||
          po.po_number;
        return (
          <button
            type="button"
            onClick={() =>
              setActiveDrawer({
                isOpen: true,
                type: "VIEW_PO",
                title: `Purchase Order: ${po.po_number}`,
                data: po,
              })
            }
            className="font-mono font-bold text-amber-400 hover:text-amber-300 hover:underline text-xs flex items-center gap-1 h-full cursor-pointer"
          >
            <span>{indentNum}</span>
          </button>
        );
      },
    },
    // 5. ITEM TYPE
    {
      headerName: "ITEM TYPE",
      width: 140,
      cellRenderer: (params: any) => {
        const po = params.data;
        if (!po) return null;
        const firstItem = po.items?.[0];
        const rawType =
          po.item_type ||
          firstItem?.material?.category_name ||
          (firstItem?.material as any)?.category?.name ||
          (firstItem?.material as any)?.type ||
          "Raw Material";
        const extraCount = (po.items?.length || 0) > 1 ? ` (+${po.items.length - 1})` : "";
        return (
          <div className="flex items-center h-full">
            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-950/60 text-blue-300 border border-blue-800/40 truncate max-w-full">
              {rawType}{extraCount}
            </span>
          </div>
        );
      },
    },
    // 6. ITEM DISCRIPTION
    {
      headerName: "ITEM DISCRIPTION",
      minWidth: 220,
      flex: 2,
      cellRenderer: (params: any) => {
        const po = params.data;
        if (!po) return null;
        const itemNames =
          po.items && po.items.length > 0
            ? po.items
                .map((it: any) => it.material?.name || it.material?.code || `Item #${it.material_id?.slice(0, 6)}`)
                .filter(Boolean)
                .join(", ")
            : po.remarks || "—";
        return (
          <div className="flex items-center h-full">
            <span className="text-zinc-200 text-xs font-medium truncate" title={itemNames}>
              {itemNames}
            </span>
          </div>
        );
      },
    },
    // 7. QTY
    {
      headerName: "QTY",
      width: 110,
      headerClass: "text-right",
      cellClass: "font-mono font-bold text-zinc-100 flex items-center justify-end text-xs pr-3",
      cellRenderer: (params: any) => {
        const po = params.data;
        if (!po) return null;
        const totalQty =
          po.items && po.items.length > 0
            ? po.items.reduce((acc: number, it: any) => acc + (Number(it.quantity) || 0), 0)
            : (po as any).quantity ?? "—";
        const unit = po.items?.[0]?.unit || "NOS";
        return (
          <span>
            {totalQty} <span className="text-[10px] text-zinc-400 font-normal">{unit}</span>
          </span>
        );
      },
    },
    // 8. UNIT PRICE
    {
      headerName: "UNIT PRICE",
      width: 125,
      headerClass: "text-right",
      cellClass: "font-mono text-zinc-300 flex items-center justify-end text-xs pr-3",
      cellRenderer: (params: any) => {
        const po = params.data;
        if (!po) return null;
        const firstPrice = po.items?.[0]?.unit_price;
        return (
          <span>{firstPrice != null ? formatCurrency(firstPrice) : "—"}</span>
        );
      },
    },
    // 9. TOTAL
    {
      headerName: "TOTAL",
      field: "total_amount",
      width: 135,
      headerClass: "text-right",
      cellClass: "font-mono font-bold text-emerald-400 flex items-center justify-end text-xs pr-3",
      cellRenderer: (params: any) => {
        const po = params.data;
        if (!po) return null;
        const total =
          po.total_amount ??
          po.items?.reduce(
            (acc: number, it: any) =>
              acc + (Number(it.total_price) || Number(it.quantity) * Number(it.unit_price) || 0),
            0
          );
        return <span>{total != null ? formatCurrency(total) : "—"}</span>;
      },
    },
    // 10. SUPPLIER
    {
      headerName: "SUPPLIER",
      field: "supplier",
      width: 160,
      cellRenderer: (params: any) => (
        <span className="text-zinc-200 text-xs font-medium truncate block">
          {params.value?.name || params.data?.supplier_id || "Supplier"}
        </span>
      ),
    },
    // 11. STATUS
    {
      headerName: "STATUS",
      field: "status",
      width: 135,
      cellRenderer: (params: any) => <StatusBadge status={params.value} />,
    },
    // 12. ACTIONS (3-Dots Portal)
    {
      headerName: "ACTIONS",
      width: 85,
      pinned: "right",
      sortable: false,
      filter: false,
      headerClass: "text-center",
      cellClass: "flex items-center justify-center overflow-visible",
      cellRenderer: (params: any) => (
        <POActionDropdownCell
          order={params.data}
          onView={(o) =>
            setActiveDrawer({
              isOpen: true,
              type: "VIEW_PO",
              title: `Purchase Order Details: ${o.po_number}`,
              data: o,
            })
          }
          onRelease={handleReleasePO}
          onInward={(o) => {
            setInwardBatch("");
            setInwardInvoice("");
            setInwardModal({ open: true, po: o });
          }}
          onEdit={(o) => openEditPOModal(o)}
          onLogs={(o) =>
            setActiveDrawer({
              isOpen: true,
              type: "AUDIT_LOGS",
              title: `PO Activity History: ${o.po_number}`,
              data: o,
            })
          }
          onDelete={(o) =>
            setDeleteConfirmModal({
              open: true,
              id: o.id,
              type: "PO",
              title: `Purchase Order: ${o.po_number}`,
            })
          }
        />
      ),
    },
  ], [salesOrders, handleReleasePO, openEditPOModal]);

  // Tab 3: Supplier Quotations Grid Columns
  const quoteColDefs: ColDef<SupplierQuotation>[] = useMemo(() => [
    {
      headerName: "Supplier",
      field: "supplier",
      width: 180,
      cellRenderer: (params: any) => (
        <span className="text-zinc-200 text-xs font-medium">
          {params.value?.name || "Supplier"}
        </span>
      ),
    },
    {
      headerName: "Material",
      field: "material",
      width: 200,
      cellRenderer: (params: any) => (
        <span className="text-zinc-300 text-xs font-medium">
          {params.value?.name || "Material"}
        </span>
      ),
    },
    {
      headerName: "Quantity",
      field: "quantity",
      width: 110,
      cellRenderer: (params: any) => (
        <span className="font-mono text-zinc-300 text-xs">{params.value} NOS</span>
      ),
    },
    {
      headerName: "Unit Price",
      field: "unit_price",
      width: 120,
      cellRenderer: (params: any) => (
        <span className="font-mono text-zinc-300 text-xs">{formatCurrency(params.value)}</span>
      ),
    },
    {
      headerName: "Total Price",
      field: "total_price",
      width: 130,
      cellRenderer: (params: any) => (
        <span className="font-mono text-emerald-400 text-xs font-semibold">
          {formatCurrency(params.value)}
        </span>
      ),
    },
    {
      headerName: "Lead Time (Days)",
      field: "delivery_days",
      width: 130,
      cellRenderer: (params: any) => (
        <span className="text-zinc-400 text-xs">{params.value ? `${params.value} Days` : "—"}</span>
      ),
    },
    {
      headerName: "Validity (Days)",
      field: "validity_days",
      width: 120,
      cellRenderer: (params: any) => (
        <span className="text-zinc-400 text-xs">{params.value ? `${params.value} Days` : "—"}</span>
      ),
    },
    {
      headerName: "Status",
      field: "status",
      width: 120,
      cellRenderer: (params: any) => <StatusBadge status={params.value} />,
    },
    {
      headerName: "Actions",
      width: 90,
      pinned: "right",
      sortable: false,
      filter: false,
      cellRenderer: (params: any) => {
        const q = params.data;
        if (!q) return null;
        return (
          <div className="flex items-center gap-1.5 h-full py-1">
            <button
              type="button"
              onClick={() =>
                setDeleteConfirmModal({
                  open: true,
                  id: q.id,
                  type: "QUOTE",
                  title: `Quotation for ${q.material?.name || "Material"}`,
                })
              }
              title="Delete Quotation"
              className="p-1.5 rounded-lg bg-zinc-900 hover:bg-rose-950/40 border border-zinc-800 hover:border-rose-500/40 text-rose-400 hover:text-rose-300 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      },
    },
  ], []);

  // Tab 4: Requisitions (PR Registry) Grid Columns
  const reqColDefs: ColDef<PurchaseRequirement>[] = useMemo(() => [
    {
      headerName: "Purchase Requirement No.",
      field: "pr_number",
      width: 185,
      pinned: "left",
      cellRenderer: (params: any) => {
        const pr = params.data;
        if (!pr) return null;
        return (
          <button
            type="button"
            onClick={() =>
              setActiveDrawer({
                isOpen: true,
                type: "VIEW_PR",
                title: `Requisition: ${pr.pr_number}`,
                data: pr,
              })
            }
            className="font-mono text-amber-400 hover:text-amber-300 hover:underline font-semibold text-xs cursor-pointer"
          >
            {pr.pr_number}
          </button>
        );
      },
    },
    {
      headerName: "Type",
      field: "is_manual",
      width: 140,
      cellRenderer: (params: any) => {
        const isManual = params.value;
        return isManual ? (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-purple-950/60 text-purple-300 border border-purple-800/40">
            Direct / Manual
          </span>
        ) : (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-blue-950/60 text-blue-300 border border-blue-800/40">
            BOM Shortage
          </span>
        );
      },
    },
    {
      headerName: "Sales Order No.",
      field: "sales_order_id",
      width: 150,
      cellRenderer: (params: any) => {
        const val = params.value;
        const so = salesOrders.find((s) => s.id === val);
        const orderNum = so?.order_number || (val ? `SO-${val.slice(0, 8).toUpperCase()}` : null);
        return val ? (
          <a
            href={`/sales-orders/${val}`}
            className="font-mono text-sky-400 hover:text-sky-300 hover:underline text-xs font-semibold"
            title="View original Sales Order"
          >
            {orderNum}
          </a>
        ) : (
          <span className="text-zinc-500 text-xs">Direct Purchase</span>
        );
      },
    },
    {
      headerName: "Sales Order Date",
      field: "sales_order_date" as any,
      width: 140,
      cellRenderer: (params: any) => {
        const pr = params.data;
        const so = salesOrders.find(
          (s) => s.id === pr?.sales_order_id
        );
        const dateVal = so?.order_date || so?.created_at;
        return (
          <div className="flex items-center gap-1.5 h-full font-mono text-xs text-zinc-300">
            <Calendar className="w-3.5 h-3.5 text-amber-400/80 shrink-0" />
            <span>{pr?.sales_order_id ? formatDate(dateVal) : "—"}</span>
          </div>
        );
      },
    },
    {
      headerName: "Required By",
      field: "required_by_date",
      width: 130,
      cellRenderer: (params: any) => (
        <span className="text-zinc-300 text-xs">{safeDate(params.value)}</span>
      ),
    },
    {
      headerName: "Total Items",
      field: "items",
      width: 110,
      cellRenderer: (params: any) => (
        <span className="font-mono text-xs text-zinc-300">{params.value?.length || 0} Items</span>
      ),
    },
    {
      headerName: "Status",
      field: "status",
      width: 120,
      cellRenderer: (params: any) => <StatusBadge status={params.value} />,
    },
    {
      headerName: "Created At",
      field: "created_at",
      width: 130,
      cellRenderer: (params: any) => (
        <span className="text-zinc-400 text-xs">{safeDate(params.value)}</span>
      ),
    },
    {
      headerName: "Action",
      width: 70,
      minWidth: 65,
      maxWidth: 80,
      pinned: "right",
      sortable: false,
      filter: false,
      headerClass: "ag-header-center",
      cellClass: "ag-cell-center",
      cellRenderer: (params: any) => (
        <PRActionDropdownCell
          pr={params.data}
          onView={(p) =>
            setActiveDrawer({
              isOpen: true,
              type: "VIEW_PR",
              title: `Requisition: ${p.pr_number}`,
              data: p,
            })
          }
          onEdit={(p) => {
            showToast("Edit Requisition available via item line actions", "info");
          }}
          onLogs={(p) =>
            setActiveDrawer({
              isOpen: true,
              type: "AUDIT_LOGS",
              title: `Requisition Audit Trail: ${p.pr_number}`,
              data: p,
            })
          }
          onDelete={(p) =>
            setDeleteConfirmModal({
              open: true,
              id: p.id,
              type: "PR",
              title: `Purchase Requirement: ${p.pr_number}`,
            })
          }
        />
      ),
    },
  ], []);

  // Tab 5: Audit & Activity Logs Grid Columns
  const logColDefs: ColDef<AuditLog>[] = useMemo(() => [
    {
      headerName: "Timestamp",
      field: "timestamp",
      width: 170,
      pinned: "left",
      cellRenderer: (params: any) => (
        <span className="font-mono text-zinc-300 text-xs">{formatDateTime(params.value)}</span>
      ),
    },
    {
      headerName: "Entity",
      field: "entity_type",
      width: 160,
      cellRenderer: (params: any) => {
        const entity = params.value || "PURCHASE";
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-zinc-800 text-zinc-200 border border-zinc-700 font-mono">
            {entity}
          </span>
        );
      },
    },
    {
      headerName: "Action",
      field: "action",
      width: 130,
      cellRenderer: (params: any) => {
        const act = params.value || "UPDATE";
        const color =
          act === "CREATE"
            ? "bg-emerald-950/60 text-emerald-300 border-emerald-800/40"
            : act === "DELETE"
            ? "bg-rose-950/60 text-rose-300 border-rose-800/40"
            : act === "STATUS_CHANGE" || act === "RELEASE"
            ? "bg-amber-950/60 text-amber-300 border-amber-800/40"
            : "bg-blue-950/60 text-blue-300 border-blue-800/40";
        return (
          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold border ${color}`}>
            {act}
          </span>
        );
      },
    },
    {
      headerName: "Details & Event Log",
      field: "details",
      flex: 1,
      minWidth: 350,
      cellRenderer: (params: any) => (
        <span className="text-zinc-200 text-xs truncate block" title={params.value}>
          {params.value || "Action performed"}
        </span>
      ),
    },
  ], []);

  // Default Grid Options
  const defaultColDef = useMemo<ColDef>(() => ({
    sortable: true,
    filter: true,
    resizable: true,
  }), []);

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-16">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 border text-sm font-medium ${
            toast.type === "success"
              ? "bg-emerald-950/90 text-emerald-200 border-emerald-500/40"
              : toast.type === "error"
              ? "bg-rose-950/90 text-rose-200 border-rose-500/40"
              : "bg-zinc-900/90 text-zinc-200 border-zinc-700"
          }`}
        >
          {toast.type === "success" && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
          {toast.type === "error" && <AlertTriangle className="w-5 h-5 text-rose-400" />}
          {toast.type === "info" && <Info className="w-5 h-5 text-blue-400" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-zinc-900 via-zinc-900/90 to-amber-950/30 p-6 rounded-2xl border border-zinc-800 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-amber-400 shadow-inner">
            <Truck className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-white">Module 5: Purchase Department</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                AG-Grid Enabled
              </span>
            </div>
            <p className="text-sm text-zinc-400 mt-0.5">
              Material Shortages, Purchase Requisitions, PO Release, 10-Stage Lifecycle & Store Inward
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 text-xs font-semibold transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-amber-400" : ""}`} />
            <span>Refresh</span>
          </button>

          {/* Create Independent PO Button */}
          <button
            onClick={() => {
              setIsIndependentPO(true);
              setNewPOSupplierId("");
              setNewPOSalesOrderId("");
              setCreatePOModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-950/40 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Purchase Order (PO)</span>
          </button>

          {/* Create Requisition Button */}
          <button
            onClick={() => {
              setIsManualPR(false);
              setNewPRSalesOrderId("");
              setCreatePRModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold shadow-lg shadow-amber-950/40 transition-all cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>New Requisition (PR)</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span>Total Shortages</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-white">
            {summary?.total_shortages ?? shortages.length}
          </div>
          <span className="text-[10px] text-zinc-500 mt-1">Pending Procurement</span>
        </div>

        <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span>Purchase Required</span>
            <ShoppingCart className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-rose-400">
            {summary?.purchase_required_count ??
              shortages.filter((s) => s.status === "Purchase Required").length}
          </div>
          <span className="text-[10px] text-rose-500/80 mt-1">Needs RFQ / Quotation</span>
        </div>

        <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span>RFQ / PO Pending</span>
            <FileText className="w-4 h-4 text-blue-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-blue-400">
            {summary
              ? summary.rfq_sent_count + summary.quotation_received_count + summary.po_pending_count
              : shortages.filter((s) => ["RFQ Sent", "Quotation Received", "PO Pending"].includes(s.status)).length}
          </div>
          <span className="text-[10px] text-blue-500/80 mt-1">In Supplier Pipeline</span>
        </div>

        <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span>Transit & QC</span>
            <Truck className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-amber-400">
            {summary
              ? summary.in_transit_count + summary.material_received_count + summary.qc_pending_count
              : shortages.filter((s) => ["Material In Transit", "Material Received", "QC/Inspection Pending"].includes(s.status)).length}
          </div>
          <span className="text-[10px] text-amber-500/80 mt-1">Arriving / Inspection</span>
        </div>

        <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span>Delayed Shortages</span>
            <Clock className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-rose-400">
            {summary?.delayed_count ?? shortages.filter((s) => s.is_delayed).length}
          </div>
          <span className="text-[10px] text-rose-500/80 mt-1">Past Required-By Date</span>
        </div>

        <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span>Total PO Spend</span>
            <IndianRupee className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-emerald-400 truncate">
            {formatCurrency(summary?.total_po_value ?? orders.reduce((acc, o) => acc + (o.total_amount || 0), 0))}
          </div>
          <span className="text-[10px] text-emerald-500/80 mt-1">Released PO Value</span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1 border-b border-zinc-800 overflow-x-auto pb-px">
        {[
          { id: "shortages", label: "Material Shortages (Module 5 Dashboard)", count: shortages.length, icon: Boxes },
          { id: "orders", label: "Purchase Orders (PO)", count: orders.length, icon: Receipt },
          { id: "quotations", label: "Supplier Quotations", count: quotations.length, icon: FileText },
          { id: "requirements", label: "Requisitions (PR Registry)", count: requirements.length, icon: ShoppingCart },
          { id: "logs", label: "Audit & Activity Logs", count: auditLogs.length, icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold whitespace-nowrap transition-all border-b-2 cursor-pointer ${
                isActive
                  ? "border-amber-500 text-amber-400 bg-amber-500/5"
                  : "border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/40"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                  isActive ? "bg-amber-500/20 text-amber-300 font-bold" : "bg-zinc-800 text-zinc-400"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter and Search Bar (Active for Shortages Tab) */}
      {activeTab === "shortages" && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 bg-zinc-900/60 rounded-xl border border-zinc-800">
          <div className="flex flex-1 items-center gap-2 bg-zinc-950 px-3 py-2 rounded-lg border border-zinc-800 focus-within:border-amber-500/50">
            <Search className="w-4 h-4 text-zinc-400" />
            <input
              type="text"
              placeholder="Search by PR No, Sales Order, Customer, Material Code, Supplier, PO..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent border-none text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none w-full"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="text-zinc-500 hover:text-zinc-300">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-amber-500 cursor-pointer"
            >
              <option value="ALL">All Statuses ({shortages.length})</option>
              {PURCHASE_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <button
              onClick={() => setDelayedOnly(!delayedOnly)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                delayedOnly
                  ? "bg-rose-950/60 border-rose-500/40 text-rose-300 font-bold"
                  : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-rose-400" />
              <span>Delayed Only</span>
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 1: MATERIAL SHORTAGES DASHBOARD (AG-GRID)                 */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "shortages" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400 px-1">
            <span>
              Showing <strong className="text-zinc-200">{filteredShortages.length}</strong> material shortages
              across 16 specification fields with AG-Grid interactive sorting and filtering
            </span>
            <span className="text-[11px] text-zinc-500 italic">
              Tip: Click column headers to sort or use filter icons to filter
            </span>
          </div>

          <div className="w-full h-[600px] rounded-xl overflow-hidden border border-zinc-800 shadow-2xl">
            <AgGridReact
              theme={pitchBlackAgTheme}
              rowData={filteredShortages}
              columnDefs={shortageColDefs}
              defaultColDef={defaultColDef}
              animateRows={true}
              pagination={true}
              paginationPageSize={20}
              paginationPageSizeSelector={[10, 20, 50, 100]}
              rowSelection="single"
            />
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 2: PURCHASE ORDERS (PO) (AG-GRID)                         */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "orders" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400 px-1">
            <span>
              Showing <strong className="text-zinc-200">{orders.length}</strong> Purchase Orders. Independent orders can be created directly.
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleExportPOCSV}
                className="text-xs text-zinc-300 hover:text-white font-medium flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer"
                title="Export Purchase Orders to CSV"
              >
                <FileText className="w-3.5 h-3.5 text-amber-400" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsIndependentPO(true);
                  setNewPOSupplierId("");
                  setCreatePOModal(true);
                }}
                className="text-xs text-amber-400 hover:underline font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Independent Purchase Order</span>
              </button>
            </div>
          </div>

          <div className="w-full h-[600px] rounded-xl overflow-hidden border border-zinc-800 shadow-2xl">
            <AgGridReact
              theme={pitchBlackAgTheme}
              rowData={orders}
              columnDefs={poColDefs}
              defaultColDef={defaultColDef}
              animateRows={true}
              pagination={true}
              paginationPageSize={20}
              paginationPageSizeSelector={[10, 20, 50, 100]}
              rowSelection="single"
            />
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 3: SUPPLIER QUOTATIONS (AG-GRID)                          */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "quotations" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400 px-1">
            <span>
              Showing <strong className="text-zinc-200">{quotations.length}</strong> supplier quotations for RFQ comparison.
            </span>
          </div>

          <div className="w-full h-[600px] rounded-xl overflow-hidden border border-zinc-800 shadow-2xl">
            <AgGridReact
              theme={pitchBlackAgTheme}
              rowData={quotations}
              columnDefs={quoteColDefs}
              defaultColDef={defaultColDef}
              animateRows={true}
              pagination={true}
              paginationPageSize={20}
              paginationPageSizeSelector={[10, 20, 50, 100]}
              rowSelection="single"
            />
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 4: REQUISITIONS (PR REGISTRY) (AG-GRID)                   */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "requirements" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400 px-1">
            <span>
              Showing <strong className="text-zinc-200">{requirements.length}</strong> Purchase Requisitions generated from Store shortage or manual entry.
            </span>
            <button
              onClick={() => {
                setIsManualPR(true);
                setCreatePRModal(true);
              }}
              className="text-xs text-amber-400 hover:underline font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Direct Requisition</span>
            </button>
          </div>

          <div className="w-full h-[600px] rounded-xl overflow-hidden border border-zinc-800 shadow-2xl">
            <AgGridReact
              theme={pitchBlackAgTheme}
              rowData={requirements}
              columnDefs={reqColDefs}
              defaultColDef={defaultColDef}
              animateRows={true}
              pagination={true}
              paginationPageSize={20}
              paginationPageSizeSelector={[10, 20, 50, 100]}
              rowSelection="single"
            />
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 5: AUDIT & ACTIVITY LOGS (AG-GRID)                        */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "logs" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400 px-1">
            <span>
              Showing <strong className="text-zinc-200">{auditLogs.length}</strong> immutable audit log entries across the purchase department.
            </span>
          </div>

          <div className="w-full h-[600px] rounded-xl overflow-hidden border border-zinc-800 shadow-2xl">
            <AgGridReact
              theme={pitchBlackAgTheme}
              rowData={auditLogs}
              columnDefs={logColDefs}
              defaultColDef={defaultColDef}
              animateRows={true}
              pagination={true}
              paginationPageSize={25}
              paginationPageSizeSelector={[10, 25, 50, 100]}
              rowSelection="single"
            />
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* DRAWER: DETAILS & AUDIT LOGS                             */}
      {/* ======================================================== */}
      <Drawer
        isOpen={activeDrawer.isOpen}
        onClose={() => setActiveDrawer({ isOpen: false, type: null, title: "", data: null })}
        title={activeDrawer.title}
        maxWidth="lg"
      >
        {activeDrawer.type === "VIEW_ITEM" && activeDrawer.data && (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-amber-400 font-bold text-sm">
                  {activeDrawer.data.pr_number}
                </span>
                <StatusBadge status={activeDrawer.data.status} />
              </div>
              <p className="text-zinc-300 font-medium text-sm">
                {activeDrawer.data.material_name}
              </p>
              <div className="grid grid-cols-2 gap-2 text-zinc-400 pt-1">
                <div>Code: <span className="font-mono text-zinc-200">{activeDrawer.data.material_code || "—"}</span></div>
                <div>Grade: <span className="font-mono text-zinc-200">{activeDrawer.data.material_grade || "—"}</span></div>
                <div>Size: <span className="font-mono text-zinc-200">{activeDrawer.data.material_size || "—"}</span></div>
                <div>Unit: <span className="font-mono text-zinc-200">{activeDrawer.data.unit || "NOS"}</span></div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3">
              <h4 className="font-bold text-zinc-200 uppercase tracking-wider text-[11px]">Quantity Breakdown</h4>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800">
                  <div className="text-[10px] text-zinc-500 uppercase">Required</div>
                  <div className="text-base font-bold font-mono text-zinc-200 mt-1">{activeDrawer.data.required_quantity}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800">
                  <div className="text-[10px] text-zinc-500 uppercase">Available</div>
                  <div className="text-base font-bold font-mono text-zinc-400 mt-1">{activeDrawer.data.available_quantity}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-amber-950/40 border border-amber-800/40">
                  <div className="text-[10px] text-amber-400 uppercase font-bold">Shortage</div>
                  <div className="text-base font-bold font-mono text-amber-300 mt-1">{activeDrawer.data.shortage_quantity}</div>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2">
              <h4 className="font-bold text-zinc-200 uppercase tracking-wider text-[11px]">Procurement & Supplier Info</h4>
              <div className="grid grid-cols-2 gap-3 text-zinc-400">
                <div>
                  Sales Order No.:{" "}
                  {activeDrawer.data.sales_order_id ? (
                    <a
                      href={`/sales-orders/${activeDrawer.data.sales_order_id}`}
                      className="font-mono text-sky-400 hover:underline block mt-0.5 font-semibold"
                      title="Open Sales Order"
                    >
                      {activeDrawer.data.sales_order_number || "View Sales Order"}
                    </a>
                  ) : (
                    <span className="font-mono text-zinc-200 block mt-0.5">{activeDrawer.data.sales_order_number || "Direct Purchase"}</span>
                  )}
                </div>
                <div>Customer: <span className="text-zinc-200 block mt-0.5">{activeDrawer.data.customer_name || "Internal / Stock"}</span></div>
                <div>Supplier: <span className="text-zinc-200 block mt-0.5">{activeDrawer.data.supplier_name || "Not Assigned"}</span></div>
                <div>PO Number: <span className="font-mono text-emerald-400 block mt-0.5">{activeDrawer.data.po_number || "PO Pending"}</span></div>
                <div>Required By: <span className="text-zinc-200 block mt-0.5">{safeDate(activeDrawer.data.required_by_date)}</span></div>
                <div>Expected Inward: <span className="text-zinc-200 block mt-0.5">{safeDate(activeDrawer.data.expected_inward_date)}</span></div>
                <div>Actual Inward: <span className="text-emerald-400 block mt-0.5">{safeDate(activeDrawer.data.actual_inward_date)}</span></div>
                <div>Rejected Qty: <span className="text-rose-400 block mt-0.5 font-mono">{activeDrawer.data.rejected_quantity}</span></div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  setActiveDrawer({ isOpen: false, type: null, title: "", data: null });
                  setSelectedStatus(activeDrawer.data.status || "Purchase Required");
                  setStatusRemarks("");
                  setStatusRemarksError("");
                  setStatusModal({ open: true, item: activeDrawer.data });
                }}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold"
              >
                Update Status
              </button>
            </div>
          </div>
        )}

        {activeDrawer.type === "VIEW_PO" && activeDrawer.data && (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-emerald-400 font-bold text-sm">
                  {activeDrawer.data.po_number}
                </span>
                <StatusBadge status={activeDrawer.data.status} />
              </div>
              <div className="text-zinc-200 font-semibold text-sm">
                Supplier: {activeDrawer.data.supplier?.name || "Supplier"}
              </div>
              <div className="grid grid-cols-2 gap-2 text-zinc-400 pt-1">
                <div>Order Date: <span className="text-zinc-200">{safeDate(activeDrawer.data.order_date)}</span></div>
                <div>Expected Delivery: <span className="text-zinc-200">{safeDate(activeDrawer.data.expected_delivery_date)}</span></div>
                <div>Total Amount: <span className="font-mono text-emerald-400 font-bold">{formatCurrency(activeDrawer.data.total_amount)}</span></div>
                <div>Payment Terms: <span className="text-zinc-200">{activeDrawer.data.payment_terms || "Net 30 Days"}</span></div>
              </div>
            </div>

            {activeDrawer.data.items && activeDrawer.data.items.length > 0 && (
              <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3">
                <h4 className="font-bold text-zinc-200 uppercase tracking-wider text-[11px]">PO Line Items</h4>
                <div className="space-y-2">
                  {activeDrawer.data.items.map((it: any, idx: number) => (
                    <div key={idx} className="p-3 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-between">
                      <div>
                        <div className="text-zinc-200 font-medium">{it.material?.name || `Material #${it.material_id}`}</div>
                        <div className="text-[10px] text-zinc-500 font-mono">Qty: {it.quantity} {it.unit || "NOS"} @ {formatCurrency(it.unit_price)}</div>
                      </div>
                      <div className="font-mono text-emerald-400 font-bold text-xs">
                        {formatCurrency(it.total_price || (it.quantity * it.unit_price))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeDrawer.type === "VIEW_PR" && activeDrawer.data && (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-amber-400 font-bold text-sm">
                  {activeDrawer.data.pr_number}
                </span>
                <StatusBadge status={activeDrawer.data.status} />
              </div>
              <div className="grid grid-cols-2 gap-2 text-zinc-400 pt-1">
                <div>Type: <span className="text-zinc-200">{activeDrawer.data.is_manual ? "Direct / Manual" : "BOM Shortage"}</span></div>
                <div>
                  Sales Order No.:{" "}
                  {activeDrawer.data.sales_order_id ? (
                    <a
                      href={`/sales-orders/${activeDrawer.data.sales_order_id}`}
                      className="font-mono text-sky-400 hover:underline font-semibold"
                      title="Open Sales Order"
                    >
                      {salesOrders.find((s) => s.id === activeDrawer.data.sales_order_id)?.order_number ||
                        `SO-${activeDrawer.data.sales_order_id.slice(0, 8).toUpperCase()}`}
                    </a>
                  ) : (
                    <span className="text-zinc-200">Direct Purchase</span>
                  )}
                </div>
                <div>Required By: <span className="text-zinc-200">{safeDate(activeDrawer.data.required_by_date)}</span></div>
                <div>Created: <span className="text-zinc-200">{safeDate(activeDrawer.data.created_at)}</span></div>
              </div>
            </div>

            {activeDrawer.data.items && activeDrawer.data.items.length > 0 && (
              <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3">
                <h4 className="font-bold text-zinc-200 uppercase tracking-wider text-[11px]">Requirement Items ({activeDrawer.data.items.length})</h4>
                <div className="space-y-2">
                  {activeDrawer.data.items.map((it: any, idx: number) => (
                    <div key={idx} className="p-3 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-between">
                      <div>
                        <div className="text-zinc-200 font-medium">{it.material?.name || `Material #${it.material_id}`}</div>
                        <div className="text-[10px] text-zinc-500 font-mono">Shortage: {it.shortage_quantity} / Req: {it.required_quantity}</div>
                      </div>
                      <StatusBadge status={it.status} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeDrawer.type === "AUDIT_LOGS" && activeDrawer.data && (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between">
              <div>
                <span className="font-mono text-amber-400 font-bold">
                  {activeDrawer.data.pr_number || activeDrawer.data.po_number || "Entity"}
                </span>
                <span className="text-zinc-400 ml-2">
                  {activeDrawer.data.material_name || activeDrawer.data.supplier?.name || ""}
                </span>
              </div>
              <StatusBadge status={activeDrawer.data.status} />
            </div>

            <div className="space-y-2">
              <span className="font-bold uppercase tracking-wider text-[10px] text-zinc-400">
                10-Stage Purchase Lifecycle Progress
              </span>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                {PURCHASE_STATUSES.map((st, i) => {
                  const isCurrent = activeDrawer.data?.status === st;
                  return (
                    <div
                      key={st}
                      className={`p-2 rounded-lg border flex items-center gap-2 ${
                        isCurrent
                          ? "bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold shadow-md"
                          : "bg-zinc-950 text-zinc-500 border-zinc-800"
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-zinc-800 text-[10px] flex items-center justify-center font-mono">
                        {i + 1}
                      </span>
                      <span>{st}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <span className="font-bold uppercase tracking-wider text-[10px] text-zinc-400">
                Recorded Event History
              </span>
              <div className="space-y-2">
                {auditLogs
                  .filter(
                    (log) =>
                      log.entity_id === activeDrawer.data?.id ||
                      (activeDrawer.data?.pr_number && log.details?.includes(activeDrawer.data.pr_number)) ||
                      (activeDrawer.data?.po_number && log.details?.includes(activeDrawer.data.po_number))
                  )
                  .map((log) => (
                    <div key={log.id} className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-amber-400 font-mono">{log.action}</span>
                        <span className="text-zinc-500 font-mono">{formatDateTime(log.timestamp)}</span>
                      </div>
                      <p className="text-zinc-300 text-xs">{log.details}</p>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* ======================================================== */}
      {/* DRAWER 1: UPDATE STATUS (10 STAGES)                      */}
      {/* ======================================================== */}
      <Drawer
        isOpen={statusModal.open}
        onClose={() => setStatusModal({ open: false })}
        title={`Update Status: ${statusModal.item?.material_name || "Shortage Item"}`}
        description="10-Stage Purchase Lifecycle Progression"
        icon={ChevronRight}
        maxWidth="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setStatusModal({ open: false })}
              className="px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-800 text-xs font-semibold cursor-pointer transition-all"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleUpdateStatus}
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold shadow-lg shadow-amber-950/40 cursor-pointer transition-all"
            >
              Confirm Status Transition
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block text-zinc-400 mb-1 font-semibold">Select Target Purchase Status</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200 focus:outline-none focus:border-amber-500 text-sm cursor-pointer"
            >
              {PURCHASE_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {selectedStatus === "PO Released" && (
            <div className="p-3 rounded-xl bg-indigo-950/40 border border-indigo-500/30 text-indigo-300 text-[11px]">
              ℹ Releasing PO will automatically notify Store, Production Planning, and Management as per Business Rule 3.
            </div>
          )}

          {["Material Received", "Accepted"].includes(selectedStatus) && (
            <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-[11px]">
              ℹ Transitioning to Material Received / Accepted triggers Store Inward & inventory stock ledger update.
            </div>
          )}

          {selectedStatus === "Rejected" && (
            <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/30 text-rose-300 text-[11px]">
              ⚠ Rejection will automatically re-open the purchase requirement for the rejected quantity as per Business Rule 4.
            </div>
          )}

          <div>
            <label className="block text-zinc-300 mb-1.5 font-semibold flex items-center justify-between">
              <span>Reason / Remarks for Status Update</span>
              <span className="text-rose-400 font-bold text-xs bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                * Reason Required
              </span>
            </label>
            <textarea
              value={statusRemarks}
              onChange={(e) => {
                setStatusRemarks(e.target.value);
                if (statusRemarksError) setStatusRemarksError("");
              }}
              placeholder="Enter mandatory reason for updating status (e.g., Quotation approved by GM, PO sent to supplier, Material arrived at gate)..."
              className={`w-full p-2.5 bg-zinc-950 border ${
                statusRemarksError
                  ? "border-rose-500 focus:border-rose-400 ring-1 ring-rose-500/40"
                  : "border-zinc-800 focus:border-amber-500"
              } rounded-lg text-zinc-200 focus:outline-none h-24 placeholder:text-zinc-600 transition-colors`}
            />
            {statusRemarksError && (
              <p className="mt-1.5 text-xs text-rose-400 font-medium flex items-center gap-1.5 animate-pulse">
                <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{statusRemarksError}</span>
              </p>
            )}
          </div>
        </div>
      </Drawer>

      {/* ======================================================== */}
      {/* DRAWER 2: REJECT MATERIAL WITH AUTO-REOPEN                */}
      {/* ======================================================== */}
      <Drawer
        isOpen={rejectModal.open}
        onClose={() => setRejectModal({ open: false })}
        title={`Reject Material: ${rejectModal.item?.material_name || "Shortage Item"}`}
        description="Business Rule 4: Auto-reopens shortage requirement for rejected quantity"
        icon={XCircle}
        maxWidth="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setRejectModal({ open: false })}
              className="px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-800 text-xs font-semibold cursor-pointer transition-all"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleRejectMaterial}
              className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-950/40 cursor-pointer transition-all"
            >
              Reject Material & Auto-Reopen PR
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-500/30 text-rose-300">
            <strong className="block mb-1 text-sm">Business Rule 4: Re-opening Requirement</strong>
            Rejected material re-opens the requirement for the rejected quantity automatically.
          </div>

          <div>
            <label className="block text-zinc-400 mb-1 font-semibold">
              Rejected Quantity ({rejectModal.item?.unit || "NOS"})
            </label>
            <input
              type="number"
              min="0.1"
              step="0.1"
              max={rejectModal.item?.required_quantity}
              value={rejectionQty}
              onChange={(e) => setRejectionQty(Number(e.target.value))}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200 focus:outline-none focus:border-rose-500"
            />
          </div>

          <div>
            <label className="block text-zinc-400 mb-1 font-semibold">Rejection Reason</label>
            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Dimensions out of tolerance, surface defects, wrong grade certificate..."
              className="w-full p-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200 focus:outline-none focus:border-rose-500 h-24"
            />
          </div>
        </div>
      </Drawer>

      {/* ======================================================== */}
      {/* DRAWER 3: INWARD TO STORE (PURCHASE -> INWARD -> STORE)   */}
      {/* ======================================================== */}
      <Drawer
        isOpen={inwardModal.open}
        onClose={() => setInwardModal({ open: false })}
        title="Process Material Inward (Purchase → Inward → Store)"
        description="Generate GRN and immediately update store inventory ledger"
        icon={ArrowDownLeft}
        maxWidth="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setInwardModal({ open: false })}
              className="px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-800 text-xs font-semibold cursor-pointer transition-all"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleInwardMaterial}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-950/40 cursor-pointer transition-all"
            >
              Complete Inward to Store
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-emerald-300">
            <strong className="block mb-1 text-sm">Output / Next Step: Material Received → Inward → Store</strong>
            This generates a Goods Receipt Note (GRN) and immediately creates an INWARD entry in the Store inventory ledger.
          </div>

          <div>
            <label className="block text-zinc-400 mb-1 font-semibold">Batch / Heat Number</label>
            <input
              type="text"
              placeholder="e.g. BATCH-2026-X99"
              value={inwardBatch}
              onChange={(e) => setInwardBatch(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200"
            />
          </div>

          <div>
            <label className="block text-zinc-400 mb-1 font-semibold">Supplier Invoice Number</label>
            <input
              type="text"
              placeholder="e.g. INV-SUPP-8472"
              value={inwardInvoice}
              onChange={(e) => setInwardInvoice(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200"
            />
          </div>
        </div>
      </Drawer>

      {/* ======================================================== */}
      {/* DRAWER 4: CREATE PURCHASE ORDER (PO) (INDEPENDENT)        */}
      {/* ======================================================== */}
      <Drawer
        isOpen={createPOModal}
        onClose={() => setCreatePOModal(false)}
        title="Create Purchase Order (PO)"
        description="Direct / Independent PO — Only Supplier is mandatory"
        icon={Receipt}
        maxWidth="xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCreatePOModal(false)}
              className="px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-800 text-xs font-semibold cursor-pointer transition-all"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreatePO}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-950/40 cursor-pointer transition-all"
            >
              Create Purchase Order
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          {/* Toggle: Independent PO vs Linked to Sales Order */}
          <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between">
            <div>
              <span className="font-semibold text-zinc-200 block">Direct / Independent Purchase Order</span>
              <span className="text-[11px] text-zinc-400">
                Only Supplier is mandatory. Sales order link is completely optional.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsIndependentPO(!isIndependentPO)}
              className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors cursor-pointer ${
                isIndependentPO ? "bg-emerald-500" : "bg-zinc-800"
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                  isIndependentPO ? "translate-x-5" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          <div>
            <label className="block text-zinc-400 mb-1 font-semibold">Supplier * (Mandatory)</label>
            <select
              value={newPOSupplierId}
              onChange={(e) => setNewPOSupplierId(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200 focus:outline-none focus:border-emerald-500 cursor-pointer text-sm"
            >
              <option value="">Select Supplier...</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>

          {!isIndependentPO && (
            <div>
              <label className="block text-zinc-400 mb-1 font-semibold">Linked Sales Order (Optional)</label>
              <select
                value={newPOSalesOrderId}
                onChange={(e) => setNewPOSalesOrderId(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200 cursor-pointer"
              >
                <option value="">None / General Stock</option>
                {salesOrders.map((so) => (
                  <option key={so.id} value={so.id}>
                    {so.order_number} — {so.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-zinc-400 mb-1 font-semibold">Expected Delivery Date (Optional)</label>
              <input
                type="date"
                value={newPODeliveryDate}
                onChange={(e) => setNewPODeliveryDate(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200"
              />
            </div>
            <div>
              <label className="block text-zinc-400 mb-1 font-semibold">Payment Terms (Optional)</label>
              <input
                type="text"
                value={newPOPaymentTerms}
                onChange={(e) => setNewPOPaymentTerms(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200"
              />
            </div>
          </div>

          <div>
            <label className="block text-zinc-400 mb-1 font-semibold">Line Items (Optional)</label>
            {newPOItems.map((item, idx) => (
              <div key={idx} className="flex gap-2 items-center mb-2">
                <select
                  value={item.material_id}
                  onChange={(e) => {
                    const updated = [...newPOItems];
                    updated[idx].material_id = e.target.value;
                    setNewPOItems(updated);
                  }}
                  className="flex-1 px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200 cursor-pointer"
                >
                  <option value="">Select Material...</option>
                  {materials.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.code})
                    </option>
                  ))}
                </select>

                <input
                  type="number"
                  min="1"
                  placeholder="Qty"
                  value={item.quantity}
                  onChange={(e) => {
                    const updated = [...newPOItems];
                    updated[idx].quantity = Number(e.target.value);
                    setNewPOItems(updated);
                  }}
                  className="w-20 px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200"
                />

                <input
                  type="number"
                  min="0"
                  placeholder="Price"
                  value={item.unit_price}
                  onChange={(e) => {
                    const updated = [...newPOItems];
                    updated[idx].unit_price = Number(e.target.value);
                    setNewPOItems(updated);
                  }}
                  className="w-24 px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200"
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setNewPOItems([
                  ...newPOItems,
                  { material_id: "", quantity: 1, unit: "NOS", unit_price: 0 },
                ])
              }
              className="text-xs text-emerald-400 hover:underline font-semibold cursor-pointer"
            >
              + Add Another Material
            </button>
          </div>

          <div>
            <label className="block text-zinc-400 mb-1 font-semibold">Remarks (Optional)</label>
            <textarea
              value={newPORemarks}
              onChange={(e) => setNewPORemarks(e.target.value)}
              placeholder="Optional supplier instructions..."
              className="w-full p-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200 h-20"
            />
          </div>
        </div>
      </Drawer>

      {/* ======================================================== */}
      {/* DRAWER 5: CREATE PURCHASE REQUIREMENT (PR)               */}
      {/* ======================================================== */}
      <Drawer
        isOpen={createPRModal}
        onClose={() => setCreatePRModal(false)}
        title="Create Purchase Requirement (PR)"
        description="Direct stock requirement or linked sales order shortage"
        icon={ShoppingCart}
        maxWidth="xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCreatePRModal(false)}
              className="px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-800 text-xs font-semibold cursor-pointer transition-all"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreatePR}
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold shadow-lg shadow-amber-950/40 cursor-pointer transition-all"
            >
              Generate Requisition
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          {/* Toggle: Direct Purchase vs Shortage Based */}
          <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between">
            <div>
              <span className="font-semibold text-zinc-200 block">Direct Stock Requirement</span>
              <span className="text-[11px] text-zinc-400">
                Create requirement independently without linking to a sales order shortage
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsManualPR(!isManualPR)}
              className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors cursor-pointer ${
                isManualPR ? "bg-amber-500" : "bg-zinc-800"
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                  isManualPR ? "translate-x-5" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          {!isManualPR && (
            <div>
              <label className="block text-zinc-400 mb-1 font-semibold">Linked Sales Order *</label>
              <select
                value={newPRSalesOrderId}
                onChange={(e) => setNewPRSalesOrderId(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200 cursor-pointer text-sm"
              >
                <option value="">Select Sales Order...</option>
                {salesOrders.map((so) => (
                  <option key={so.id} value={so.id}>
                    {so.order_number} — {so.title} ({so.customer_name || "Customer"})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-zinc-400 mb-1 font-semibold">Required By Date (Optional)</label>
            <input
              type="date"
              value={newPRRequiredBy}
              onChange={(e) => setNewPRRequiredBy(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200"
            />
          </div>

          <div>
            <label className="block text-zinc-400 mb-1 font-semibold">Material Line Items</label>
            {newPRItems.map((item, idx) => (
              <div key={idx} className="flex gap-2 items-center mb-2">
                <select
                  value={item.material_id}
                  onChange={(e) => {
                    const updated = [...newPRItems];
                    updated[idx].material_id = e.target.value;
                    setNewPRItems(updated);
                  }}
                  className="flex-1 px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200 cursor-pointer"
                >
                  <option value="">Select Material...</option>
                  {materials.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.code}) — {m.grade} {m.size}
                    </option>
                  ))}
                </select>

                <input
                  type="number"
                  min="1"
                  placeholder="Shortage Qty"
                  value={item.required_quantity}
                  onChange={(e) => {
                    const updated = [...newPRItems];
                    updated[idx].required_quantity = Number(e.target.value);
                    updated[idx].shortage_quantity = Number(e.target.value);
                    setNewPRItems(updated);
                  }}
                  className="w-24 px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200"
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setNewPRItems([
                  ...newPRItems,
                  { material_id: "", required_quantity: 1, unit: "NOS", shortage_quantity: 1 },
                ])
              }
              className="text-xs text-amber-400 hover:underline font-semibold cursor-pointer"
            >
              + Add Another Material
            </button>
          </div>

          <div>
            <label className="block text-zinc-400 mb-1 font-semibold">Remarks</label>
            <textarea
              value={newPRRemarks}
              onChange={(e) => setNewPRRemarks(e.target.value)}
              placeholder="Procurement notes..."
              className="w-full p-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200 h-20"
            />
          </div>
        </div>
      </Drawer>

      {/* ======================================================== */}
      {/* DRAWER 6: EDIT SHORTAGE ITEM DETAILS                      */}
      {/* ======================================================== */}
      <Drawer
        isOpen={editItemModal.open}
        onClose={() => setEditItemModal({ open: false })}
        title={`Edit Item: ${editItemModal.item?.material_name || "Shortage Item"}`}
        description="Update required quantities, assigned supplier, and need-by dates"
        icon={Pencil}
        maxWidth="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditItemModal({ open: false })}
              className="px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-800 text-xs font-semibold cursor-pointer transition-all"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveItemEdit}
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold shadow-lg shadow-amber-950/40 cursor-pointer transition-all"
            >
              Save Changes
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-zinc-400 mb-1 font-semibold">Required Qty</label>
              <input
                type="number"
                min="0"
                step="0.1"
                value={editItemReqQty}
                onChange={(e) => setEditItemReqQty(Number(e.target.value))}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200"
              />
            </div>
            <div>
              <label className="block text-zinc-400 mb-1 font-semibold">Available Qty</label>
              <input
                type="number"
                min="0"
                step="0.1"
                value={editItemAvailQty}
                onChange={(e) => setEditItemAvailQty(Number(e.target.value))}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200"
              />
            </div>
            <div>
              <label className="block text-zinc-400 mb-1 font-semibold">Shortage Qty</label>
              <input
                type="number"
                min="0"
                step="0.1"
                value={editItemShortageQty}
                onChange={(e) => setEditItemShortageQty(Number(e.target.value))}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200 font-bold text-amber-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-zinc-400 mb-1 font-semibold">Assigned Supplier</label>
            <select
              value={editItemSupplierId}
              onChange={(e) => setEditItemSupplierId(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200 cursor-pointer"
            >
              <option value="">No Supplier Assigned</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-zinc-400 mb-1 font-semibold">Required By Date</label>
            <input
              type="date"
              value={editItemReqDate}
              onChange={(e) => setEditItemReqDate(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200"
            />
          </div>

          <div>
            <label className="block text-zinc-400 mb-1 font-semibold">Remarks</label>
            <textarea
              value={editItemRemarks}
              onChange={(e) => setEditItemRemarks(e.target.value)}
              placeholder="Internal procurement remarks..."
              className="w-full p-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200 h-20"
            />
          </div>
        </div>
      </Drawer>

      {/* ======================================================== */}
      {/* DRAWER 7: EDIT PO DETAILS                                */}
      {/* ======================================================== */}
      <Drawer
        isOpen={editPOModal.open}
        onClose={() => setEditPOModal({ open: false })}
        title={`Edit Purchase Order: ${editPOModal.po?.po_number || ""}`}
        description="Update expected delivery date, payment terms, or remarks"
        icon={Pencil}
        maxWidth="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditPOModal({ open: false })}
              className="px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-800 text-xs font-semibold cursor-pointer transition-all"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSavePOEdit}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-950/40 cursor-pointer transition-all"
            >
              Save Order Changes
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block text-zinc-400 mb-1 font-semibold">Expected Delivery Date</label>
            <input
              type="date"
              value={editPODeliveryDate}
              onChange={(e) => setEditPODeliveryDate(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200"
            />
          </div>

          <div>
            <label className="block text-zinc-400 mb-1 font-semibold">Payment Terms</label>
            <input
              type="text"
              value={editPOPaymentTerms}
              onChange={(e) => setEditPOPaymentTerms(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200"
            />
          </div>

          <div>
            <label className="block text-zinc-400 mb-1 font-semibold">Remarks</label>
            <textarea
              value={editPORemarks}
              onChange={(e) => setEditPORemarks(e.target.value)}
              placeholder="Order remarks..."
              className="w-full p-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200 h-20"
            />
          </div>
        </div>
      </Drawer>

      {/* ======================================================== */}
      {/* MODAL 8: DELETE CONFIRMATION                             */}
      {/* ======================================================== */}
      {deleteConfirmModal.open && (
        <Modal
          isOpen={deleteConfirmModal.open}
          onClose={() => setDeleteConfirmModal({ open: false })}
          title="Confirm Deletion"
        >
          <div className="space-y-4 text-xs">
            <p className="text-zinc-300">
              Are you sure you want to delete <strong className="text-zinc-100">{deleteConfirmModal.title}</strong>?
            </p>
            <p className="text-rose-400 text-[11px]">
              This action will be permanently logged in the Purchase Department audit logs.
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setDeleteConfirmModal({ open: false })}
                className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
