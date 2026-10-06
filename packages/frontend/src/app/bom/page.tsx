"use client";

import React, { useState } from "react";
import {
  Layers,
  CheckCircle2,
  AlertTriangle,
  Play,
  ShoppingCart,
  Boxes,
  Plus,
  RefreshCw,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { MOCK_BOM, MOCK_SALES_ORDERS } from "@/lib/mockData";
import { formatCurrency } from "@/lib/utils";
import { BOM, BOMItem } from "@/types";

export default function BOMPage() {
  const [bom, setBom] = useState<BOM>(MOCK_BOM);
  const [checking, setChecking] = useState(false);
  const [prCreated, setPrCreated] = useState(false);

  // Run Real-time Store Check Simulation
  const handleStoreCheck = () => {
    setChecking(true);
    setTimeout(() => {
      // Simulate inventory evaluation
      const updatedItems = bom.items.map((item) => {
        const isShortage = (item.on_hand || 0) < item.required_quantity;
        return {
          ...item,
          stock_status: isShortage ? ("SHORTAGE" as const) : ("AVAILABLE" as const),
        };
      });
      const hasShortage = updatedItems.some((i) => i.stock_status === "SHORTAGE");
      setBom({
        ...bom,
        items: updatedItems,
        has_shortage: hasShortage,
      });
      setChecking(false);
    }, 600);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-100 flex items-center gap-2">
            <Layers className="w-6 h-6 text-amber-400" />
            Bill of Materials (BOM) & Store Check
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Raw material estimation, hardware specifications, and live store stock shortage verification.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleStoreCheck}
            disabled={checking}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white font-semibold text-xs transition-colors shadow-lg shadow-amber-600/30"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? "animate-spin" : ""}`} />
            {checking ? "Checking Stores..." : "Run Store Check"}
          </button>
        </div>
      </div>

      {/* BOM Header Card */}
      <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-bold text-amber-400">
                {bom.bom_number}
              </span>
              <StatusBadge status={bom.status} />
              {bom.has_shortage ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                  Store Shortages Detected
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  100% Stock Available
                </span>
              )}
            </div>
            <h2 className="text-base font-bold text-slate-100 mt-1">
              Sales Order: SO-2026-0042 (Apex Dual Pressure Vessel 5000L)
            </h2>
          </div>

          <div className="text-right">
            <span className="text-[11px] text-slate-400 uppercase tracking-wider block">
              Estimated Material Cost
            </span>
            <span className="text-xl font-bold text-slate-100">
              {formatCurrency(bom.total_cost)}
            </span>
          </div>
        </div>

        {/* Shortage Alert Banner */}
        {bom.has_shortage && (
          <div className="mt-4 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-rose-300">
                  Insufficient Stock in Raw Material Warehouse
                </h4>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  1 item has required quantities exceeding current on-hand balance.
                </p>
              </div>
            </div>
            <button
              onClick={() => setPrCreated(true)}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs whitespace-nowrap transition-colors shadow-md shadow-rose-600/30"
            >
              {prCreated ? "✓ PR #PR-2026-0089 Created" : "Push Shortage to Purchase Requisition (PR)"}
            </button>
          </div>
        )}
      </div>

      {/* BOM Items Table */}
      <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">
          Material & Hardware Bill of Materials ({bom.items.length} Line Items)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-3">Item #</th>
                <th className="py-3 px-3">Material Code</th>
                <th className="py-3 px-3">Material Description</th>
                <th className="py-3 px-3 text-right">Required Qty</th>
                <th className="py-3 px-3 text-right">Warehouse On-Hand</th>
                <th className="py-3 px-3 text-center">Store Status</th>
                <th className="py-3 px-3 text-right">Unit Cost</th>
                <th className="py-3 px-3 text-right">Total Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-200">
              {bom.items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-3.5 px-3 font-mono text-slate-500">{item.item_number}</td>
                  <td className="py-3.5 px-3 font-mono font-bold text-indigo-400">
                    {item.material_code}
                  </td>
                  <td className="py-3.5 px-3 font-medium">{item.material_name}</td>
                  <td className="py-3.5 px-3 text-right font-semibold">
                    {item.required_quantity} {item.unit}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-slate-300">
                    {item.on_hand} {item.unit}
                  </td>
                  <td className="py-3.5 px-3 text-center">
                    {item.stock_status === "SHORTAGE" ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                        SHORTAGE
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        AVAILABLE
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-right text-slate-300">
                    {formatCurrency(item.unit_cost || 0)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-bold text-slate-100">
                    {formatCurrency(item.total_cost || 0)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
