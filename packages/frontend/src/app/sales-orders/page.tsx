"use client";

import React, { useState, useMemo, useRef, useCallback, useEffect } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  Plus,
  Search,
  Download,
  Calendar,
  Building,
  UploadCloud,
  FileText,
  AlertCircle,
  CheckCircle2,
  Paperclip,
  Compass,
  ArrowRight,
  Filter,
  RefreshCw,
  Sparkles,
  Pencil,
  Trash2,
  Eye,
  AlertTriangle,
  Loader2,
  History,
  MoreVertical,
  Lock,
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
import { Drawer } from "@/components/ui/Drawer";
import { Modal } from "@/components/ui/Modal";
import api from "@/lib/api";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import { SalesOrder, Priority } from "@/types";

// Helper to map backend database response to frontend SalesOrder
function mapBackendOrderToFrontend(o: any): SalesOrder {
  return {
    id: o.id,
    order_number: o.order_number,
    customer_id: o.customer_id,
    customer_name: o.customer_name || o.customer?.company_name || "Unknown",
    customer_contact: o.customer_contact || o.customer?.phone || o.customer?.mobile || "",
    po_number: o.customer_po_number || o.po_number || "",
    po_date: o.po_date || "",
    order_date: o.order_date || o.created_at,
    title: o.title,
    product_description: o.description || o.title,
    status: o.status,
    priority: (o.priority || "MEDIUM") as Priority,
    current_stage: o.current_stage || (o.status === "CONFIRMED" ? "DESIGN DEPARTMENT (CAD Drafting)" : o.status),
    total_amount: o.total_amount || 0,
    quantity: o.quantity || 1,
    unit: o.items?.[0]?.unit || o.unit || "NOS",
    original_delivery_date: o.original_delivery_date,
    current_delivery_date: o.revised_delivery_date || o.original_delivery_date,
    required_delivery_date: o.original_delivery_date,
    sales_person: o.sales_person || "",
    quotation_reference: o.quotation_reference || (o.items?.[0]?.remarks?.includes("Quotation Ref:") ? o.items[0].remarks.replace("Quotation Ref:", "").trim() : (o.sales_person ? `Ref: ${o.sales_person}` : `QT-${o.order_number?.replace("SO-", "") || "2026-REF"}`)),
    item_type: o.specifications || o.items?.[0]?.specifications || o.item_type || (o.title?.toLowerCase().includes("vessel") ? "Pressure Vessel" : o.title?.toLowerCase().includes("exchanger") ? "Heat Exchanger" : o.title?.toLowerCase().includes("tray") ? "Distillation Column" : "Custom Equipment"),
    special_instructions: o.remarks || "",
    attachment_name: o.attachment_name || "",
    revision_count: o.revision_count || 0,
    created_at: o.created_at,
    updated_at: o.updated_at,
    items: o.items || [],
  };
}

function safeIsoDate(val: string | undefined): string {
  if (!val) return new Date().toISOString();
  try {
    const d = new Date(val);
    if (!isNaN(d.getTime())) {
      return d.toISOString();
    }
  } catch {}
  return new Date().toISOString();
}

// Register AG Grid Community modules
ModuleRegistry.registerModules([AllCommunityModule]);

// AG Grid custom Pitch-Black theme
const pitchBlackAgTheme = themeQuartz.withPart(colorSchemeDark).withParams({
  backgroundColor: "#09090b",
  foregroundColor: "#f4f4f5",
  headerBackgroundColor: "#121215",
  headerTextColor: "#a1a1aa",
  borderColor: "#27272a",
  rowBorder: true,
  borderRadius: 12,
  accentColor: "#10b981",
  headerFontSize: 12,
  fontSize: 12,
  rowHeight: 52,
  headerHeight: 44,
});

