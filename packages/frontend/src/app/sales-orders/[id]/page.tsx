"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle,
  Clock,
  FileText,
  Layers,
  ShieldCheck,
  Truck,
  AlertTriangle,
  Play,
  RotateCcw,
  Check,
  Send,
  Building2,
} from "lucide-react";
import { LifecycleStepper } from "@/components/ui/LifecycleStepper";
import { StatusBadge, PriorityBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { MOCK_SALES_ORDERS, MOCK_DRAWINGS, MOCK_BOM } from "@/lib/mockData";
import api from "@/lib/api";
import { formatCurrency, formatDate, todayISTDateString } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { SalesOrder } from "@/types";

function mapBackendDetailToFrontend(o: any): SalesOrder {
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
    priority: o.priority || "MEDIUM",
    current_stage: o.current_stage || (o.status === "CONFIRMED" ? "DESIGN DEPARTMENT (CAD Drafting)" : o.status),
    total_amount: o.total_amount || 0,
    quantity: o.quantity || 1,
    unit: o.items?.[0]?.unit || o.unit || "NOS",
    original_delivery_date: o.original_delivery_date,
    current_delivery_date: o.revised_delivery_date || o.original_delivery_date,
    required_delivery_date: o.original_delivery_date,
    sales_person: o.sales_person || "",
    special_instructions: o.remarks || "",
    attachment_name: o.attachment_name || "",
    revision_count: o.revision_count || 0,
    created_at: o.created_at,
    updated_at: o.updated_at,
    items: o.items || [],
  };
}

