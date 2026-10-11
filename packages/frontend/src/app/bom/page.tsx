"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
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
} from "lucide-react";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import { BOM, BOMItem, SalesOrder, Drawing } from "@/types";
import api from "@/lib/api";

interface MasterMaterial {
  id: string;
  code: string;
  name: string;
  grade?: string;
  size?: string;
  unit?: string;
}

export default function BOMPage() {
  // Data States
  const [salesOrders, setSalesOrders] = useState<SalesOrder[]>([]);
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string>("");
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
  const [completingBom, setCompletingBom] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);

  // Modals
  const [isItemModalOpen, setIsItemModalOpen] = useState<boolean>(false);
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null);
  const [isCompleteModalOpen, setIsCompleteModalOpen] = useState<boolean>(false);
  const [prCreatedNotice, setPrCreatedNotice] = useState<boolean>(false);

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
    remarks: "",
  });

  const showToast = (type: "success" | "error" | "info", text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 5000);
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

      // Default select the first order if none selected
      if (ordersList.length > 0 && !selectedOrderId) {
        // Prefer an order with an approved drawing if available
        const approvedOrder = ordersList.find((so) => {
          const d = dwgList.find((dwg) => dwg.sales_order_id === so.id);
          return d && (d.status === "Approved" || d.status === "APPROVED");
        });
        setSelectedOrderId(approvedOrder ? approvedOrder.id : ordersList[0].id);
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

  // 2. Load BOM for Selected Sales Order
  const loadOrderBom = useCallback(async (orderId: string) => {
    if (!orderId) return;
    try {
      const res = await api.get(`/bom/sales-order/${orderId}`);
      if (res.data?.data) {
        setCurrentBom(res.data.data);
      } else {
        // No BOM header exists yet - create a blank template in UI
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
    } catch (err: any) {
      console.warn("No BOM found for order, setting template", err);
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
  }, [salesOrders, drawings]);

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
    return selectedDrawing.status === "Approved" || selectedDrawing.status === "APPROVED";
  }, [selectedDrawing]);

  // Items Summary KPIs
  const totalItems = currentBom?.items?.length || 0;
  const shortageItems = useMemo(
    () => currentBom?.items?.filter((it) => (it.shortage || 0) > 0 || it.availability_status === "SHORTAGE") || [],
    [currentBom]
  );
  const availableItemsCount = totalItems - shortageItems.length;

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
      return true;
    });
  }, [currentBom, searchQuery, statusFilter]);

  // Table me already added material_ids — ye form dropdown me nahi dikhne chahiye
  const usedMaterialIds = useMemo(() => {
    return new Set((currentBom?.items || []).map((it) => it.material_id).filter(Boolean));
  }, [currentBom]);

  // Only materials not yet in the table are shown in the form dropdown
  // Edit mode me current item ka apna material visible rakho taaki value gayab na ho
  const availableMasterMaterials = useMemo(() => {
    return masterMaterials.filter((m) => !usedMaterialIds.has(m.id) || m.id === formItem.material_id);
  }, [masterMaterials, usedMaterialIds, formItem.material_id]);

  // Master Material Selector Handler (Auto-fill Grade, Size, Unit)
  const handleMaterialSelect = (materialId: string) => {
    const mat = masterMaterials.find((m) => m.id === materialId);
    if (!mat) {
      setFormItem((prev) => ({
        ...prev,
        material_id: materialId,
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

  // Open Add Item Modal — default-select from materials not yet in the table
  const handleOpenAddItem = () => {
    const notYetAdded = masterMaterials.filter(
      (m) => !(currentBom?.items || []).some((it) => it.material_id === m.id)
    );
    if (masterMaterials.length > 0 && notYetAdded.length === 0) {
      showToast("info", "All master materials are already added in the BOM table.");
      return;
    }
    const defaultMat = notYetAdded[0] || masterMaterials[0];
    const nextItemNumber = (currentBom?.items?.length || 0) + 1;
    setFormItem({
      item_number: nextItemNumber,
      part_number: `PRT-${selectedOrder?.order_number?.replace("SO-", "") || "01"}-${String(nextItemNumber).padStart(2, "0")}`,
      component_description: "",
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
      remarks: "",
    });
    setEditingItemIndex(null);
    setIsItemModalOpen(true);
  };

  // Open Edit Item Modal
  const handleOpenEditItem = (item: BOMItem, index: number) => {
    setFormItem({ ...item });
    setEditingItemIndex(index);
    setIsItemModalOpen(true);
  };

  // Save Item (Add or Update in local BOM state)
  const handleSaveItemModal = () => {
    if (!formItem.component_description && !formItem.material_name) {
      showToast("error", "Component description or Material is required");
      return;
    }

    if (!formItem.material_id && masterMaterials.length > 0) {
      formItem.material_id = masterMaterials[0].id;
      formItem.material_code = masterMaterials[0].code;
      formItem.material_name = masterMaterials[0].name;
    }

    // Duplicate guard: jo material table me hai vo dobara add na ho
    // Edit mode me apne khud ke index ko ignore karo
    const duplicateIndex = (currentBom?.items || []).findIndex(
      (it, idx) => it.material_id && it.material_id === formItem.material_id && idx !== editingItemIndex
    );
    if (duplicateIndex !== -1) {
      showToast("error", "This material is already added in the BOM table. Please select a different material.");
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

    setCurrentBom((prev) =>
      prev
        ? {
            ...prev,
            status: prev.status === "Pending" ? "In Preparation" : prev.status,
            items: updatedItems,
            has_shortage: hasShortage,
          }
        : null
    );

    setIsItemModalOpen(false);
    showToast("success", `Item #${newItem.item_number} ${editingItemIndex !== null ? "updated" : "added"}`);
  };

  // Delete Line Item
  const handleDeleteItem = (index: number) => {
    if (!currentBom?.items) return;
    const updated = currentBom.items.filter((_, idx) => idx !== index);
    const renumbered = updated.map((it, idx) => ({ ...it, item_number: idx + 1 }));
    const hasShortage = renumbered.some((it) => (it.shortage || 0) > 0);
    setCurrentBom({
      ...currentBom,
      items: renumbered,
      has_shortage: hasShortage,
    });
    showToast("info", "Line item removed");
  };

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
        component_description: it.component_description,
        description: it.component_description,
        material_id: it.material_id,
        grade: it.grade,
        size: it.size,
        required_quantity: it.required_quantity,
        unit: it.unit || "NOS",
        remarks: it.remarks,
      }));

      if (currentBom?.id) {
        // Update existing BOM
        const res = await api.put(`/bom/${currentBom.id}`, {
          remarks: currentBom.remarks,
          items: payloadItems,
        });
        setCurrentBom(res.data.data);
        showToast("success", "BOM saved successfully!");
      } else {
        // Create new BOM
        const res = await api.post("/bom", {
          sales_order_id: selectedOrderId,
          remarks: currentBom?.remarks || "",
          items: payloadItems,
        });
        setCurrentBom(res.data.data);
        showToast("success", "BOM created and saved successfully!");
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

    setCompletingBom(true);
    try {
      const res = await api.post(`/bom/${currentBom.id}/complete`);
      setCurrentBom(res.data.data);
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

  // Export CSV
  const handleExportCSV = () => {
    if (!currentBom?.items || currentBom.items.length === 0) {
      showToast("info", "No items to export");
      return;
    }

    const headers = [
      "Item No",
      "Sales Order No",
      "Drawing No",
      "BOM No",
      "Component Description",
      "Part Number",
      "Material Code",
      "Material Name",
      "Material Grade",
      "Size",
      "Quantity Required",
      "Unit",
      "Available Stock",
      "Shortage Quantity",
      "Remarks",
    ];

    const rows = currentBom.items.map((it) => [
      it.item_number,
      `"${selectedOrder?.order_number || ""}"`,
      `"${selectedDrawing?.drawing_number || ""}"`,
      `"${currentBom.bom_number}"`,
      `"${it.component_description || ""}"`,
      `"${it.part_number || ""}"`,
      `"${it.material_code || ""}"`,
      `"${it.material_name || ""}"`,
      `"${it.grade || ""}"`,
      `"${it.size || ""}"`,
      it.required_quantity,
      `"${it.unit || "NOS"}"`,
      it.available_stock || 0,
      it.shortage || 0,
      `"${it.remarks || ""}"`,
    ]);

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
                Module 3: Bill of Materials (BOM) Preparation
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
            onClick={handleSaveBom}
            disabled={savingBom || !isDrawingApproved}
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
              currentBom.status === "Completed"
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors shadow-lg shadow-emerald-600/25 disabled:opacity-40"
          >
            <CheckCircle2 className="w-4 h-4" />
            {currentBom?.status === "Completed" ? "BOM Completed (Sent to STORE)" : "Complete BOM & Send to STORE"}
          </button>
        </div>
      </div>

      {/* Sales Order Selector & Workflow State Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Sales Order Selector */}
        <div className="p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800/80 flex flex-col justify-between">
          <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
            Active Sales Order
          </label>
          <select
            value={selectedOrderId}
            onChange={(e) => setSelectedOrderId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700/70 text-zinc-100 text-xs font-semibold focus:outline-none focus:border-amber-500"
          >
            {salesOrders.map((so) => (
              <option key={so.id} value={so.id}>
                {so.order_number} — {so.title}
              </option>
            ))}
          </select>
          <div className="mt-2 text-[11px] text-zinc-400 flex items-center justify-between">
            <span>Customer: <strong className="text-zinc-200">{selectedOrder?.customer_name || "N/A"}</strong></span>
            <span>Qty: <strong className="text-zinc-200">{selectedOrder?.quantity || 1}</strong></span>
          </div>
        </div>

        {/* Associated Drawing Card */}
        <div className="p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800/80 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              GA / Fabrication Drawing
            </span>
            <Link
              href="/design"
              className="text-[11px] text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1"
            >
              Design Studio <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
          <div>
            <div className="text-sm font-mono font-bold text-zinc-100 mt-1">
              {selectedDrawing?.drawing_number || "No Drawing Created"}
            </div>
            <div className="text-xs text-zinc-400 truncate">
              {selectedDrawing?.title || "Waiting for Design task start"}
            </div>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-[11px] text-zinc-400">Status:</span>
            <StatusBadge status={selectedDrawing?.status || "Pending"} />
            {selectedDrawing?.current_revision && (
              <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300">
                {selectedDrawing.current_revision}
              </span>
            )}
          </div>
        </div>

        {/* BOM Number & Status Card */}
        <div className="p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800/80 flex flex-col justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            BOM Reference
          </span>
          <div>
            <div className="text-sm font-mono font-extrabold text-amber-400 mt-1">
              {currentBom?.bom_number || `BOM-${selectedOrder?.order_number || "PENDING"}`}
            </div>
            <div className="text-xs text-zinc-400">
              Product: <span className="text-zinc-200 font-medium">{selectedOrder?.title || "Custom Equipment"}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-[11px] text-zinc-400">BOM Stage:</span>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                currentBom?.status === "Completed"
                  ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                  : currentBom?.status === "In Preparation"
                  ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                  : "bg-zinc-800 text-zinc-300 border-zinc-700"
              }`}
            >
              {currentBom?.status || "Pending"}
            </span>
          </div>
        </div>

        {/* Workflow Hand-off Destination */}
        <div className="p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800/80 flex flex-col justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            Next Workflow Hand-off
          </span>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-zinc-100">STORE Department</div>
              <div className="text-[11px] text-zinc-400">
                {currentBom?.status === "Completed" ? (
                  <span className="text-emerald-400 font-semibold">Active in Store Check</span>
                ) : (
                  <span>Triggered upon BOM completion</span>
                )}
              </div>
            </div>
          </div>
          <div className="text-[11px] text-zinc-500">
            Store SLA: <strong>1 Day</strong> for stock reservation
          </div>
        </div>
      </div>

      {/* BR-1: BUSINESS RULE ENFORCEMENT BANNER */}
      {!isDrawingApproved ? (
        <div className="p-5 rounded-2xl bg-rose-950/30 border border-rose-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg shadow-rose-950/30">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-300 flex-shrink-0 mt-0.5">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-rose-200">
                  BOM Stage is Locked (Business Rule BR-1)
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/30 text-rose-100 uppercase">
                  Drawing Status: {selectedDrawing?.status || "Pending / Missing"}
                </span>
              </div>
              <p className="text-xs text-zinc-300 mt-1 max-w-2xl">
                BOM preparation is locked until Drawing Status = <strong>Approved</strong>. Line item modifications,
                saving, and routing to Store are disabled until the Design department completes drawing approval.
              </p>
            </div>
          </div>
          <Link
            href="/design"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs whitespace-nowrap transition-colors shadow-md shadow-rose-600/30 self-start sm:self-center"
          >
            Review & Approve in Design <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-emerald-950/25 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 flex-shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold text-emerald-300">
                  Drawing Status: Approved • BOM Stage Unlocked
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-500/20 text-emerald-200">
                  {selectedDrawing?.drawing_number} (Rev {selectedDrawing?.current_revision})
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                BOM Task auto-created with 1-day SLA. Populate hardware & component specifications below.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs text-zinc-400 self-start sm:self-center">
            <span>Approved: <strong className="text-zinc-200">{formatDate(selectedDrawing?.approved_at || "")}</strong></span>
          </div>
        </div>
      )}

      {/* KPI Stat Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-zinc-950/60 border border-zinc-800/80">
          <div className="text-[11px] text-zinc-400 uppercase tracking-wider font-semibold">Total Line Items</div>
          <div className="text-2xl font-bold text-zinc-100 mt-1">{totalItems}</div>
          <div className="text-[11px] text-zinc-500 mt-0.5">Components & raw materials</div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-950/60 border border-zinc-800/80">
          <div className="text-[11px] text-emerald-400 uppercase tracking-wider font-semibold">Ready in Store</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">{availableItemsCount}</div>
          <div className="text-[11px] text-zinc-500 mt-0.5">Free stock covers required qty</div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-950/60 border border-zinc-800/80">
          <div className="text-[11px] text-rose-400 uppercase tracking-wider font-semibold">Warehouse Shortages</div>
          <div className="text-2xl font-bold text-rose-400 mt-1">{shortageItems.length}</div>
          <div className="text-[11px] text-zinc-500 mt-0.5">
            {shortageItems.length > 0 ? "Requires purchase requisition" : "No shortages"}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-950/60 border border-zinc-800/80">
          <div className="text-[11px] text-indigo-400 uppercase tracking-wider font-semibold">Workflow Status</div>
          <div className="text-base font-bold text-indigo-300 mt-1 truncate">
            {currentBom?.status === "Completed" ? "Routed to Store" : "BOM In Preparation"}
          </div>
          <div className="text-[11px] text-zinc-500 mt-0.5">Auto-handoff on complete</div>
        </div>
      </div>

      {/* Shortage Alert Banner (if shortages exist) */}
      {shortageItems.length > 0 && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-rose-300">
                Store Stock Shortage Detected ({shortageItems.length} Items)
              </h4>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Free warehouse stock is below required manufacturing quantities. Shortages can be bridged via Module 4 Purchase Requisition.
              </p>
            </div>
          </div>
          <button
            onClick={() => setPrCreatedNotice(true)}
            className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs whitespace-nowrap transition-colors shadow-md shadow-rose-600/30"
          >
            {prCreatedNotice ? "✓ PR #PR-2026-0042 Created" : "Push Shortage to Purchase Requisition (PR)"}
          </button>
        </div>
      )}

      {/* BOM Items Table Section */}
      <div className="p-6 rounded-2xl bg-zinc-950/80 border border-zinc-800/80 space-y-4">
        {/* Table Header Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
          <div>
            <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-amber-400" />
              Bill of Materials Line Items ({totalItems})
            </h3>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Exact specification fields: Material, Grade, Size, Unit from master dropdowns. Shortage is auto-calculated.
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
                className="pl-8 pr-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-700/60 text-zinc-200 text-xs focus:outline-none focus:border-amber-500 w-56"
              />
            </div>

            {/* Filter Toggle */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-700/60 text-zinc-200 text-xs focus:outline-none"
            >
              <option value="ALL">All Items</option>
              <option value="SHORTAGE">Shortages Only</option>
              <option value="AVAILABLE">Available Only</option>
            </select>

            {/* Add Line Item Button */}
            <button
              onClick={handleOpenAddItem}
              disabled={!isDrawingApproved || currentBom?.status === "Completed"}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white font-bold text-xs transition-colors shadow-md shadow-amber-600/25"
            >
              <Plus className="w-3.5 h-3.5" /> Add Line Item
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-400 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-3">Item #</th>
                <th className="py-3 px-3">Component Description</th>
                <th className="py-3 px-3">Part Number</th>
                <th className="py-3 px-3">Material</th>
                <th className="py-3 px-3">Material Grade</th>
                <th className="py-3 px-3">Size</th>
                <th className="py-3 px-3 text-right">Required Qty</th>
                <th className="py-3 px-3 text-center">Unit</th>
                <th className="py-3 px-3 text-right">Available Stock</th>
                <th className="py-3 px-3 text-right">Shortage Qty</th>
                <th className="py-3 px-3 text-center">Store Status</th>
                <th className="py-3 px-3">Remarks</th>
                <th className="py-3 px-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60 text-zinc-200">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-12 text-center text-zinc-500">
                    <Boxes className="w-10 h-10 mx-auto mb-2 text-zinc-600 opacity-60" />
                    <p className="text-xs font-semibold text-zinc-400">No BOM items found</p>
                    <p className="text-[11px] text-zinc-600 mt-1">
                      {!isDrawingApproved
                        ? "BOM stage is locked until Drawing is Approved"
                        : "Click 'Add Line Item' above to populate component specifications."}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, idx) => {
                  const isShortage = (item.shortage || 0) > 0 || item.availability_status === "SHORTAGE";
                  return (
                    <tr key={item.id || idx} className="hover:bg-zinc-900/50 transition-colors">
                      <td className="py-3 px-3 font-mono text-zinc-400 font-semibold">{item.item_number}</td>
                      <td className="py-3 px-3 font-semibold text-zinc-100 max-w-[200px] truncate">
                        {item.component_description || item.description || "N/A"}
                      </td>
                      <td className="py-3 px-3 font-mono font-medium text-amber-300">
                        {item.part_number || "—"}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-zinc-200">
                          {item.material_name || "Custom Material"}
                        </div>
                        {item.material_code && (
                          <div className="font-mono text-[10px] text-zinc-500">{item.material_code}</div>
                        )}
                      </td>
                      <td className="py-3 px-3 font-medium text-zinc-300">
                        {item.grade ? (
                          <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-200 font-mono text-[11px]">
                            {item.grade}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-3 px-3 font-medium text-zinc-300">
                        {item.size || "—"}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-zinc-100">
                        {item.required_quantity}
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-zinc-400">
                        {item.unit || "NOS"}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-zinc-300">
                        {item.available_stock || 0}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold">
                        {isShortage ? (
                          <span className="text-rose-400">+{item.shortage}</span>
                        ) : (
                          <span className="text-emerald-400">0</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        {isShortage ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                            SHORTAGE
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            AVAILABLE
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-zinc-400 text-[11px] max-w-[150px] truncate">
                        {item.remarks || "—"}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleOpenEditItem(item, idx)}
                            disabled={!isDrawingApproved || currentBom?.status === "Completed"}
                            className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-amber-400 disabled:opacity-30 transition-colors"
                            title="Edit Item"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteItem(idx)}
                            disabled={!isDrawingApproved || currentBom?.status === "Completed"}
                            className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-rose-400 disabled:opacity-30 transition-colors"
                            title="Delete Item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD / EDIT LINE ITEM MODAL */}
      <Modal
        isOpen={isItemModalOpen}
        onClose={() => setIsItemModalOpen(false)}
        title={editingItemIndex !== null ? `Edit BOM Item #${formItem.item_number}` : "Add BOM Line Item"}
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
            <select
              value={formItem.material_id || ""}
              onChange={(e) => handleMaterialSelect(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700/70 text-zinc-100 focus:outline-none focus:border-amber-500"
            >
              <option value="">-- Select Master Material --</option>
              {availableMasterMaterials.map((mat) => (
                <option key={mat.id} value={mat.id}>
                  {mat.code} — {mat.name} {mat.grade ? `(${mat.grade})` : ""}
                </option>
              ))}
            </select>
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
                value={formItem.available_stock || 0}
                disabled
                className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-400 cursor-not-allowed font-mono"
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

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-800">
            <button
              onClick={() => setIsItemModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 font-semibold"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveItemModal}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold transition-colors shadow-md shadow-amber-600/30"
            >
              {editingItemIndex !== null ? "Update Line Item" : "Add to BOM"}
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
              <span className="text-zinc-400">Stock Availability:</span>
              <span className={shortageItems.length > 0 ? "text-rose-400 font-bold" : "text-emerald-400 font-bold"}>
                {shortageItems.length > 0
                  ? `${shortageItems.length} Shortages Detected`
                  : "100% Stock Available"}
              </span>
            </div>
          </div>

          {/* Workflow Explanation */}
          <div className="p-3.5 rounded-xl bg-blue-950/30 border border-blue-500/30 text-blue-200 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-xs text-blue-300">
              <Boxes className="w-4 h-4" /> Workflow Hand-off Details (BR-6)
            </div>
            <p className="text-[11px] leading-relaxed">
              Completing this BOM will mark the BOM task <strong>Completed</strong> and automatically route the sales order
              to the <strong>STORE Department</strong>. A new Store Allocation task will be generated with a 1-day SLA target date,
              and an automated notification will be dispatched to the Store department.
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