// Action column dropdown cell renderer with 3-dots menu & Audit Logs
function ActionDropdownCell({
  order,
  onEdit,
  onDelete,
  onLogs,
}: {
  order: SalesOrder;
  onEdit: (o: SalesOrder) => void;
  onDelete: (o: SalesOrder) => void;
  onLogs: (o: SalesOrder) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const left = Math.max(16, rect.right - 208);
      const top = Math.min(rect.bottom + 4, window.innerHeight - 220);
      setCoords({ top, left });
    }
    setIsOpen((prev) => !prev);
  };

  if (!order) return null;

  return (
    <div className="flex items-center justify-center w-full h-full py-1">
      {/* Single Simple 3-Dots Action Button */}
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        title="Actions (View, Edit, Logs, Delete)"
        className={`inline-flex items-center justify-center w-7 h-7 rounded-lg border transition-all cursor-pointer ${
          isOpen
            ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-md"
            : "bg-zinc-900/90 hover:bg-zinc-800 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700"
        }`}
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {/* 3-Dots Dropdown Menu Popover */}
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-transparent"
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(false);
            }}
          />
          <div
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              zIndex: 50,
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-52 bg-zinc-950/95 backdrop-blur-xl border border-zinc-800 rounded-2xl shadow-[0_10px_35px_rgba(0,0,0,0.8)] p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100"
          >
            {/* Header info */}
            <div className="px-3 py-1.5 border-b border-zinc-800/80 mb-1">
              <span className="font-mono font-bold text-emerald-400 text-[11px] block truncate">
                {order.order_number}
              </span>
              <span className="text-[10px] text-zinc-400 truncate block">
                {order.customer_name || "Customer Order"}
              </span>
            </div>

            {/* View Full Details */}
            <Link
              href={`/sales-orders/${order.id}`}
              onClick={() => setIsOpen(false)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-zinc-200 hover:bg-zinc-800 hover:text-white transition-colors"
            >
              <Eye className="w-4 h-4 text-emerald-400" />
              <span className="font-medium">View Full Details</span>
            </Link>

            {/* Edit Order */}
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onEdit(order);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-amber-300 hover:bg-amber-950/30 transition-colors text-left font-medium cursor-pointer"
            >
              <Pencil className="w-4 h-4 text-amber-400" />
              <span>Edit Order</span>
            </button>

            {/* Audit Logs */}
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onLogs(order);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-blue-300 hover:bg-blue-950/30 transition-colors text-left font-medium cursor-pointer"
            >
              <History className="w-4 h-4 text-blue-400" />
              <span>Audit Logs & History</span>
            </button>

            <div className="my-1 border-t border-zinc-800/80" />

            {/* Delete Order */}
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onDelete(order);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-rose-400 hover:bg-rose-950/30 transition-colors text-left font-medium cursor-pointer"
            >
              <Trash2 className="w-4 h-4 text-rose-400" />
              <span>Delete Order</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default function SalesOrdersPage() {
  // SWR: Instant load from session cache if available to prevent 0-to-5s blank screens
  const [orders, setOrders] = useState<SalesOrder[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = sessionStorage.getItem("crm_sales_orders_cache");
        if (cached) return JSON.parse(cached);
      } catch {}
    }
    return [];
  });
  const [isLoading, setIsLoading] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      const cached = sessionStorage.getItem("crm_sales_orders_cache");
      return !cached;
    }
    return true;
  });
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [searchText, setSearchText] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // In-flight guard to avoid React StrictMode duplicate network calls
  const isFetchingRef = useRef(false);

  // Persist latest orders to session cache whenever orders update
  useEffect(() => {
    if (orders.length > 0 && typeof window !== "undefined") {
      try {
        sessionStorage.setItem("crm_sales_orders_cache", JSON.stringify(orders));
      } catch {}
    }
  }, [orders]);

  // Fetch all orders from PostgreSQL database with deduplication
  const fetchOrders = useCallback(async (force: boolean = false) => {
    if (isFetchingRef.current && !force) return;
    isFetchingRef.current = true;
    if (orders.length === 0) {
      setIsLoading(true);
    }
    setErrorBanner(null);
    try {
      const res = await api.get("/sales-orders?page=1&page_size=100");
      const list = res.data?.data || [];
      const mapped = list.map(mapBackendOrderToFrontend);
      setOrders(mapped);
    } catch (err: any) {
      console.error("Failed to load orders from database:", err);
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        "Could not load sales orders from the database.";
      setErrorBanner(msg);
    } finally {
      setIsLoading(false);
      isFetchingRef.current = false;
    }
  }, [orders.length]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Form State with ALL specified fields — blank by default, no auto-filled dummy data
  const [soNumber, setSoNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerContact, setCustomerContact] = useState("");
  const [poNumber, setPoNumber] = useState("");
  const [poDate, setPoDate] = useState("");
  const [orderDate, setOrderDate] = useState("");
  const [productDescription, setProductDescription] = useState("");
  const [itemType, setItemType] = useState<string>("Custom Equipment");
  const [quotationReference, setQuotationReference] = useState<string>("");
  const [quantity, setQuantity] = useState<string>("");
  const [unit, setUnit] = useState<string>("NOS");
  const [unitPrice, setUnitPrice] = useState<string>("");
  const [requiredDeliveryDate, setRequiredDeliveryDate] = useState("");
  const [salesPerson, setSalesPerson] = useState("");
  const [priority, setPriority] = useState<Priority>("MEDIUM");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [attachmentFileName, setAttachmentFileName] = useState("");

  const gridRef = useRef<AgGridReact<SalesOrder>>(null);

  // Auto-generate next unique, order-wise sales order number & set generation date
  const generateNextOrderNumber = useCallback(async () => {
    const today = new Date().toISOString().slice(0, 10);
    setOrderDate(today);
    try {
      const res = await api.get("/sales-orders/next-number");
      if (res.data?.data?.order_number) {
        setSoNumber(res.data.data.order_number);
        if (res.data.data.order_date) {
          setOrderDate(res.data.data.order_date);
        }
        return res.data.data.order_number;
      }
    } catch {
      const year = new Date().getFullYear();
      let maxSeq = 0;
      for (const o of orders) {
        if (!o.order_number) continue;
        const parts = o.order_number.split("-");
        if (parts.length >= 3 && parts[1] === String(year) && !isNaN(Number(parts[2]))) {
          const num = Number(parts[2]);
          if (num > maxSeq && num < 9000) maxSeq = num;
        }
      }
      const nextNo = `SO-${year}-${String(maxSeq + 1).padStart(4, "0")}`;
      setSoNumber(nextNo);
      setQuotationReference(`QT-${year}-${String(maxSeq + 1).padStart(4, "0")}`);
      return nextNo;
    }
  }, [orders]);

  const handleOpenCreateOrder = () => {
    generateNextOrderNumber();
    setIsCreateOpen(true);
  };

  // Handle Create Sales Order — saved directly to PostgreSQL Database
  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner(null);
    const parsedQty = Number(quantity) || 1;
    const parsedPrice = Number(unitPrice) || 0;

    const payload = {
      order_number: soNumber.trim() || undefined,
      customer_name: customerName.trim(),
      customer_contact: customerContact.trim() || undefined,
      title: productDescription.slice(0, 100) || "Sales Order",
      description: productDescription,
      specifications: itemType,
      customer_po_number: poNumber.trim() || undefined,
      sales_person: salesPerson.trim() || undefined,
      priority: priority,
      status: "CONFIRMED",
      original_delivery_date: safeIsoDate(requiredDeliveryDate),
      order_date: safeIsoDate(orderDate),
      quantity: parsedQty,
      total_amount: parsedQty * parsedPrice,
      remarks: quotationReference ? `Quotation Ref: ${quotationReference}${specialInstructions ? ` | ${specialInstructions}` : ""}` : specialInstructions || undefined,
      items: [
        {
          item_number: 1,
          description: productDescription || "Custom Component",
          quantity: parsedQty,
          unit: unit || "NOS",
          unit_price: parsedPrice,
          total_price: parsedQty * parsedPrice,
          specifications: itemType,
          remarks: quotationReference ? `Quotation Ref: ${quotationReference}` : specialInstructions || undefined,
        },
      ],
    };

    setIsSubmitting(true);
    try {
      const res = await api.post("/sales-orders", payload);
      const createdRaw = res.data?.data;
      if (createdRaw) {
        const createdOrder = mapBackendOrderToFrontend(createdRaw);
        setOrders((prev) => [createdOrder, ...prev.filter((o) => o.id !== createdOrder.id)]);
        setSuccessBanner(
          `Sales Order ${createdOrder.order_number} saved to database successfully! Automatically routed to DESIGN DEPARTMENT for CAD drafting.`
        );
      }
      setIsCreateOpen(false);

      // Reset Form to completely blank
      setSoNumber("");
      setCustomerName("");
      setCustomerContact("");
      setProductDescription("");
      setItemType("Custom Equipment");
      setQuotationReference("");
      setPoNumber("");
      setPoDate("");
      setOrderDate("");
      setQuantity("");
      setUnit("NOS");
      setUnitPrice("");
      setRequiredDeliveryDate("");
      setSalesPerson("");
      setPriority("MEDIUM");
      setSpecialInstructions("");
      setAttachmentFileName("");
    } catch (err: any) {
      console.error("Failed to create order in database:", err);
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        "Failed to save sales order to database. Please check your inputs.";
      setErrorBanner(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Edit, Delete & Audit Logs States and Handlers
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<SalesOrder | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingOrder, setDeletingOrder] = useState<SalesOrder | null>(null);

  const [isLogsOpen, setIsLogsOpen] = useState(false);
  const [selectedLogOrder, setSelectedLogOrder] = useState<SalesOrder | null>(null);
  const [orderLogs, setOrderLogs] = useState<any[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);

  const handleOpenEdit = useCallback((order: SalesOrder) => {
    setEditingOrder(order);
    setIsEditOpen(true);
  }, []);

  const handleOpenDelete = useCallback((order: SalesOrder) => {
    setDeletingOrder(order);
    setIsDeleteOpen(true);
  }, []);

  const handleOpenLogs = useCallback(async (order: SalesOrder) => {
    setSelectedLogOrder(order);
    setIsLogsOpen(true);
    setIsLoadingLogs(true);
    try {
      const res = await api.get(`/audit-logs?entity_id=${order.id}&page_size=50`);
      setOrderLogs(res.data?.data || []);
    } catch (err) {
      console.error("Failed to fetch audit logs for order:", err);
      setOrderLogs([]);
    } finally {
      setIsLoadingLogs(false);
    }
  }, []);

  const handleSaveEdit = async (updatedOrder: SalesOrder) => {
    setIsSubmitting(true);
    setErrorBanner(null);
    try {
      const payload = {
        title: updatedOrder.title,
        description: updatedOrder.product_description || updatedOrder.title,
        specifications: updatedOrder.item_type,
        customer_name: updatedOrder.customer_name,
        customer_contact: updatedOrder.customer_contact,
        customer_po_number: updatedOrder.po_number,
        sales_person: updatedOrder.sales_person?.trim() || undefined,
        priority: updatedOrder.priority,
        status: updatedOrder.status,
        quantity: updatedOrder.quantity,
        total_amount: updatedOrder.total_amount,
        original_delivery_date: updatedOrder.original_delivery_date
          ? new Date(updatedOrder.original_delivery_date).toISOString()
          : undefined,
        remarks: updatedOrder.quotation_reference ? `Quotation Ref: ${updatedOrder.quotation_reference}${updatedOrder.special_instructions ? ` | ${updatedOrder.special_instructions}` : ""}` : updatedOrder.special_instructions,
      };

      const res = await api.put(`/sales-orders/${updatedOrder.id}`, payload);
      const updatedRaw = res.data?.data;
      const finalOrder = updatedRaw ? mapBackendOrderToFrontend(updatedRaw) : updatedOrder;

      setOrders((prev) => prev.map((o) => (o.id === updatedOrder.id ? { ...o, ...finalOrder } : o)));
      setIsEditOpen(false);
      setEditingOrder(null);
      setSuccessBanner(`Sales Order ${finalOrder.order_number} updated in database successfully!`);
    } catch (err: any) {
      console.error("Failed to update order in database:", err);
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        "Failed to update sales order in database.";
      setErrorBanner(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingOrder) return;
    setIsSubmitting(true);
    setErrorBanner(null);
    try {
      await api.delete(`/sales-orders/${deletingOrder.id}`);
      const deletedNo = deletingOrder.order_number;
      setOrders((prev) => prev.filter((o) => o.id !== deletingOrder.id));
      setIsDeleteOpen(false);
      setDeletingOrder(null);
      setSuccessBanner(`Sales Order ${deletedNo} deleted from database successfully.`);
    } catch (err: any) {
      console.error("Failed to delete order from database:", err);
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        "Failed to delete sales order from database.";
      setErrorBanner(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // AG Grid Quick Filter handler
  const onQuickFilterChanged = useCallback((text: string) => {
    setSearchText(text);
    if (gridRef.current?.api) {
      gridRef.current.api.setGridOption("quickFilterText", text);
    }
  }, []);

  // AG Grid CSV Export handler
  const onExportCsv = useCallback(() => {
    if (gridRef.current?.api) {
      gridRef.current.api.exportDataAsCsv({
        fileName: `Sales_Orders_Export_${new Date().toISOString().slice(0, 10)}.csv`,
      });
    }
  }, []);

  // AG Grid Column Definitions arranged by default according to user specified order
  const colDefs = useMemo<ColDef<SalesOrder>[]>(() => {
    return [
      // 1. SR NO.
      {
        headerName: "SR NO.",
        pinned: "left",
        width: 75,
        headerClass: "text-center",
        cellClass: "text-center flex items-center justify-center font-mono text-zinc-400 font-bold text-xs",
        valueGetter: (params) => (params.node?.rowIndex ?? 0) + 1,
      },
      // 2. SALES ORDER NO
      {
        headerName: "SALES ORDER NO",
        field: "order_number",
        pinned: "left",
        width: 155,
        cellRenderer: (params: any) => {
          return (
            <Link
              href={`/sales-orders/${params.data?.id}`}
              className="font-mono font-bold text-zinc-100 hover:text-emerald-400 hover:underline flex items-center gap-1.5"
            >
              <span>{params.value}</span>
            </Link>
          );
        },
      },
      // 3. SO DATE
      {
        headerName: "SO DATE",
        field: "order_date",
        width: 130,
        cellRenderer: (params: any) => (
          <div className="flex items-center gap-1.5 h-full">
            <Calendar className="w-3.5 h-3.5 text-emerald-400/80 shrink-0" />
            <span className="text-zinc-200 font-mono text-xs font-semibold">
              {formatDate(params.value || params.data?.created_at)}
            </span>
          </div>
        ),
      },
      // 4. CLIENT PO NO
      {
        headerName: "CLIENT PO NO",
        field: "po_number",
        width: 175,
        cellRenderer: (params: any) => (
          <div className="flex flex-col justify-center leading-tight py-1">
            <span className="font-mono text-zinc-200 font-bold text-xs">
              {params.value || "—"}
            </span>
            {params.data?.customer_name && (
              <span className="text-[10px] text-zinc-400 truncate max-w-[155px]" title={params.data.customer_name}>
                {params.data.customer_name}
              </span>
            )}
          </div>
        ),
      },
      // 5. PO DATE
      {
        headerName: "PO DATE",
        field: "po_date",
        width: 120,
        cellRenderer: (params: any) => (
          <span className="text-zinc-400 font-mono text-xs">
            {params.value ? formatDate(params.value) : "—"}
          </span>
        ),
      },
      // 6. ITEM TYPE
      {
        headerName: "ITEM TYPE",
        field: "item_type" as any,
        width: 155,
        cellRenderer: (params: any) => {
          const val = params.value || (params.data as any)?.item_type || "Custom Equipment";
          return (
            <div className="flex items-center h-full">
              <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-violet-950/60 text-violet-300 border border-violet-800/40 truncate">
                {val}
              </span>
            </div>
          );
        },
      },
      // 7. TECHNICAL DISCRIPTION
      {
        headerName: "TECHNICAL DISCRIPTION",
        field: "product_description",
        minWidth: 260,
        flex: 2,
        cellRenderer: (params: any) => (
          <span className="text-zinc-300 truncate block py-2" title={params.value || params.data?.title}>
            {params.value || params.data?.title}
          </span>
        ),
      },
      // 8. QTY
      {
        headerName: "QTY",
        field: "quantity",
        width: 110,
        cellRenderer: (params: any) => (
          <span className="font-mono font-bold text-zinc-200 text-xs">
            {params.value} {params.data?.unit || "NOS"}
          </span>
        ),
      },
      // 9. PO VALUE
      {
        headerName: "PO VALUE",
        field: "total_amount",
        width: 135,
        cellRenderer: (params: any) => (
          <span className="font-mono font-bold text-emerald-400 text-xs">
            {formatCurrency(params.value)}
          </span>
        ),
      },
      // 10. DELIVERY DATE
      {
        headerName: "DELIVERY DATE",
        field: "required_delivery_date",
        width: 130,
        cellRenderer: (params: any) => {
          const dt = params.value || params.data?.original_delivery_date;
          return <span className="font-mono text-xs text-amber-300/90 font-medium">{formatDate(dt)}</span>;
        },
      },
      // 11. QUOTATION/ SALES REFERENCE
      {
        headerName: "QUOTATION/ SALES REFERENCE",
        field: "quotation_reference" as any,
        width: 195,
        cellRenderer: (params: any) => {
          const ref = params.value || (params.data as any)?.quotation_reference || (params.data?.sales_person ? `Ref: ${params.data.sales_person}` : `QT-${params.data?.order_number?.replace("SO-", "") || "REF"}`);
          return (
            <div className="flex items-center gap-1.5 h-full text-zinc-300 text-xs font-mono">
              <FileText className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              <span className="truncate">{ref}</span>
            </div>
          );
        },
      },
      // Auxiliary Workflow & Operations Columns
      {
        headerName: "CURRENT STAGE",
        field: "current_stage",
        width: 190,
        cellRenderer: (params: any) => {
          const isDesign = (params.value || "").toUpperCase().includes("DESIGN");
          return (
            <div className="flex items-center gap-1.5 h-full">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                  isDesign
                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                    : "bg-zinc-800 text-zinc-300 border-zinc-700"
                }`}
              >
                {isDesign && <Compass className="w-3 h-3 text-emerald-400" />}
                {params.value || "Drafting"}
              </span>
            </div>
          );
        },
      },
      {
        headerName: "PRIORITY",
        field: "priority",
        width: 110,
        cellRenderer: (params: any) => {
          const val = (params.value || "MEDIUM").toString().toUpperCase();
          if (val === "URGENT") {
            return (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide border bg-rose-500/15 text-rose-400 border-rose-500/30">
                Urgent
              </span>
            );
          }
          if (val === "HIGH") {
            return (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide border bg-amber-500/15 text-amber-400 border-amber-500/30">
                High
              </span>
            );
          }
          if (val === "LOW") {
            return (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide border bg-zinc-800 text-zinc-400 border-zinc-700">
                Low
              </span>
            );
          }
          return (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide border bg-blue-500/15 text-blue-400 border-blue-500/30">
              Medium
            </span>
          );
        },
      },
      {
        headerName: "ATTACHMENT",
        field: "attachment_name",
        width: 140,
        cellRenderer: (params: any) => {
          if (!params.value) return <span className="text-zinc-600">—</span>;
          return (
            <span className="inline-flex items-center gap-1 text-[11px] text-zinc-300 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800 truncate font-mono">
              <Paperclip className="w-3 h-3 text-zinc-400 flex-shrink-0" />
              <span className="truncate">{params.value}</span>
            </span>
          );
        },
      },
      {
        headerName: "ACTIONS",
        pinned: "right",
        width: 85,
        headerClass: "text-center",
        cellClass: "flex items-center justify-center",
        cellRenderer: (params: any) => {
          const rowData: SalesOrder = params.data;
          if (!rowData) return null;
          return (
            <ActionDropdownCell
              order={rowData}
              onEdit={handleOpenEdit}
              onDelete={handleOpenDelete}
              onLogs={handleOpenLogs}
            />
          );
        },
      },
    ];
  }, [handleOpenEdit, handleOpenDelete, handleOpenLogs]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300 bg-black text-zinc-100 min-h-screen p-2 md:p-6">
      {/* Success Notification Banner */}
      {successBanner && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span className="font-medium">{successBanner}</span>
          </div>
          <button
            onClick={() => setSuccessBanner(null)}
            className="text-emerald-400 hover:text-white font-bold text-xs"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Error Notification Banner */}
      {errorBanner && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span className="font-medium">{errorBanner}</span>
          </div>
          <button
            onClick={() => setErrorBanner(null)}
            className="text-rose-400 hover:text-white font-bold text-xs"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
              <ShoppingCart className="w-6 h-6 text-zinc-200" />
              Sales Orders Repository
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-zinc-800 text-zinc-300 border border-zinc-700">
              PostgreSQL Connected
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            Commercial orders stored persistently in database with instant CAD dispatch to Design.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchOrders(true)}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-300 hover:text-white font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50"
            title="Refresh orders directly from database"
          >
            <RefreshCw className={`w-4 h-4 text-zinc-400 ${isLoading ? "animate-spin text-emerald-400" : ""}`} />
            <span>{isLoading ? "Syncing DB..." : "Refresh"}</span>
          </button>

          <button
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-300 hover:text-white font-semibold text-xs transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-zinc-400" />
            Export CSV
          </button>

          <button
            onClick={handleOpenCreateOrder}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-100 hover:bg-white text-black font-extrabold text-xs transition-all shadow-lg hover:scale-[1.02] cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            New Sales Order
          </button>
        </div>
      </div>

      {/* AG Grid Quick Search & Metrics Bar */}
      <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search across all columns (Customer, PO, SO, Item)..."
            value={searchText}
            onChange={(e) => onQuickFilterChanged(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-9 pr-3 py-2 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
          />
        </div>

        <div className="flex items-center gap-4 text-xs font-mono text-zinc-400">
          <div>
            Total Orders: <span className="font-bold text-white">{orders.length}</span>
          </div>
          <div>•</div>
          <div>
            Routing Stage:{" "}
            <span className="font-bold text-emerald-400">Auto-Design Active</span>
          </div>
        </div>
      </div>

      {/* AG-GRID Container */}
      <div className="w-full h-[620px] rounded-2xl overflow-hidden border border-zinc-800 bg-zinc-950 shadow-2xl">
        <AgGridReact<SalesOrder>
          ref={gridRef}
          rowData={orders}
          columnDefs={colDefs}
          theme={pitchBlackAgTheme}
          pagination={true}
          paginationPageSize={10}
          paginationPageSizeSelector={[10, 20, 50, 100]}
          defaultColDef={{
            sortable: true,
            filter: true,
            resizable: true,
          }}
          rowSelection="single"
        />
      </div>

      {/* ─── CREATE SALES ORDER SLIDE-OVER DRAWER (RIGHT SIDE WITH CROSS BUTTON) ─── */}
      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Create New Manufacturing Sales Order"
        description="All 14 fields with automatic CAD drafting workflow dispatch"
        icon={ShoppingCart}
        maxWidth="2xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              form="create-sales-order-form"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-zinc-100 hover:bg-white text-black font-black text-xs transition-all shadow-xl hover:scale-[1.02] active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-black" />
                  Saving to Database...
                </>
              ) : (
                <>
                  <Compass className="w-4 h-4 text-emerald-600 stroke-[2.5]" />
                  Create & Route to Design Dept
                </>
              )}
            </button>
          </>
        }
      >
        <form
          id="create-sales-order-form"
          onSubmit={handleCreateOrder}
          className="space-y-4 pr-1 pb-6"
        >
          {/* Automatic Routing Notice */}
          <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800 flex items-start gap-3 text-xs text-zinc-300">
            <Compass className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
            <div>
              <span className="font-bold text-white block">Automatic Workflow Dispatch:</span>
              <span className="text-zinc-400">
                Upon creation, the order will be saved permanently to the database and routed to the <strong>DESIGN DEPARTMENT</strong> for CAD Drafting.
              </span>
            </div>
          </div>

          {/* Row 1: SO Number & Order Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-zinc-300">
                  Sales Order Number *
                </label>
                <div className="flex items-center gap-1.5">
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-emerald-950/60 text-emerald-400 border border-emerald-800/40 font-mono">
                    Unique & Order-wise
                  </span>
                  <button
                    type="button"
                    onClick={generateNextOrderNumber}
                    title="Refresh / Re-generate next sequence"
                    className="p-1 rounded text-zinc-400 hover:text-emerald-400 hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                  </button>
                </div>
              </div>
              <input
                type="text"
                required
                placeholder="Auto-generating unique order #..."
                value={soNumber}
                onChange={(e) => setSoNumber(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 font-mono font-bold focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-1">Sales Order Date (Generated) *</label>
              <input
                type="date"
                required
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 font-mono font-bold focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Row 2: Customer Name & Customer Contact */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-1">
                Customer Name *
              </label>
              <input
                type="text"
                required
                placeholder="Type customer or company name..."
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-1">
                Customer Contact *
              </label>
              <input
                type="tel"
                inputMode="numeric"
                pattern="[0-9]*"
                required
                maxLength={15}
                placeholder="Digits only (e.g. 9876543210)"
                value={customerContact}
                onChange={(e) => setCustomerContact(e.target.value.replace(/\D/g, ""))}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 font-mono placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
              />
            </div>
          </div>

          {/* Row 3: PO Number & PO Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-1">CLIENT PO NO *</label>
              <input
                type="text"
                required
                placeholder="e.g. PO-CLIENT-9842"
                value={poNumber}
                onChange={(e) => setPoNumber(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 font-mono focus:outline-none focus:border-zinc-500"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-1">PO DATE *</label>
              <input
                type="date"
                required
                value={poDate}
                onChange={(e) => setPoDate(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 font-mono focus:outline-none focus:border-zinc-500"
              />
            </div>
          </div>

          {/* Row 3.5: ITEM TYPE & QUOTATION/ SALES REFERENCE */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-1">ITEM TYPE *</label>
              <input
                type="text"
                required
                list="item-type-options"
                placeholder="e.g. Heat Exchanger, Pressure Vessel..."
                value={itemType}
                onChange={(e) => setItemType(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
              />
              <datalist id="item-type-options">
                <option value="Heat Exchanger" />
                <option value="Pressure Vessel" />
                <option value="Storage Tank" />
                <option value="Distillation Column" />
                <option value="Reactor" />
                <option value="Custom Equipment" />
              </datalist>
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-1">QUOTATION/ SALES REFERENCE</label>
              <input
                type="text"
                placeholder="e.g. QT-2026-0055"
                value={quotationReference}
                onChange={(e) => setQuotationReference(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 font-mono focus:outline-none focus:border-zinc-500"
              />
            </div>
          </div>

          {/* Row 4: Product / Equipment Description */}
          <div>
            <label className="text-xs font-bold text-zinc-300 block mb-1">
              Product / Equipment Description *
            </label>
            <textarea
              required
              rows={2}
              placeholder="e.g. Heat Exchanger BEM-800 with SA516 Gr 70 plates and SS316 Baffles..."
              value={productDescription}
              onChange={(e) => setProductDescription(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-zinc-500 resize-none"
            />
          </div>

          {/* Row 5: Quantity, Unit & Estimated Unit Price */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-1">Quantity *</label>
              <input
                type="number"
                min="1"
                required
                placeholder="Enter quantity..."
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 font-mono focus:outline-none focus:border-zinc-500"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-1">Unit *</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-zinc-500"
              >
                <option value="NOS">NOS (Numbers)</option>
                <option value="SET">SET (Assembly)</option>
                <option value="KG">KG (Kilograms)</option>
                <option value="MTR">MTR (Meters)</option>
                <option value="UNIT">UNIT</option>
                <option value="LTR">LTR (Liters)</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-1">
                Unit Price (₹) *
              </label>
              <input
                type="number"
                min="0"
                required
                placeholder="Enter unit price in ₹..."
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 font-mono focus:outline-none focus:border-zinc-500"
              />
            </div>
          </div>

          {/* Row 6: Customer Required Delivery Date & Sales Person */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-1">
                Customer Required Delivery Date *
              </label>
              <input
                type="date"
                required
                value={requiredDeliveryDate}
                onChange={(e) => setRequiredDeliveryDate(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 font-mono focus:outline-none focus:border-zinc-500"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-1">Sales Person *</label>
              <input
                type="text"
                required
                placeholder="Enter sales executive name..."
                value={salesPerson}
                onChange={(e) => setSalesPerson(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-zinc-500"
              />
            </div>
          </div>

          {/* Row 7: Priority (Low / Medium / High / Urgent) */}
          <div>
            <label className="text-xs font-bold text-zinc-300 block mb-1.5">
              Priority: Low / Medium / High / Urgent *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setPriority("LOW")}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                  priority === "LOW"
                    ? "bg-slate-800 text-slate-100 border-slate-600 shadow-sm ring-1 ring-slate-500"
                    : "bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-zinc-200"
                }`}
              >
                Low
              </button>
              <button
                type="button"
                onClick={() => setPriority("MEDIUM")}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                  priority === "MEDIUM"
                    ? "bg-blue-500/20 text-blue-300 border-blue-500/40 shadow-sm ring-1 ring-blue-500"
                    : "bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-blue-300"
                }`}
              >
                Medium
              </button>
              <button
                type="button"
                onClick={() => setPriority("HIGH")}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                  priority === "HIGH"
                    ? "bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-sm ring-1 ring-amber-500"
                    : "bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-amber-300"
                }`}
              >
                High
              </button>
              <button
                type="button"
                onClick={() => setPriority("URGENT")}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                  priority === "URGENT"
                    ? "bg-rose-500/20 text-rose-300 border-rose-500/40 shadow-sm ring-1 ring-rose-500"
                    : "bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-rose-400"
                }`}
              >
                Urgent
              </button>
            </div>
          </div>

          {/* Row 8: Special Customer Instructions */}
          <div>
            <label className="text-xs font-bold text-zinc-300 block mb-1">
              Special Customer Instructions
            </label>
            <textarea
              rows={2}
              placeholder="e.g. NDT Radiography report required; Lloyd's inspection witnessing..."
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-zinc-500 resize-none"
            />
          </div>

          {/* Row 9: Attachment (Customer PO, specs, drawings) */}
          <div>
            <label className="text-xs font-bold text-zinc-300 block mb-1">
              Attachment: Customer PO, specifications, drawings
            </label>
            <div className="border border-dashed border-zinc-700 bg-zinc-950 rounded-xl p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <UploadCloud className="w-5 h-5 text-zinc-400" />
                <span className="text-xs text-zinc-400 font-mono">
                  {attachmentFileName || "No file selected"}
                </span>
              </div>
              <input
                type="file"
                id="so-file-upload"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setAttachmentFileName(file.name);
                }}
              />
              <label
                htmlFor="so-file-upload"
                className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 cursor-pointer border border-zinc-700 transition-colors"
              >
                Choose File
              </label>
            </div>
          </div>
        </form>
      </Drawer>

      {/* ─── EDIT SALES ORDER SLIDE-OVER DRAWER ─── */}
      <EditOrderDrawer
        isOpen={isEditOpen}
        onClose={() => {
          setIsEditOpen(false);
          setEditingOrder(null);
        }}
        order={editingOrder}
        onSave={handleSaveEdit}
        isSubmitting={isSubmitting}
      />

      {/* ─── DELETE SALES ORDER CONFIRMATION MODAL ─── */}
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => {
          setIsDeleteOpen(false);
          setDeletingOrder(null);
        }}
        title="Confirm Delete Sales Order"
        description="Permanently remove order from production & planning repositories"
        maxWidth="md"
      >
        <div className="p-6 space-y-4">
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs">
            <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-white">
                Are you sure you want to delete order {deletingOrder?.order_number}?
              </p>
              <p className="text-zinc-400">
                Customer: <span className="text-zinc-200 font-semibold">{deletingOrder?.customer_name}</span>
              </p>
              <p className="text-zinc-400">
                Total Value: <span className="text-emerald-400 font-mono font-semibold">{formatCurrency(deletingOrder?.total_amount || 0)}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-zinc-800">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                setIsDeleteOpen(false);
                setDeletingOrder(null);
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-300 hover:text-white bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleConfirmDelete}
              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 transition-colors flex items-center gap-2 shadow-lg shadow-rose-950/50 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Deleting from DB...
                </>
              ) : (
                <>
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Order
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>

      {/* ─── AUDIT LOGS & HISTORY MODAL ─── */}
      <Modal
        isOpen={isLogsOpen}
        onClose={() => {
          setIsLogsOpen(false);
          setSelectedLogOrder(null);
        }}
        title={`Audit Logs & Change History — ${selectedLogOrder?.order_number || ""}`}
        description={`Complete activity trail of all edits, updates, and status transitions for ${selectedLogOrder?.customer_name || "this order"}.`}
        maxWidth="2xl"
      >
        <div className="space-y-4 py-2">
          {isLoadingLogs ? (
            <div className="py-12 text-center flex flex-col items-center justify-center gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
              <span className="text-xs text-zinc-400">Fetching persistent audit logs from PostgreSQL database...</span>
            </div>
          ) : orderLogs.length === 0 ? (
            <div className="p-8 text-center rounded-xl bg-zinc-900/50 border border-zinc-800 space-y-2">
              <History className="w-8 h-8 text-zinc-600 mx-auto" />
              <p className="text-xs font-semibold text-zinc-300">No audit log records found for this specific order.</p>
              <p className="text-[11px] text-zinc-500">
                Created on {selectedLogOrder?.created_at ? formatDate(selectedLogOrder.created_at) : "N/A"}. Edits and updates will automatically record here.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[450px] overflow-y-auto pr-1">
              {orderLogs.map((log: any) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-1.5 transition-all hover:border-zinc-700"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          log.action === "CREATE"
                            ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                            : log.action === "UPDATE"
                            ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                            : log.action === "DELETE"
                            ? "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                            : "bg-blue-500/15 text-blue-300 border border-blue-500/30"
                        }`}
                      >
                        {log.action}
                      </span>
                      <span className="text-xs font-semibold text-zinc-200">
                        {log.details || `Performed ${log.action} on ${selectedLogOrder?.order_number}`}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-500">
                      {log.timestamp ? formatDateTime(log.timestamp) : "N/A"}
                    </span>
                  </div>

                  {log.old_value && log.new_value && (
                    <div className="text-[11px] font-mono bg-black/50 p-2 rounded border border-zinc-800 flex items-center gap-2 text-zinc-300">
                      <span className="line-through text-rose-400">{log.old_value}</span>
                      <span>→</span>
                      <span className="text-emerald-400 font-bold">{log.new_value}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-3 text-[10px] text-zinc-500 pt-1">
                    <span>User ID: <code className="text-zinc-400">{log.user_id ? log.user_id.slice(0, 8) : "System Admin"}</code></span>
                    {log.field_name && <span>• Field: <code className="text-zinc-400">{log.field_name}</code></span>}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-3 border-t border-zinc-800 flex justify-end">
            <button
              type="button"
              onClick={() => setIsLogsOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ─── DEDICATED EDIT SALES ORDER DRAWER ───
function EditOrderDrawer({
  isOpen,
  onClose,
  order,
  onSave,
  isSubmitting,
}: {
  isOpen: boolean;
  onClose: () => void;
  order: SalesOrder | null;
  onSave: (updated: SalesOrder) => void;
  isSubmitting?: boolean;
}) {
  const [customerName, setCustomerName] = useState("");
  const [customerContact, setCustomerContact] = useState("");
  const [poNumber, setPoNumber] = useState("");
  const [poDate, setPoDate] = useState("");
  const [productDescription, setProductDescription] = useState("");
  const [itemType, setItemType] = useState<string>("Custom Equipment");
  const [quotationReference, setQuotationReference] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(1);
  const [unit, setUnit] = useState<string>("NOS");
  const [unitPrice, setUnitPrice] = useState<number>(0);
  const [requiredDeliveryDate, setRequiredDeliveryDate] = useState("");
  const [salesPerson, setSalesPerson] = useState("");
  const [priority, setPriority] = useState<Priority>("MEDIUM");
  const [specialInstructions, setSpecialInstructions] = useState("");

  useEffect(() => {
    if (order) {
      setCustomerName(order.customer_name || "");
      setCustomerContact(order.customer_contact || "");
      setPoNumber(order.po_number || "");
      setPoDate(order.po_date?.split("T")[0] || "");
      setProductDescription(order.product_description || order.title || "");
      setItemType(order.item_type || "Custom Equipment");
      setQuotationReference(order.quotation_reference || "");
      setQuantity(order.quantity || 1);
      setUnit(order.unit || "NOS");
      const price =
        order.items?.[0]?.unit_price ||
        (order.quantity ? Math.round(order.total_amount / order.quantity) : order.total_amount) ||
        0;
      setUnitPrice(price);
      setRequiredDeliveryDate(
        order.required_delivery_date?.split("T")[0] ||
        order.current_delivery_date?.split("T")[0] ||
        ""
      );
      setSalesPerson(order.sales_person || "");
      setPriority((order.priority as Priority) || "MEDIUM");
      setSpecialInstructions(order.special_instructions || "");
    }
  }, [order]);

  if (!order) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: SalesOrder = {
      ...order,
      customer_name: customerName.trim() || "Customer",
      customer_contact: customerContact.trim(),
      po_number: poNumber,
      po_date: poDate,
      order_date: order.order_date,
      item_type: itemType,
      quotation_reference: quotationReference,
      title: productDescription.slice(0, 60) || order.title,
      product_description: productDescription,
      quantity,
      unit,
      total_amount: quantity * unitPrice,
      required_delivery_date: requiredDeliveryDate,
      current_delivery_date: requiredDeliveryDate
        ? new Date(requiredDeliveryDate).toISOString()
        : order.current_delivery_date,
      sales_person: salesPerson,
      priority: priority,
      special_instructions: specialInstructions,
      updated_at: new Date().toISOString(),
      items: order.items?.length
        ? [
            {
              ...order.items[0],
              description: productDescription,
              quantity,
              unit,
              unit_price: unitPrice,
              total_price: quantity * unitPrice,
            },
          ]
        : [],
    };
    onSave(updated);
  };

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={`Edit Sales Order — ${order.order_number}`}
      description="Update client specifications, quantities, pricing or schedule"
      icon={Pencil}
      maxWidth="2xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            form="edit-sales-order-form"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs transition-all shadow-xl hover:scale-[1.02] active:scale-95 cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-black" />
                Saving to Database...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 text-black stroke-[2.5]" />
                Save & Update Database
              </>
            )}
          </button>
        </>
      }
    >
      <form id="edit-sales-order-form" onSubmit={handleSubmit} className="space-y-4 pr-1 pb-6">
        {/* Immutable Audit Banner */}
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-3 text-xs">
          <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400 shrink-0 mt-0.5">
            <Lock className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <span className="font-bold text-amber-300 block">
              Permanent & Immutable Audit Records
            </span>
            <span className="text-zinc-400 text-[11px] leading-relaxed block">
              Sales Order Number (<strong className="font-mono text-amber-300">{order.order_number}</strong>) aur Order Date (<strong className="font-mono text-zinc-200">{order.order_date ? formatDate(order.order_date) : (order.created_at ? formatDate(order.created_at) : "—")}</strong>) strictly locked hain aur compliance policy ke tahet system se change nahi ho sakte. Database Administrator ke bina inme koi badlav sambhav nahi hai.
            </span>
          </div>
        </div>

        {/* Row 1: SO Number (Locked) & Order Date (Locked) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-zinc-400">
                Sales Order Number
              </label>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                <Lock className="w-2.5 h-2.5 text-amber-400" />
                Permanently Locked
              </span>
            </div>
            <div
              onClick={() =>
                alert(
                  "Notice: Sales Order Number is permanently locked and cannot be changed through the system under any circumstances to preserve audit trail integrity."
                )
              }
              className="relative cursor-not-allowed"
              title="Sales Order Number cannot be changed"
            >
              <input
                type="text"
                disabled
                readOnly
                value={order.order_number}
                className="w-full bg-zinc-950/80 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-amber-400 font-mono font-bold cursor-not-allowed select-none opacity-85 pointer-events-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-zinc-400">
                Order Date
              </label>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                <Lock className="w-2.5 h-2.5 text-amber-400" />
                Immutable Record
              </span>
            </div>
            <div
              onClick={() =>
                alert(
                  "Notice: Sales Order Date is permanently locked and cannot be changed through the system under any circumstances to preserve audit trail integrity."
                )
              }
              className="relative cursor-not-allowed"
              title="Order Date cannot be changed"
            >
              <input
                type="text"
                disabled
                readOnly
                value={
                  order.order_date
                    ? formatDate(order.order_date)
                    : order.created_at
                    ? formatDate(order.created_at)
                    : "—"
                }
                className="w-full bg-zinc-950/80 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-300 font-mono font-bold cursor-not-allowed select-none opacity-85 pointer-events-none"
              />
            </div>
          </div>
        </div>

        {/* Row 2: Customer Name (typed) & Customer Contact (digits only) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-zinc-300 block mb-1">
              Customer Name *
            </label>
            <input
              type="text"
              required
              placeholder="Type customer or company name..."
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-300 block mb-1">
              Customer Contact *
            </label>
            <input
              type="tel"
              inputMode="numeric"
              pattern="[0-9]*"
              required
              maxLength={15}
              placeholder="Digits only (e.g. 9876543210)"
              value={customerContact}
              onChange={(e) => setCustomerContact(e.target.value.replace(/\D/g, ""))}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 font-mono placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
            />
          </div>
        </div>

        {/* Row 3: PO Number & PO Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-zinc-300 block mb-1">CLIENT PO NO *</label>
            <input
              type="text"
              required
              value={poNumber}
              onChange={(e) => setPoNumber(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 font-mono focus:outline-none focus:border-zinc-500"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-300 block mb-1">PO DATE</label>
            <input
              type="date"
              value={poDate}
              onChange={(e) => setPoDate(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 font-mono focus:outline-none focus:border-zinc-500"
            />
          </div>
        </div>

        {/* Row 3.5: ITEM TYPE & QUOTATION/ SALES REFERENCE */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-zinc-300 block mb-1">ITEM TYPE *</label>
            <input
              type="text"
              required
              list="edit-item-type-options"
              value={itemType}
              onChange={(e) => setItemType(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
            />
            <datalist id="edit-item-type-options">
              <option value="Heat Exchanger" />
              <option value="Pressure Vessel" />
              <option value="Storage Tank" />
              <option value="Distillation Column" />
              <option value="Reactor" />
              <option value="Custom Equipment" />
            </datalist>
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-300 block mb-1">QUOTATION/ SALES REFERENCE</label>
            <input
              type="text"
              value={quotationReference}
              onChange={(e) => setQuotationReference(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 font-mono focus:outline-none focus:border-zinc-500"
            />
          </div>
        </div>

        {/* Row 4: Product / Item Description */}
        <div>
          <label className="text-xs font-bold text-zinc-300 block mb-1">
            Product / Item Description *
          </label>
          <input
            type="text"
            required
            value={productDescription}
            onChange={(e) => setProductDescription(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-zinc-500"
          />
        </div>

        {/* Row 5: Quantity, Unit, Unit Price */}
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="text-xs font-bold text-zinc-300 block mb-1">Quantity *</label>
            <input
              type="number"
              min="1"
              required
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value) || 1)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 font-mono focus:outline-none focus:border-zinc-500"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-300 block mb-1">Unit</label>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-zinc-500"
            >
              <option value="NOS">NOS (Pieces)</option>
              <option value="SET">SET (Assembly)</option>
              <option value="KG">KG (Weight)</option>
              <option value="MTR">MTR (Length)</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-300 block mb-1">Unit Price (₹) *</label>
            <input
              type="number"
              min="0"
              required
              value={unitPrice}
              onChange={(e) => setUnitPrice(Number(e.target.value) || 0)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 font-mono focus:outline-none focus:border-zinc-500"
            />
          </div>
        </div>

        {/* Row 6: Required Delivery Date & Priority */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-zinc-300 block mb-1">
              Required Delivery Date *
            </label>
            <input
              type="date"
              required
              value={requiredDeliveryDate}
              onChange={(e) => setRequiredDeliveryDate(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 font-mono focus:outline-none focus:border-zinc-500"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-300 block mb-1">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-zinc-500"
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>
        </div>

        {/* Row 7: Sales Person & Total Preview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-zinc-300 block mb-1">Sales Person</label>
            <input
              type="text"
              value={salesPerson}
              onChange={(e) => setSalesPerson(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-zinc-500"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-400 block mb-1">
              Calculated Total Amount
            </label>
            <div className="w-full bg-zinc-900/60 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono font-bold text-emerald-400 flex items-center justify-between">
              <span>{formatCurrency(quantity * unitPrice)}</span>
              <span className="text-[10px] text-zinc-500 font-normal">Auto-computed</span>
            </div>
          </div>
        </div>

        {/* Row 8: Special Instructions */}
        <div>
          <label className="text-xs font-bold text-zinc-300 block mb-1">Special Instructions</label>
          <textarea
            rows={2}
            value={specialInstructions}
            onChange={(e) => setSpecialInstructions(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-500 resize-none"
          />
        </div>
      </form>
    </Drawer>
  );
}
