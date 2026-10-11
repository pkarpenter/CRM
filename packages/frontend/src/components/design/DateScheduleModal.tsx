"use client";

import React from "react";
import { Lock } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Drawing } from "@/types";
import { formatDate } from "@/lib/utils";

interface DateScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDrawing: Drawing | null;
  dateTargetValue: string;
  setDateTargetValue: (v: string) => void;
  dateActualValue: string;
  setDateActualValue: (v: string) => void;
  dateChangeReason: string;
  setDateChangeReason: (v: string) => void;
  handleUpdateDatesSubmit: (e: React.FormEvent) => void;
}

export function DateScheduleModal({
  isOpen,
  onClose,
  selectedDrawing,
  dateTargetValue,
  setDateTargetValue,
  dateActualValue,
  setDateActualValue,
  dateChangeReason,
  setDateChangeReason,
  handleUpdateDatesSubmit,
}: DateScheduleModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="lg"
      title={`Update Schedule: ${selectedDrawing?.drawing_number || ""}`}
      description="Target completion and actual completion dates can be rescheduled. Start date is permanently fixed on creation."
    >
      <form onSubmit={handleUpdateDatesSubmit} className="space-y-4">
        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
          <div>
            <span className="text-slate-500 block text-[10px] uppercase font-bold">Drawing Scope</span>
            <span className="font-bold text-slate-200">{selectedDrawing?.title}</span>
          </div>
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-violet-950 text-violet-300 border border-violet-800/40">
            {selectedDrawing?.current_revision || "Rev A"}
          </span>
        </div>

        {/* Start Date - Permanently Fixed */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              <span>Start Date (Permanent & Fixed)</span>
            </label>
            <span className="text-[10px] text-amber-400 font-medium">Locked (Cannot be changed)</span>
          </div>
          <input
            type="text"
            disabled
            readOnly
            value={formatDate(selectedDrawing?.design_start_date)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-400 font-mono opacity-80 cursor-not-allowed"
          />
          <p className="text-[10px] text-slate-500 mt-1">
            The initial start date is fixed at creation and cannot be edited.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Target Completion Date */}
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Target Completion Date *
            </label>
            <input
              type="date"
              required
              value={dateTargetValue}
              onChange={(e) => setDateTargetValue(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
            />
          </div>

          {/* Actual Completion Date */}
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Actual Completion Date
            </label>
            <input
              type="date"
              value={dateActualValue}
              onChange={(e) => setDateActualValue(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
            />
          </div>
        </div>

        {/* Mandatory Reason for Date Change */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-slate-300">
              Reason for Schedule / Date Change *
            </label>
            <span className="text-[10px] text-rose-400 font-medium">Required for Audit Trail</span>
          </div>
          <textarea
            rows={3}
            required
            value={dateChangeReason}
            onChange={(e) => setDateChangeReason(e.target.value)}
            placeholder="Explain why target / actual dates are being changed (e.g. Client requested design modification, nozzle recalculation needed, fabrication schedule revised)..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-violet-500"
          />
          <p className="text-[10px] text-slate-500 mt-1">
            This reason will be permanently recorded in the Audit Logs under your name with the current timestamp.
          </p>
        </div>

        <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs shadow-lg shadow-violet-600/30"
          >
            Update Dates & Save Log
          </button>
        </div>
      </form>
    </Modal>
  );
}
