"use client";

import React, { useState } from "react";
import {
  Boxes,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  AlertTriangle,
  Search,
  CheckCircle,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { MOCK_STOCK } from "@/lib/mockData";
import { StockSummary } from "@/types";

export default function InventoryPage() {
  const [stock, setStock] = useState<StockSummary[]>(MOCK_STOCK);
  const [search, setSearch] = useState("");
  const [inwardModalOpen, setInwardModalOpen] = useState(false);
  const [issueModalOpen, setIssueModalOpen] = useState(false);

  // Inward form
  const [selectedMaterialId, setSelectedMaterialId] = useState(MOCK_STOCK[0].material_id);
  const [inwardQty, setInwardQty] = useState(10);
  const [batchNo, setBatchNo] = useState("BATCH-2026-OCT-01");

  // Issue form
  const [issueQty, setIssueQty] = useState(2);
  const [issueJobCard, setIssueJobCard] = useState("JOB-SO-2026-0042");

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
    setInwardModalOpen(false);
  };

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
    setIssueModalOpen(false);
  };

  const filteredStock = stock.filter(
    (s) =>
      s.material_code.toLowerCase().includes(search.toLowerCase()) ||
      s.material_name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-100 flex items-center gap-2">
            <Boxes className="w-6 h-6 text-amber-400" />
            Raw Material Stores & Inventory Ledger
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Immutable transaction ledger: On-Hand = Total Inward - Total Issued. Real-time reservation allocation.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setInwardModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors shadow-lg shadow-emerald-600/30"
          >
            <ArrowDownLeft className="w-4 h-4 stroke-[2.5]" />
            Receive Inward Stock
          </button>
          <button
            onClick={() => setIssueModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors shadow-lg shadow-indigo-600/30"
          >
            <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
            Issue to Production
          </button>
        </div>
      </div>

      {/* Search Bar */}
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
      </div>

      {/* Stock Summary Table */}
      <div className="rounded-2xl bg-slate-900/60 border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/40 text-slate-400 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Material Code</th>
                <th className="py-3 px-4">Item Name / Specification</th>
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
                  <td className="py-3.5 px-4 font-mono font-bold text-amber-400">
                    {s.material_code}
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-300">
                    {s.material_name}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-100">
                    {s.on_hand} {s.unit}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-slate-400">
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

      {/* Inward Modal */}
      <Modal
        isOpen={inwardModalOpen}
        onClose={() => setInwardModalOpen(false)}
        title="Record Goods Inward Receipt (GRN)"
        description="Creates an immutable inward transaction in the stock ledger with batch provenance."
      >
        <form onSubmit={handleInward} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Select Material
            </label>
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
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Received Quantity
              </label>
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
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Batch / Heat Number
              </label>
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
        description="Deducts stock from free balance and logs material consumption against shopfloor Job Card."
      >
        <form onSubmit={handleIssue} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Select Material
            </label>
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
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Issue Quantity
              </label>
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
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Target Job Card
              </label>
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
