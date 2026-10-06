"use client";

import React, { useState } from "react";
import {
  Truck,
  Plus,
  ShoppingCart,
  FileText,
  DollarSign,
  CheckCircle2,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/Badge";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function PurchasePage() {
  const [prs] = useState([
    {
      id: "pr-01",
      pr_number: "PR-2026-0089",
      sales_order_number: "SO-2026-0042",
      material_code: "FL-ANSI-150-12",
      material_name: "ANSI 150# 12-inch WNRF Flange A105",
      quantity: 3,
      unit: "NOS",
      status: "APPROVED",
      required_by: "2026-10-15",
    },
    {
      id: "pr-02",
      pr_number: "PR-2026-0090",
      sales_order_number: "SO-2026-0043",
      material_code: "TB-SS316-19",
      material_name: "SS316 Seamless Tube 19.05 x 2.11mm",
      quantity: 120,
      unit: "MTR",
      status: "SUBMITTED",
      required_by: "2026-10-18",
    },
  ]);

  const [pos] = useState([
    {
      id: "po-01",
      po_number: "PO-2026-0034",
      supplier: "Tata Steel Tubes Division",
      total_amount: 38400,
      status: "APPROVED",
      expected_delivery: "2026-10-14",
    },
    {
      id: "po-02",
      po_number: "PO-2026-0035",
      supplier: "Jindal Stainless Plates",
      total_amount: 69700,
      status: "RECEIVED",
      expected_delivery: "2026-10-02",
    },
  ]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-100 flex items-center gap-2">
            <Truck className="w-6 h-6 text-amber-400" />
            Procurement, PR & Purchase Orders
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Automated BOM shortage requisitions (PR), supplier quotation bidding, and purchase orders (PO).
          </p>
        </div>
      </div>

      {/* Grid: PR Tracker & PO Registry */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* PR List */}
        <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-400" />
              Purchase Requisitions (PR)
            </h3>
            <span className="text-xs text-slate-500">{prs.length} Requisitions</span>
          </div>

          <div className="space-y-3">
            {prs.map((pr) => (
              <div
                key={pr.id}
                className="p-4 rounded-xl bg-slate-950/50 border border-slate-800 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-amber-400">
                    {pr.pr_number}
                  </span>
                  <StatusBadge status={pr.status} />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-200">{pr.material_name}</h4>
                  <span className="text-[11px] text-slate-400">
                    Required: {pr.quantity} {pr.unit} • Needed by: {pr.required_by}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-slate-500">
                  <span>Linked Order: {pr.sales_order_number}</span>
                  <button className="text-indigo-400 font-semibold hover:underline">
                    Create PO →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* PO List */}
        <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-emerald-400" />
              Purchase Orders (PO)
            </h3>
            <span className="text-xs text-slate-500">{pos.length} Orders</span>
          </div>

          <div className="space-y-3">
            {pos.map((po) => (
              <div
                key={po.id}
                className="p-4 rounded-xl bg-slate-950/50 border border-slate-800 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-emerald-400">
                    {po.po_number}
                  </span>
                  <StatusBadge status={po.status} />
                </div>
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-slate-200">{po.supplier}</h4>
                  <span className="font-bold text-slate-100">
                    {formatCurrency(po.total_amount)}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-slate-500">
                  <span>Expected Delivery: {po.expected_delivery}</span>
                  <button className="text-emerald-400 font-semibold hover:underline">
                    Receive GRN →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