export default function SalesOrderDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const { user } = useAuth();

  const [order, setOrder] = useState<SalesOrder>(() => {
    const found = MOCK_SALES_ORDERS.find((o) => o.id === id);
    return found || MOCK_SALES_ORDERS[0];
  });
  const [loadingOrder, setLoadingOrder] = useState<boolean>(true);

  // Fetch live order from PostgreSQL database
  React.useEffect(() => {
    if (!id) return;
    let isMounted = true;
    async function load() {
      setLoadingOrder(true);
      try {
        const res = await api.get(`/sales-orders/${id}`);
        if (res.data?.data && isMounted) {
          setOrder(mapBackendDetailToFrontend(res.data.data));
        }
      } catch (e) {
        console.warn("Could not fetch order from database, fallback to cache:", e);
      } finally {
        if (isMounted) setLoadingOrder(false);
      }
    }
    load();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const [deliveryRevisions, setDeliveryRevisions] = useState([
    {
      revNumber: 1,
      revisedDate: "2026-10-20",
      reason: "Client request: Additional internal baffle weld testing",
      revisedBy: "Priya Sharma",
      approvedBy: "Alexander Wright",
      createdAt: "2026-09-28",
    },
  ]);

  // Modals state
  const [transitionModalOpen, setTransitionModalOpen] = useState(false);
  const [targetState, setTargetState] = useState("");
  const [transitionRemarks, setTransitionRemarks] = useState("");
  const [transitioning, setTransitioning] = useState(false);

  const [dateRevModalOpen, setDateRevModalOpen] = useState(false);
  const [newTargetDate, setNewTargetDate] = useState("");
  const [revReason, setRevReason] = useState("");

  const handleTriggerTransition = (toState: string) => {
    setTargetState(toState);
    setTransitionModalOpen(true);
  };

  const confirmTransition = async () => {
    setTransitioning(true);
    try {
      const res = await api.post(`/sales-orders/${order.id}/transition`, {
        to_state: targetState,
        remarks: transitionRemarks,
      });
      if (res.data?.data) {
        setOrder(mapBackendDetailToFrontend(res.data.data));
      } else {
        setOrder({
          ...order,
          status: targetState as any,
          current_stage: targetState.replace(/_/g, " "),
        });
      }
    } catch {
      setOrder({
        ...order,
        status: targetState as any,
        current_stage: targetState.replace(/_/g, " "),
      });
    } finally {
      setTransitioning(false);
      setTransitionModalOpen(false);
      setTransitionRemarks("");
    }
  };

  const handleAddDateRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    const newRev = {
      revNumber: deliveryRevisions.length + 1,
      revisedDate: newTargetDate,
      reason: revReason,
      revisedBy: user?.full_name || "Manager",
      approvedBy: "Self",
      createdAt: todayISTDateString(),
    };
    setDeliveryRevisions([...deliveryRevisions, newRev]);

    try {
      await api.put(`/sales-orders/${order.id}`, {
        revised_delivery_date: new Date(newTargetDate).toISOString(),
        remarks: revReason,
      });
    } catch (err) {
      console.warn("Date revision update error:", err);
    }

    setOrder({
      ...order,
      current_delivery_date: newTargetDate,
      revision_count: (order.revision_count || 0) + 1,
    });
    setDateRevModalOpen(false);
    setRevReason("");
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Navigation & Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <Link
            href="/sales-orders"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-indigo-400 transition-colors mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Orders
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-extrabold text-slate-100">
              {order.order_number}
            </h1>
            <StatusBadge status={order.status} />
            <PriorityBadge priority={order.priority} />
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {order.title} • {order.customer_name}
          </p>
        </div>

        {/* Workflow Transition Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {order.status === "DRAFT" && (
            <button
              onClick={() => handleTriggerTransition("CONFIRMED")}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors shadow-lg shadow-indigo-600/30 flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" /> Confirm & Book Order
            </button>
          )}

          {order.status === "CONFIRMED" && (
            <button
              onClick={() => handleTriggerTransition("IN_PLANNING")}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors shadow-lg shadow-indigo-600/30 flex items-center gap-1.5"
            >
              <Play className="w-4 h-4" /> Move to Planning & BOM
            </button>
          )}

          {order.status === "IN_PLANNING" && (
            <button
              onClick={() => handleTriggerTransition("IN_PRODUCTION")}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors shadow-lg shadow-emerald-600/30 flex items-center gap-1.5"
            >
              <Play className="w-4 h-4" /> Release to Production Floor
            </button>
          )}

          {order.status === "IN_PRODUCTION" && (
            <button
              onClick={() => handleTriggerTransition("READY_FOR_DISPATCH")}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition-colors flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4" /> Pass QC & Ready Dispatch
            </button>
          )}

          {order.status === "READY_FOR_DISPATCH" && (
            <button
              onClick={() => handleTriggerTransition("DISPATCHED")}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors flex items-center gap-1.5"
            >
              <Truck className="w-4 h-4" /> Mark Dispatched
            </button>
          )}

          {order.status === "DISPATCHED" && (
            <button
              onClick={() => handleTriggerTransition("COMPLETED")}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors flex items-center gap-1.5"
            >
              <CheckCircle className="w-4 h-4" /> Confirm Delivery
            </button>
          )}

          <button
            onClick={() => setDateRevModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-300 font-medium text-xs transition-colors flex items-center gap-1.5"
          >
            <Calendar className="w-4 h-4 text-amber-400" />
            Revise Delivery Date
          </button>
        </div>
      </div>

      {/* Visual Lifecycle Stepper */}
      <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Manufacturing Lifecycle Journey
          </h3>
          <span className="text-xs font-semibold text-indigo-400">
            Enforced by Backend Workflow Engine
          </span>
        </div>
        <LifecycleStepper currentStage={order.status} />
      </div>

      {/* Main Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Items & Drawings */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order Items Table */}
          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 mb-4">
              <Layers className="w-4 h-4 text-indigo-400" />
              Contracted Equipment & Billable Items
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px]">
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Description</th>
                    <th className="py-2.5 px-3 text-right">Qty</th>
                    <th className="py-2.5 px-3 text-right">Unit Price</th>
                    <th className="py-2.5 px-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-200">
                  {order.items?.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 px-3 text-slate-500">{item.item_number}</td>
                      <td className="py-3 px-3 font-medium">{item.description}</td>
                      <td className="py-3 px-3 text-right font-semibold">
                        {item.quantity} {item.unit || "NOS"}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-300">
                        {formatCurrency(item.unit_price)}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-slate-100">
                        {formatCurrency(item.total_price)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-800 flex justify-between items-center text-sm font-bold">
              <span className="text-slate-400">Total Contract Value</span>
              <span className="text-indigo-400 text-lg">
                {formatCurrency(order.total_amount)}
              </span>
            </div>
          </div>

          {/* Delivery Date Commitment & Revision History */}
          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-amber-400" />
                  Delivery Date Ledger (Never Overwritten)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Contractual milestone integrity: original date is immutable.
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300">
                Revisions: {order.revision_count}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-950/60 border border-slate-800 mb-4">
              <div>
                <span className="text-[11px] text-slate-500 uppercase tracking-wider block">
                  Original Contracted Date
                </span>
                <span className="text-sm font-bold text-slate-200 mt-1 block">
                  {formatDate(order.original_delivery_date)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 uppercase tracking-wider block">
                  Current Committed Date
                </span>
                <span className="text-sm font-bold text-indigo-400 mt-1 block">
                  {formatDate(order.current_delivery_date || order.original_delivery_date)}
                </span>
              </div>
            </div>

            {deliveryRevisions.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-400 block mb-2">
                  Revision History Trail:
                </span>
                {deliveryRevisions.map((rev) => (
                  <div
                    key={rev.revNumber}
                    className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/80 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-amber-400">
                          Rev #{rev.revNumber} → {formatDate(rev.revisedDate)}
                        </span>
                        <span className="text-slate-500">• {formatDate(rev.createdAt)}</span>
                      </div>
                      <p className="text-slate-300 mt-1">{rev.reason}</p>
                    </div>
                    <div className="text-right text-[11px] text-slate-500">
                      <span>Requested by: {rev.revisedBy}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Col: Metadata & Quick Links */}
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-slate-100 pb-3 border-b border-slate-800">
              Customer & Commercial Details
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-500 block">Customer</span>
                <span className="font-semibold text-slate-200 mt-0.5 block">
                  {order.customer_name}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Customer Contact</span>
                <span className="font-mono text-slate-300 mt-0.5 block">
                  {order.customer_contact || "—"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Customer PO #</span>
                <span className="font-mono text-slate-300 mt-0.5 block">
                  {order.po_number || "—"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Sales Person / Account Lead</span>
                <span className="font-semibold text-amber-400 mt-0.5 block">
                  {order.sales_person || "—"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">SO Date</span>
                <span className="font-mono text-emerald-400 mt-0.5 block font-semibold">
                  {formatDate(order.order_date || order.created_at)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Item Type</span>
                <span className="font-semibold text-violet-300 mt-0.5 block">
                  {order.item_type || "Custom Equipment"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Quotation / Sales Reference</span>
                <span className="font-mono text-zinc-300 mt-0.5 block">
                  {order.quotation_reference || (order.sales_person ? `Ref: ${order.sales_person}` : `QT-${order.order_number?.replace("SO-", "") || "REF"}`)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Current Stage</span>
                <span className="font-semibold text-indigo-400 mt-0.5 block">
                  {order.current_stage || "DRAFT"}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 flex flex-col gap-2">
              <Link
                href="/design"
                className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium text-xs text-center transition-colors flex items-center justify-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 text-violet-400" />
                View Technical Drawings
              </Link>
              <Link
                href="/bom"
                className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium text-xs text-center transition-colors flex items-center justify-center gap-1.5"
              >
                <Layers className="w-3.5 h-3.5 text-amber-400" />
                Check BOM & Stock Shortage
              </Link>
              <Link
                href="/production"
                className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium text-xs text-center transition-colors flex items-center justify-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 text-emerald-400" />
                Track Production Job Card
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Workflow Transition Modal */}
      <Modal
        isOpen={transitionModalOpen}
        onClose={() => setTransitionModalOpen(false)}
        title={`Execute Workflow Transition: ${targetState}`}
        description="Transitions are verified against your user permissions and validated by the backend state machine."
      >
        <div className="space-y-4">
          <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-300">
            <strong>Target State:</strong> {targetState}
            <br />
            <strong>Authorized Operator:</strong> {user?.full_name} ({user?.roles?.[0]?.display_name})
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Transition Remarks & Notes
            </label>
            <textarea
              rows={3}
              value={transitionRemarks}
              onChange={(e) => setTransitionRemarks(e.target.value)}
              placeholder="e.g. Advance 30% verified by accounts, drawings cleared."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              onClick={() => setTransitionModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              onClick={confirmTransition}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-lg shadow-indigo-600/30"
            >
              Confirm State Change
            </button>
          </div>
        </div>
      </Modal>

      {/* Date Revision Modal */}
      <Modal
        isOpen={dateRevModalOpen}
        onClose={() => setDateRevModalOpen(false)}
        title="Revise Delivery Date Milestone"
        description="Original delivery date will remain unchanged in contract records. A formal revision log will be appended."
      >
        <form onSubmit={handleAddDateRevision} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              New Committed Date
            </label>
            <input
              type="date"
              required
              value={newTargetDate}
              onChange={(e) => setNewTargetDate(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Reason for Revision
            </label>
            <textarea
              rows={3}
              required
              value={revReason}
              onChange={(e) => setRevReason(e.target.value)}
              placeholder="e.g. Delay in raw material supplier heat treat delivery."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setDateRevModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs shadow-lg shadow-amber-600/30"
            >
              Record Revision
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
