"use client";

import React, { useState } from "react";
import {
  ShieldCheck,
  Plus,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RotateCcw,
  Search,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { formatDateTime } from "@/lib/utils";
import { QCInspection } from "@/types";

export default function QCPage() {
  const [inspections, setInspections] = useState<QCInspection[]>([
    {
      id: "qc-01",
      inspection_number: "QC-2026-0042-01",
      sales_order_id: "so-101",
      result: "APPROVED",
      overall_remarks: "Hydrostatic test sustained 15.5 bar for 60 mins. Zero pressure drop.",
      inspected_by_name: "Elena Rostova",
      created_at: "2026-10-04T15:30:00Z",
    },
    {
      id: "qc-02",
      inspection_number: "QC-2026-0043-01",
      sales_order_id: "so-102",
      result: "REWORK_REQUIRED",
      overall_remarks: "Nozzle N1 flange face surface roughness Ra 6.3 exceeds Ra 3.2 spec.",
      inspected_by_name: "Elena Rostova",
      created_at: "2026-10-03T11:00:00Z",
    },
  ]);

  const [isLogOpen, setIsLogOpen] = useState(false);
  const [targetOrder, setTargetOrder] = useState("SO-2026-0044");
  const [result, setResult] = useState<QCInspection["result"]>("APPROVED");
  const [remarks, setRemarks] = useState("");

  const handleLogInspection = (e: React.FormEvent) => {
    e.preventDefault();
    const newIns: QCInspection = {
      id: `qc-${Date.now()}`,
      inspection_number: `QC-2026-00${inspections.length + 45}`,
      sales_order_id: targetOrder,
      result: result,
      overall_remarks: remarks,
      inspected_by_name: "Elena Rostova",
      created_at: new Date().toISOString(),
    };
    setInspections([newIns, ...inspections]);
    setIsLogOpen(false);
    setRemarks("");
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-100 flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-rose-400" />
            Quality Assurance & Non-Destructive Testing (QC)
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Checklist verification, dimensional calibration, Hydrostatic test certificates, and rework orders.
          </p>
        </div>

        <button
          onClick={() => setIsLogOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition-colors shadow-lg shadow-rose-600/30"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          Log Inspection Report
        </button>
      </div>

      {/* Inspections Table */}
      <div className="rounded-2xl bg-slate-900/60 border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/40 text-slate-400 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Inspection #</th>
                <th className="py-3 px-4">Target Order</th>
                <th className="py-3 px-4">Result Verdict</th>
                <th className="py-3 px-4">Quality Inspector</th>
                <th className="py-3 px-4">Inspection Notes & Test Summary</th>
                <th className="py-3 px-4">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-200">
              {inspections.map((ins) => (
                <tr key={ins.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-rose-400">
                    {ins.inspection_number}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-medium text-indigo-400">
                    {ins.sales_order_id}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={ins.result} />
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-300">
                    {ins.inspected_by_name}
                  </td>
                  <td className="py-3.5 px-4 text-slate-300 max-w-md">
                    {ins.overall_remarks}
                  </td>
                  <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                    {formatDateTime(ins.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Log Inspection Modal */}
      <Modal
        isOpen={isLogOpen}
        onClose={() => setIsLogOpen(false)}
        title="Record Quality Control Inspection"
        description="Verify compliance with ISO 9001 and ASME Sec VIII standards before dispatch clearance."
      >
        <form onSubmit={handleLogInspection} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Sales Order Reference
            </label>
            <input
              type="text"
              required
              value={targetOrder}
              onChange={(e) => setTargetOrder(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Inspection Verdict
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["APPROVED", "REWORK_REQUIRED", "REJECTED"] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setResult(opt)}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all ${
                    result === opt
                      ? opt === "APPROVED"
                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-500"
                        : opt === "REWORK_REQUIRED"
                        ? "bg-amber-500/20 text-amber-300 border-amber-500"
                        : "bg-rose-500/20 text-rose-300 border-rose-500"
                      : "bg-slate-950 border-slate-800 text-slate-400"
                  }`}
                >
                  {opt.replace(/_/g, " ")}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Inspection Findings & Dimensional Report
            </label>
            <textarea
              rows={3}
              required
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Radiography test (RT) on seam 100% compliant. Dimensions verified within ±0.5mm."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsLogOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs shadow-lg shadow-rose-600/30"
            >
              Submit Inspection
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
