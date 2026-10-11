"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import {
  Truck,
  Plus,
  ShoppingCart,
  FileText,
  DollarSign,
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
  Edit3,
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
} from "lucide-react";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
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

export default function PurchasePage() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") || "shortages";

  // Tab State
  const [activeTab, setActiveTab] = useState<"shortages" | "orders" | "quotations" | "requirements" | "logs">(
    initialTab as any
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
  const [salesOrders, setSalesOrders] = useState<{ id: string; order_number: string; title: string; customer_name?: string }[]>([]);

  // Modal States
  const [createPRModal, setCreatePRModal] = useState(false);
  const [createPOModal, setCreatePOModal] = useState(false);
  const [createQuoteModal, setCreateQuoteModal] = useState(false);
  const [statusModal, setStatusModal] = useState<{ open: boolean; item?: MaterialShortageItem }>({ open: false });
  const [editItemModal, setEditItemModal] = useState<{ open: boolean; item?: MaterialShortageItem }>({ open: false });
  const [rejectModal, setRejectModal] = useState<{ open: boolean; item?: MaterialShortageItem }>({ open: false });
  const [inwardModal, setInwardModal] = useState<{ open: boolean; item?: MaterialShortageItem; po?: PurchaseOrder }>({ open: false });
  const [historyModal, setHistoryModal] = useState<{ open: boolean; item?: MaterialShortageItem; pr?: PurchaseRequirement }>({ open: false });
  const [deleteConfirmModal, setDeleteConfirmModal] = useState<{ open: boolean; id?: string; type?: "PR" | "ITEM" | "PO" | "QUOTE"; title?: string }>({ open: false });

  // Form States
  const [selectedStatus, setSelectedStatus] = useState<string>("Purchase Required");
  const [statusRemarks, setStatusRemarks] = useState("");
  const [rejectionQty, setRejectionQty] = useState<number>(1);
  const [rejectionReason, setRejectionReason] = useState("");
  const [inwardBatch, setInwardBatch] = useState("");
  const [inwardInvoice, setInwardInvoice] = useState("");

  // Create PR Form State
  const [newPRSalesOrderId, setNewPRSalesOrderId] = useState("");
  const [newPRRequiredBy, setNewPRRequiredBy] = useState("");
  const [newPRRemarks, setNewPRRemarks] = useState("");
  const [newPRItems, setNewPRItems] = useState<{ material_id: string; required_quantity: number; unit: string; shortage_quantity: number }[]>([
    { material_id: "", required_quantity: 1, unit: "NOS", shortage_quantity: 1 },
  ]);

  // Create PO Form State
  const [newPOSupplierId, setNewPOSupplierId] = useState("");
  const [newPOSalesOrderId, setNewPOSalesOrderId] = useState("");
  const [newPODeliveryDate, setNewPODeliveryDate] = useState("");
  const [newPOPaymentTerms, setNewPOPaymentTerms] = useState("Net 30 Days");
  const [newPORemarks, setNewPORemarks] = useState("");
  const [newPOItems, setNewPOItems] = useState<{ material_id: string; quantity: number; unit: string; unit_price: number }[]>([
    { material_id: "", quantity: 1, unit: "NOS", unit_price: 100 },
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

  // Fetch Master Data & Dashboard Data
  const fetchData = async () => {
    try {
      setRefreshing(true);
      const [
        shortagesRes,
        summaryRes,
        ordersRes,
        reqsRes,
        quotesRes,
        logsRes,
        suppsRes,
        matsRes,
        soRes,
      ] = await Promise.allSettled([
        api.get("/purchase/shortages"),
        api.get("/purchase/dashboard"),
        api.get("/purchase/orders"),
        api.get("/purchase/requirements"),
        api.get("/purchase/quotations"),
        api.get("/purchase/audit-logs"),
        api.get("/masters/suppliers"),
        api.get("/masters/materials"),
        api.get("/sales-orders"),
      ]);

      if (shortagesRes.status === "fulfilled" && shortagesRes.value.data?.data) {
        setShortages(shortagesRes.value.data.data);
      }
      if (summaryRes.status === "fulfilled" && summaryRes.value.data?.data) {
        setSummary(summaryRes.value.data.data);
      }
      if (ordersRes.status === "fulfilled" && ordersRes.value.data?.data) {
        setOrders(ordersRes.value.data.data);
      }
      if (reqsRes.status === "fulfilled" && reqsRes.value.data?.data) {
        setRequirements(reqsRes.value.data.data);
      }
      if (quotesRes.status === "fulfilled" && quotesRes.value.data?.data) {
        setQuotations(quotesRes.value.data.data);
      }
      if (logsRes.status === "fulfilled" && logsRes.value.data?.data) {
        setAuditLogs(logsRes.value.data.data);
      }
      if (suppsRes.status === "fulfilled" && suppsRes.value.data?.data) {
        setSuppliers(suppsRes.value.data.data);
      }
      if (matsRes.status === "fulfilled" && matsRes.value.data?.data) {
        setMaterials(matsRes.value.data.data);
      }
      if (soRes.status === "fulfilled" && soRes.value.data?.data) {
        setSalesOrders(soRes.value.data.data);
      }
    } catch (err) {
      console.error("Error loading purchase data:", err);
      showToast("Error loading purchase department data", "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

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

  // Handler: Status Update
  const handleUpdateStatus = async () => {
    if (!statusModal.item) return;
    try {
      await api.put(`/purchase/requirements/items/${statusModal.item.id}/status`, {
        status: selectedStatus,
        remarks: statusRemarks || `Updated to ${selectedStatus}`,
      });
      showToast(`Status updated to '${selectedStatus}'`);
      setStatusModal({ open: false });
      fetchData();
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Failed to update status", "error");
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

  // Handler: Purchase -> Inward -> Store (Business Rule Output / Next Step)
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
  const handleReleasePO = async (poId: string, poNumber: string) => {
    try {
      await api.post(`/purchase/orders/${poId}/release`);
      showToast(
        `PO ${poNumber} released! Notified Store, Production Planning & Management.`,
        "success"
      );
      fetchData();
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Failed to release PO", "error");
    }
  };

  // Handler: Create PR
  const handleCreatePR = async () => {
    if (!newPRSalesOrderId) {
      showToast("Please select a Sales Order", "error");
      return;
    }
    try {
      await api.post("/purchase/requirements", {
        sales_order_id: newPRSalesOrderId,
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

  // Handler: Create PO
  const handleCreatePO = async () => {
    if (!newPOSupplierId) {
      showToast("Please select a Supplier", "error");
      return;
    }
    try {
      await api.post("/purchase/orders", {
        supplier_id: newPOSupplierId,
        sales_order_id: newPOSalesOrderId || null,
        expected_delivery_date: newPODeliveryDate ? new Date(newPODeliveryDate).toISOString() : null,
        payment_terms: newPOPaymentTerms,
        remarks: newPORemarks,
        items: newPOItems.filter((i) => i.material_id),
      });
      showToast("Purchase Order created successfully!", "success");
      setCreatePOModal(false);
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
              : "bg-slate-900/90 text-slate-200 border-slate-700"
          }`}
        >
          {toast.type === "success" && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
          {toast.type === "error" && <AlertTriangle className="w-5 h-5 text-rose-400" />}
          {toast.type === "info" && <Info className="w-5 h-5 text-blue-400" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-slate-900/90 to-amber-950/30 p-6 rounded-2xl border border-slate-800 shadow-xl">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black tracking-tight text-slate-100">
                  Purchase Department
                </h1>
                <Badge variant="warning" size="sm">
                  Module 5
                </Badge>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Material Shortage Requisitions, 10-Stage Purchase Lifecycle, Delay Tracking & Store Inward
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => setCreatePRModal(true)}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center gap-1.5 shadow-lg shadow-amber-500/20 transition-all hover:scale-105"
          >
            <Plus className="w-4 h-4" />
            New Purchase Requirement (PR)
          </button>
          <button
            onClick={() => setCreatePOModal(true)}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5 shadow-lg shadow-emerald-600/20 transition-all hover:scale-105"
          >
            <ShoppingCart className="w-4 h-4" />
            Create PO
          </button>
          <button
            onClick={fetchData}
            disabled={refreshing}
            className="p-2 text-slate-400 hover:text-slate-100 bg-slate-800/80 hover:bg-slate-800 border border-slate-700 rounded-xl transition-colors"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-amber-400" : ""}`} />
          </button>
        </div>
      </div>

      {/* KPI Stats Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-medium uppercase tracking-wider">Total Shortages</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-slate-100">
            {summary?.total_shortages ?? shortages.length}
          </div>
          <div className="text-[10px] text-amber-400/90 mt-1">From Store Checks</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-medium uppercase tracking-wider">Purchase Delay</span>
            <Clock className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-black text-rose-400">
            {summary?.delayed_count ?? shortages.filter((s) => s.is_delayed).length}
          </div>
          <div className="text-[10px] text-rose-400/90 mt-1">Past Required By Date</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-medium uppercase tracking-wider">PO Released</span>
            <ShoppingCart className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-black text-indigo-400">
            {summary?.po_released_count ?? shortages.filter((s) => s.status === "PO Released").length}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Notified to Store/Planning</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-medium uppercase tracking-wider">In Transit</span>
            <Truck className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-black text-cyan-400">
            {summary?.in_transit_count ?? shortages.filter((s) => s.status === "Material In Transit").length}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Awaiting Delivery</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-medium uppercase tracking-wider">Accepted / Store</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-400">
            {summary?.accepted_count ?? shortages.filter((s) => s.status === "Accepted").length}
          </div>
          <div className="text-[10px] text-emerald-400/90 mt-1">Inward Completed</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-medium uppercase tracking-wider">Total PO Value</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-xl font-black text-slate-100">
            {formatCurrency(summary?.total_po_value ?? orders.reduce((sum, o) => sum + (o.total_amount || 0), 0))}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">{orders.length} Orders Active</div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-800 gap-2 overflow-x-auto pb-1 text-xs font-semibold">
        <button
          onClick={() => setActiveTab("shortages")}
          className={`px-4 py-2.5 rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
            activeTab === "shortages"
              ? "border-amber-400 text-amber-400 bg-amber-500/5 font-bold"
              : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          Material Shortages Dashboard ({shortages.length})
        </button>

        <button
          onClick={() => setActiveTab("orders")}
          className={`px-4 py-2.5 rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
            activeTab === "orders"
              ? "border-emerald-400 text-emerald-400 bg-emerald-500/5 font-bold"
              : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"
          }`}
        >
          <ShoppingCart className="w-4 h-4" />
          Purchase Orders (PO) ({orders.length})
        </button>

        <button
          onClick={() => setActiveTab("quotations")}
          className={`px-4 py-2.5 rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
            activeTab === "quotations"
              ? "border-blue-400 text-blue-400 bg-blue-500/5 font-bold"
              : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"
          }`}
        >
          <Receipt className="w-4 h-4" />
          Supplier Quotations & RFQ ({quotations.length})
        </button>

        <button
          onClick={() => setActiveTab("requirements")}
          className={`px-4 py-2.5 rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
            activeTab === "requirements"
              ? "border-purple-400 text-purple-400 bg-purple-500/5 font-bold"
              : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"
          }`}
        >
          <Layers className="w-4 h-4" />
          Requisitions (PR Registry) ({requirements.length})
        </button>

        <button
          onClick={() => setActiveTab("logs")}
          className={`px-4 py-2.5 rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
            activeTab === "logs"
              ? "border-cyan-400 text-cyan-400 bg-cyan-500/5 font-bold"
              : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"
          }`}
        >
          <History className="w-4 h-4" />
          Activity & Audit Logs ({auditLogs.length})
        </button>
      </div>

      {/* ======================================================== */}
      {/* TAB 1: MATERIAL SHORTAGES DASHBOARD (16 SPEC FIELDS)     */}
      {/* ======================================================== */}
      {activeTab === "shortages" && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search PR No, SO No, Customer, Material, Supplier, PO..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-amber-500"
              >
                <option value="ALL">All Purchase Statuses</option>
                {PURCHASE_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={delayedOnly}
                  onChange={(e) => setDelayedOnly(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-900 text-rose-500 focus:ring-0"
                />
                <span className="text-rose-400 font-medium">Show Delayed Items Only</span>
              </label>

              <span className="text-slate-500 text-[11px]">
                Showing {filteredShortages.length} of {shortages.length}
              </span>
            </div>
          </div>

          {/* 16-Field Table */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/40 overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/70 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                    <th className="p-3.5">PR Number</th>
                    <th className="p-3.5">Sales Order & Customer</th>
                    <th className="p-3.5">Material & Spec</th>
                    <th className="p-3.5 text-center">Quantities (Req / Avail / Short)</th>
                    <th className="p-3.5">Required By</th>
                    <th className="p-3.5">Supplier & PO</th>
                    <th className="p-3.5">Inward Dates</th>
                    <th className="p-3.5 text-center">Purchase Status</th>
                    <th className="p-3.5 text-center">Delay Attribution</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredShortages.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-slate-500">
                        {loading ? "Loading material shortages..." : "No material shortages found matching filters."}
                      </td>
                    </tr>
                  ) : (
                    filteredShortages.map((item) => (
                      <tr
                        key={item.id}
                        className={`hover:bg-slate-800/30 transition-colors ${
                          item.is_delayed ? "bg-rose-950/10" : ""
                        }`}
                      >
                        {/* 1. PR Number */}
                        <td className="p-3.5 font-mono font-bold text-amber-400">
                          {item.pr_number}
                          {item.rejected_quantity > 0 && (
                            <span className="block text-[10px] text-rose-400 mt-0.5">
                              Rejected: {item.rejected_quantity}
                            </span>
                          )}
                        </td>

                        {/* 2 & 3. SO Number & Customer */}
                        <td className="p-3.5">
                          <div className="font-semibold text-slate-200">{item.sales_order_number}</div>
                          <div className="text-[11px] text-slate-400 truncate max-w-[140px]">
                            {item.customer_name || "N/A"}
                          </div>
                        </td>

                        {/* 4, 5, 6. Material, Grade, Size */}
                        <td className="p-3.5">
                          <div className="font-bold text-slate-200">{item.material_name}</div>
                          <div className="text-[11px] text-slate-400">
                            Grade: <span className="text-slate-300">{item.material_grade || "N/A"}</span> • Size:{" "}
                            <span className="text-slate-300">{item.material_size || "N/A"}</span>
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono mt-0.5">{item.material_code}</div>
                        </td>

                        {/* 7, 8, 9. Required, Available, Shortage Qty */}
                        <td className="p-3.5 text-center">
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px]">
                            <span className="text-slate-400" title="Required">
                              {item.required_quantity}
                            </span>
                            <span className="text-slate-600">/</span>
                            <span className="text-emerald-400 font-medium" title="Available in Store">
                              {item.available_quantity}
                            </span>
                            <span className="text-slate-600">/</span>
                            <span className="text-amber-400 font-bold" title="Shortage Quantity">
                              {item.shortage_quantity} {item.unit}
                            </span>
                          </div>
                        </td>

                        {/* 10. Required By Date */}
                        <td className="p-3.5">
                          <div className="font-medium text-slate-200">
                            {item.required_by_date ? formatDate(item.required_by_date) : "N/A"}
                          </div>
                        </td>

                        {/* 11, 12, 13. Supplier, PO Number, PO Date */}
                        <td className="p-3.5">
                          <div className="font-medium text-slate-300">
                            {item.supplier_name ? (
                              <span className="text-emerald-300 flex items-center gap-1">
                                <Building2 className="w-3 h-3" />
                                {item.supplier_name}
                              </span>
                            ) : (
                              <span className="text-slate-500 italic">Unassigned</span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                            {item.po_number ? (
                              <span className="text-cyan-400">
                                {item.po_number}
                                {item.po_date && ` (${formatDate(item.po_date)})`}
                              </span>
                            ) : (
                              <span className="text-slate-600">PO Pending</span>
                            )}
                          </div>
                        </td>

                        {/* 14, 15. Expected Inward Date & Actual Inward Date */}
                        <td className="p-3.5">
                          <div className="text-[11px] text-slate-400">
                            Exp:{" "}
                            <span className="text-slate-300">
                              {item.expected_inward_date ? formatDate(item.expected_inward_date) : "TBD"}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Act:{" "}
                            <span className={item.actual_inward_date ? "text-emerald-400 font-medium" : "text-slate-600"}>
                              {item.actual_inward_date ? formatDate(item.actual_inward_date) : "Pending"}
                            </span>
                          </div>
                        </td>

                        {/* 16. Purchase Status (10 States) */}
                        <td className="p-3.5 text-center">
                          <button
                            onClick={() => {
                              setSelectedStatus(item.status);
                              setStatusRemarks("");
                              setStatusModal({ open: true, item });
                            }}
                            className="inline-block"
                            title="Click to update status"
                          >
                            <span
                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all hover:scale-105 cursor-pointer ${
                                item.status === "Accepted"
                                  ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                                  : item.status === "Rejected"
                                  ? "bg-rose-500/20 text-rose-400 border-rose-500/30"
                                  : item.status === "PO Released"
                                  ? "bg-indigo-500/20 text-indigo-400 border-indigo-500/30"
                                  : item.status === "Material In Transit"
                                  ? "bg-cyan-500/20 text-cyan-400 border-cyan-500/30"
                                  : item.status === "Material Received"
                                  ? "bg-blue-500/20 text-blue-400 border-blue-500/30"
                                  : item.status === "QC/Inspection Pending"
                                  ? "bg-purple-500/20 text-purple-400 border-purple-500/30"
                                  : "bg-amber-500/15 text-amber-400 border-amber-500/30"
                              }`}
                            >
                              {item.status}
                            </span>
                          </button>
                        </td>

                        {/* Delay Measurement Attributed to Purchase */}
                        <td className="p-3.5 text-center">
                          {item.is_delayed ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                              <Clock className="w-3 h-3" />
                              Delay: +{item.delay_days}d
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              <Check className="w-3 h-3" />
                              On Schedule
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="p-3.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Inward Button (if in transit / received) */}
                            {["Material In Transit", "Material Received", "QC/Inspection Pending"].includes(item.status) && (
                              <button
                                onClick={() => setInwardModal({ open: true, item })}
                                className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 border border-emerald-500/30"
                                title="Inward to Store (GRN)"
                              >
                                <ArrowDownLeft className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* Reject Button (reopens requirement) */}
                            {["Material Received", "QC/Inspection Pending", "Material In Transit"].includes(item.status) && (
                              <button
                                onClick={() => {
                                  setRejectionQty(item.shortage_quantity || item.required_quantity);
                                  setRejectModal({ open: true, item });
                                }}
                                className="p-1.5 rounded-lg bg-rose-500/20 text-rose-400 hover:bg-rose-500/30 border border-rose-500/30"
                                title="QC Rejection (Auto-reopens requirement)"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* Edit Item */}
                            <button
                              onClick={() => setEditItemModal({ open: true, item })}
                              className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700"
                              title="Edit Shortage Item"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>

                            {/* View History */}
                            <button
                              onClick={() => setHistoryModal({ open: true, item })}
                              className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700"
                              title="View Status History"
                            >
                              <History className="w-3.5 h-3.5" />
                            </button>

                            {/* Delete Item */}
                            <button
                              onClick={() =>
                                setDeleteConfirmModal({
                                  open: true,
                                  id: item.id,
                                  type: "ITEM",
                                  title: `Shortage Item for ${item.material_name}`,
                                })
                              }
                              className="p-1.5 rounded-lg bg-slate-800 text-rose-400 hover:bg-rose-950/40 border border-slate-700"
                              title="Delete Item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: PURCHASE ORDERS (PO REGISTRY & INWARD)             */}
      {/* ======================================================== */}
      {activeTab === "orders" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-emerald-400" />
              Purchase Orders Registry ({orders.length})
            </h3>
            <button
              onClick={() => setCreatePOModal(true)}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              New Purchase Order
            </button>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/40 overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/70 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                    <th className="p-3.5">PO Number</th>
                    <th className="p-3.5">Supplier</th>
                    <th className="p-3.5">Linked SO</th>
                    <th className="p-3.5">Order Date</th>
                    <th className="p-3.5">Expected Delivery</th>
                    <th className="p-3.5 text-right">Total Amount</th>
                    <th className="p-3.5 text-center">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-500">
                        No purchase orders created yet.
                      </td>
                    </tr>
                  ) : (
                    orders.map((po) => (
                      <tr key={po.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="p-3.5 font-mono font-bold text-emerald-400">{po.po_number}</td>
                        <td className="p-3.5 font-semibold text-slate-200">
                          {po.supplier?.name || "Supplier ID: " + po.supplier_id}
                        </td>
                        <td className="p-3.5 font-mono text-slate-400">{po.sales_order_id ? po.sales_order_id.slice(0, 8) : "General"}</td>
                        <td className="p-3.5 text-slate-300">{formatDate(po.order_date)}</td>
                        <td className="p-3.5 text-slate-300">
                          {po.expected_delivery_date ? formatDate(po.expected_delivery_date) : "TBD"}
                        </td>
                        <td className="p-3.5 text-right font-bold text-slate-100">
                          {formatCurrency(po.total_amount || 0)}
                        </td>
                        <td className="p-3.5 text-center">
                          <StatusBadge status={po.status} />
                        </td>
                        <td className="p-3.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Release PO Button */}
                            {po.status === "PO_PENDING" && (
                              <button
                                onClick={() => handleReleasePO(po.id, po.po_number)}
                                className="px-2.5 py-1 rounded-lg bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30 border border-indigo-500/30 font-semibold flex items-center gap-1"
                                title="Release PO & Notify Departments"
                              >
                                <Send className="w-3 h-3" />
                                Release PO
                              </button>
                            )}

                            {/* Inward PO Button */}
                            {["PO_RELEASED", "IN_TRANSIT"].includes(po.status) && (
                              <button
                                onClick={() => setInwardModal({ open: true, po })}
                                className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/30 font-semibold flex items-center gap-1"
                                title="Inward PO items to Store"
                              >
                                <ArrowDownLeft className="w-3 h-3" />
                                Receive / Inward
                              </button>
                            )}

                            {/* Delete PO */}
                            <button
                              onClick={() =>
                                setDeleteConfirmModal({
                                  open: true,
                                  id: po.id,
                                  type: "PO",
                                  title: `Purchase Order ${po.po_number}`,
                                })
                              }
                              className="p-1.5 rounded-lg bg-slate-800 text-rose-400 hover:bg-rose-950/40 border border-slate-700"
                              title="Delete PO"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 3: SUPPLIER QUOTATIONS & RFQ                         */}
      {/* ======================================================== */}
      {activeTab === "quotations" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-blue-400" />
              Supplier Quotations & Bidding ({quotations.length})
            </h3>
            <button
              onClick={() => setCreateQuoteModal(true)}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Record Quotation
            </button>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/40 overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/70 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                    <th className="p-3.5">Supplier</th>
                    <th className="p-3.5">Material</th>
                    <th className="p-3.5 text-right">Quantity</th>
                    <th className="p-3.5 text-right">Unit Price</th>
                    <th className="p-3.5 text-right">Total Price</th>
                    <th className="p-3.5 text-center">Delivery Days</th>
                    <th className="p-3.5 text-center">Validity</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {quotations.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-500">
                        No supplier quotations recorded yet.
                      </td>
                    </tr>
                  ) : (
                    quotations.map((q) => (
                      <tr key={q.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="p-3.5 font-semibold text-slate-200">
                          {q.supplier?.name || q.supplier_id}
                        </td>
                        <td className="p-3.5 text-slate-300">{q.material?.name || q.material_id}</td>
                        <td className="p-3.5 text-right">{q.quantity}</td>
                        <td className="p-3.5 text-right font-mono text-slate-300">{formatCurrency(q.unit_price)}</td>
                        <td className="p-3.5 text-right font-mono font-bold text-emerald-400">
                          {formatCurrency(q.total_price)}
                        </td>
                        <td className="p-3.5 text-center text-slate-400">{q.delivery_days ? `${q.delivery_days} days` : "N/A"}</td>
                        <td className="p-3.5 text-center text-slate-400">{q.validity_days ? `${q.validity_days} days` : "N/A"}</td>
                        <td className="p-3.5 text-right">
                          <button
                            onClick={() =>
                              setDeleteConfirmModal({
                                open: true,
                                id: q.id,
                                type: "QUOTE",
                                title: `Quotation from ${q.supplier?.name || "Supplier"}`,
                              })
                            }
                            className="p-1.5 rounded-lg bg-slate-800 text-rose-400 hover:bg-rose-950/40 border border-slate-700"
                            title="Delete Quote"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 4: REQUISITIONS (PR REGISTRY)                        */}
      {/* ======================================================== */}
      {activeTab === "requirements" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Layers className="w-4 h-4 text-purple-400" />
              Purchase Requisitions (PR Registry) ({requirements.length})
            </h3>
            <button
              onClick={() => setCreatePRModal(true)}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              New PR
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {requirements.map((pr) => (
              <div
                key={pr.id}
                className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3 hover:border-slate-700 transition-all shadow-lg"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-amber-400 text-sm">{pr.pr_number}</span>
                    <Badge variant="secondary" size="sm">
                      {pr.status}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() =>
                        setDeleteConfirmModal({
                          open: true,
                          id: pr.id,
                          type: "PR",
                          title: `PR ${pr.pr_number}`,
                        })
                      }
                      className="p-1 rounded-lg text-slate-500 hover:text-rose-400"
                      title="Delete PR"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="text-xs text-slate-400 flex items-center justify-between">
                  <span>Linked SO: <span className="font-mono text-slate-200">{pr.sales_order_id.slice(0, 8)}</span></span>
                  <span>Needed by: {pr.required_by_date ? formatDate(pr.required_by_date) : "N/A"}</span>
                </div>

                {pr.remarks && <p className="text-xs text-slate-400 italic">“{pr.remarks}”</p>}

                {/* Items in PR */}
                <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Required Shortage Items ({pr.items?.length || 0})
                  </span>
                  {pr.items?.map((it) => (
                    <div
                      key={it.id}
                      className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/60 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-200">{it.material?.name || it.material_id}</div>
                        <div className="text-[10px] text-slate-400">
                          Shortage: <span className="text-amber-400 font-bold">{it.shortage_quantity} {it.unit}</span> •
                          Status: <span className="text-slate-300 font-medium">{it.status}</span>
                        </div>
                      </div>
                      <StatusBadge status={it.status} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 5: AUDIT & ACTIVITY LOGS                             */}
      {/* ======================================================== */}
      {activeTab === "logs" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <History className="w-4 h-4 text-cyan-400" />
              Purchase Department Activity & Audit Trail ({auditLogs.length})
            </h3>
            <button
              onClick={fetchData}
              className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh Logs
            </button>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4 space-y-3">
            {auditLogs.length === 0 ? (
              <div className="text-center p-8 text-slate-500 text-xs">No audit logs recorded yet.</div>
            ) : (
              auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-cyan-400 uppercase tracking-wider text-[10px]">
                        [{log.action}]
                      </span>
                      <span className="font-semibold text-slate-200">{log.entity_type}</span>
                      <span className="text-slate-500 font-mono text-[11px]">{log.entity_id.slice(0, 8)}</span>
                    </div>
                    <p className="text-slate-400">{log.details || "No details"}</p>
                    {log.old_value && log.new_value && (
                      <div className="text-[11px] text-slate-500">
                        Changed from <span className="text-rose-400">{log.old_value}</span> to{" "}
                        <span className="text-emerald-400 font-semibold">{log.new_value}</span>
                      </div>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 whitespace-nowrap">
                    {formatDateTime(log.timestamp)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 1: UPDATE STATUS (10 STAGES)                       */}
      {/* ======================================================== */}
      {statusModal.open && statusModal.item && (
        <Modal
          isOpen={statusModal.open}
          onClose={() => setStatusModal({ open: false })}
          title={`Update Purchase Status: ${statusModal.item.material_name}`}
        >
          <div className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Select Target Purchase Status</label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-amber-500 text-sm"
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
                ℹ Transitioning to Material Received / Accepted triggers Store Inward & inventory stock update.
              </div>
            )}

            {selectedStatus === "Rejected" && (
              <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/30 text-rose-300 text-[11px]">
                ⚠ Rejection will automatically re-open the purchase requirement for the rejected quantity as per Business Rule 4.
              </div>
            )}

            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Remarks / Notes</label>
              <textarea
                value={statusRemarks}
                onChange={(e) => setStatusRemarks(e.target.value)}
                placeholder="Optional notes or supplier reference..."
                className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-amber-500 h-20"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setStatusModal({ open: false })}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateStatus}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
              >
                Confirm Status Transition
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ======================================================== */}
      {/* MODAL 2: REJECT MATERIAL WITH AUTO-REOPEN                 */}
      {/* ======================================================== */}
      {rejectModal.open && rejectModal.item && (
        <Modal
          isOpen={rejectModal.open}
          onClose={() => setRejectModal({ open: false })}
          title={`Reject Material: ${rejectModal.item.material_name}`}
        >
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-500/30 text-rose-300">
              <strong className="block mb-1 text-sm">Business Rule 4: Re-opening Requirement</strong>
              Rejected material re-opens the requirement for the rejected quantity automatically.
            </div>

            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Rejected Quantity ({rejectModal.item.unit})</label>
              <input
                type="number"
                min="0.1"
                step="0.1"
                max={rejectModal.item.required_quantity}
                value={rejectionQty}
                onChange={(e) => setRejectionQty(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-rose-500"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Rejection Reason</label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g. Dimensions out of tolerance, surface defects, wrong grade certificate..."
                className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-rose-500 h-24"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setRejectModal({ open: false })}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleRejectMaterial}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold"
              >
                Reject Material & Auto-Reopen PR
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ======================================================== */}
      {/* MODAL 3: INWARD TO STORE (PURCHASE -> INWARD -> STORE)    */}
      {/* ======================================================== */}
      {inwardModal.open && (
        <Modal
          isOpen={inwardModal.open}
          onClose={() => setInwardModal({ open: false })}
          title="Process Material Inward (Purchase → Inward → Store)"
        >
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-emerald-300">
              <strong className="block mb-1 text-sm">Output / Next Step: Material Received → Inward → Store</strong>
              This will generate a Goods Receipt Note (GRN) and update the Store inventory ledger immediately.
            </div>

            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Batch / Heat Number</label>
              <input
                type="text"
                placeholder="e.g. BATCH-2026-X99"
                value={inwardBatch}
                onChange={(e) => setInwardBatch(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Supplier Invoice Number</label>
              <input
                type="text"
                placeholder="e.g. INV-SUPP-8472"
                value={inwardInvoice}
                onChange={(e) => setInwardInvoice(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setInwardModal({ open: false })}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleInwardMaterial}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
              >
                Complete Inward to Store
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ======================================================== */}
      {/* MODAL 4: CREATE PURCHASE REQUIREMENT (PR)                */}
      {/* ======================================================== */}
      {createPRModal && (
        <Modal
          isOpen={createPRModal}
          onClose={() => setCreatePRModal(false)}
          title="Create New Purchase Requirement (PR)"
        >
          <div className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Linked Sales Order *</label>
              <select
                value={newPRSalesOrderId}
                onChange={(e) => setNewPRSalesOrderId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200"
              >
                <option value="">Select Sales Order...</option>
                {salesOrders.map((so) => (
                  <option key={so.id} value={so.id}>
                    {so.order_number} — {so.title} ({so.customer_name || "Customer"})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Required By Date</label>
              <input
                type="date"
                value={newPRRequiredBy}
                onChange={(e) => setNewPRRequiredBy(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Material Line Items</label>
              {newPRItems.map((item, idx) => (
                <div key={idx} className="flex gap-2 items-center mb-2">
                  <select
                    value={item.material_id}
                    onChange={(e) => {
                      const updated = [...newPRItems];
                      updated[idx].material_id = e.target.value;
                      setNewPRItems(updated);
                    }}
                    className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200"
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
                    className="w-24 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200"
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
                className="text-xs text-amber-400 hover:underline font-semibold"
              >
                + Add Another Material
              </button>
            </div>

            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Remarks</label>
              <textarea
                value={newPRRemarks}
                onChange={(e) => setNewPRRemarks(e.target.value)}
                placeholder="Procurement notes..."
                className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 h-16"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setCreatePRModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleCreatePR}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
              >
                Generate Purchase Requirement
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ======================================================== */}
      {/* MODAL 5: CREATE PURCHASE ORDER (PO)                      */}
      {/* ======================================================== */}
      {createPOModal && (
        <Modal
          isOpen={createPOModal}
          onClose={() => setCreatePOModal(false)}
          title="Create New Purchase Order (PO)"
        >
          <div className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Supplier *</label>
              <select
                value={newPOSupplierId}
                onChange={(e) => setNewPOSupplierId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200"
              >
                <option value="">Select Supplier...</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Linked Sales Order (Optional)</label>
              <select
                value={newPOSalesOrderId}
                onChange={(e) => setNewPOSalesOrderId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200"
              >
                <option value="">General Stock Order</option>
                {salesOrders.map((so) => (
                  <option key={so.id} value={so.id}>
                    {so.order_number} — {so.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Expected Delivery Date</label>
                <input
                  type="date"
                  value={newPODeliveryDate}
                  onChange={(e) => setNewPODeliveryDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Payment Terms</label>
                <input
                  type="text"
                  value={newPOPaymentTerms}
                  onChange={(e) => setNewPOPaymentTerms(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Items & Pricing</label>
              {newPOItems.map((item, idx) => (
                <div key={idx} className="flex gap-2 items-center mb-2">
                  <select
                    value={item.material_id}
                    onChange={(e) => {
                      const updated = [...newPOItems];
                      updated[idx].material_id = e.target.value;
                      setNewPOItems(updated);
                    }}
                    className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200"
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
                    className="w-20 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200"
                  />

                  <input
                    type="number"
                    min="0"
                    placeholder="Unit Price"
                    value={item.unit_price}
                    onChange={(e) => {
                      const updated = [...newPOItems];
                      updated[idx].unit_price = Number(e.target.value);
                      setNewPOItems(updated);
                    }}
                    className="w-24 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setCreatePOModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleCreatePO}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
              >
                Release Purchase Order
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ======================================================== */}
      {/* MODAL 6: DELETE CONFIRMATION                             */}
      {/* ======================================================== */}
      {deleteConfirmModal.open && (
        <Modal
          isOpen={deleteConfirmModal.open}
          onClose={() => setDeleteConfirmModal({ open: false })}
          title="Confirm Deletion"
        >
          <div className="space-y-4 text-xs">
            <p className="text-slate-300">
              Are you sure you want to delete <strong className="text-slate-100">{deleteConfirmModal.title}</strong>?
            </p>
            <p className="text-rose-400 text-[11px]">
              This action will be permanently recorded in the Purchase Department audit log.
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setDeleteConfirmModal({ open: false })}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700"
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

      {/* ======================================================== */}
      {/* MODAL 7: ITEM HISTORY & AUDIT LOGS                       */}
      {/* ======================================================== */}
      {historyModal.open && historyModal.item && (
        <Modal
          isOpen={historyModal.open}
          onClose={() => setHistoryModal({ open: false })}
          title={`History & Lifecycle: ${historyModal.item.material_name}`}
        >
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between">
              <div>
                <span className="font-mono text-amber-400 font-bold">{historyModal.item.pr_number}</span>
                <span className="text-slate-400 ml-2">Linked: {historyModal.item.sales_order_number}</span>
              </div>
              <StatusBadge status={historyModal.item.status} />
            </div>

            <div className="space-y-2">
              <span className="font-bold uppercase tracking-wider text-[10px] text-slate-400">
                10-Stage Purchase Lifecycle Progress
              </span>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                {PURCHASE_STATUSES.map((st, i) => {
                  const isCurrent = historyModal.item?.status === st;
                  return (
                    <div
                      key={st}
                      className={`p-2 rounded-lg border flex items-center gap-2 ${
                        isCurrent
                          ? "bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold"
                          : "bg-slate-950 text-slate-500 border-slate-800"
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-slate-800 text-[10px] flex items-center justify-center">
                        {i + 1}
                      </span>
                      <span>{st}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setHistoryModal({ open: false })}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
