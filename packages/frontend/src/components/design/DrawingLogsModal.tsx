"use client";

import React from "react";
import {
  Lock,
  CheckCircle2,
  XCircle,
  Calendar,
  UploadCloud,
  Activity,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Drawing } from "@/types";
import { formatDate, formatDateTime } from "@/lib/utils";

interface DrawingLogsModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDrawing: Drawing | null;
}

export function DrawingLogsModal({
  isOpen,
  onClose,
  selectedDrawing,
}: DrawingLogsModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="3xl"
      title={`Audit & Change Logs: ${selectedDrawing?.drawing_number || ""}`}
      description={`${selectedDrawing?.title || ""} • ${selectedDrawing?.current_revision || "Rev A"} • Complete timeline of all modifications, approvals, rejections and schedule date changes`}
    >
      <div className="space-y-4">
        {/* Quick Header Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
          <div>
            <span className="text-slate-500 block text-[10px] uppercase font-bold">Status</span>
            <span className="font-bold text-violet-400">{selectedDrawing?.status}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px] uppercase font-bold">Start Date (Fixed)</span>
            <span className="font-mono text-slate-300 flex items-center gap-1">
              <Lock className="w-3 h-3 text-slate-500" />
              {formatDate(selectedDrawing?.design_start_date)}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px] uppercase font-bold">Target Date</span>
            <span className="font-mono text-amber-400 font-semibold">
              {formatDate(selectedDrawing?.target_completion_date)}
            </span>
          </div>
        </div>

        {/* Timeline of Logs */}
        <div className="max-h-[500px] overflow-y-auto pr-1 space-y-3 custom-scrollbar">
          {(selectedDrawing?.activity_logs || []).length === 0 ? (
            <div className="p-8 text-center rounded-xl bg-slate-950/60 border border-slate-800 text-slate-500 text-xs">
              No activity logs recorded yet.
            </div>
          ) : (
            selectedDrawing?.activity_logs?.map((log) => {
              const isSignOff = log.action_type === "SIGN_OFF";
              const isDateChange = log.action_type === "DATE_CHANGED";
              const isDoc = log.action_type === "DOC_UPLOAD";
              const isApproved =
                isSignOff &&
                (log.description.toLowerCase().includes("approved") || log.new_value === "Approved");
              const isRejected =
                isSignOff &&
                (log.description.toLowerCase().includes("reject") ||
                  log.description.toLowerCase().includes("revision") ||
                  log.new_value === "Revision Required");

              return (
                <div
                  key={log.id}
                  className={`p-4 rounded-xl border text-xs space-y-2 transition-all ${
                    isApproved
                      ? "bg-emerald-950/20 border-emerald-500/40"
                      : isRejected
                      ? "bg-rose-950/20 border-rose-500/40"
                      : isDateChange
                      ? "bg-amber-950/20 border-amber-500/40"
                      : isDoc
                      ? "bg-violet-950/20 border-violet-500/40"
                      : "bg-slate-950 border-slate-800"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {isApproved ? (
                        <span className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                          <CheckCircle2 className="w-4 h-4" />
                        </span>
                      ) : isRejected ? (
                        <span className="p-1.5 rounded-lg bg-rose-500/20 text-rose-400 border border-rose-500/30">
                          <XCircle className="w-4 h-4" />
                        </span>
                      ) : isDateChange ? (
                        <span className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
                          <Calendar className="w-4 h-4" />
                        </span>
                      ) : isDoc ? (
                        <span className="p-1.5 rounded-lg bg-violet-500/20 text-violet-400 border border-violet-500/30">
                          <UploadCloud className="w-4 h-4" />
                        </span>
                      ) : (
                        <span className="p-1.5 rounded-lg bg-slate-800 text-slate-300 border border-slate-700">
                          <Activity className="w-4 h-4" />
                        </span>
                      )}
                      <div>
                        <span className="font-bold text-slate-100 block">
                          {log.description}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Logged by <strong className="text-slate-200">{log.changed_by}</strong>
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="font-mono text-[11px] text-slate-400 block">
                        {formatDateTime(log.created_at)}
                      </span>
                      {log.duration_from_previous && (
                        <span className="text-[10px] text-violet-400 font-mono">
                          ⏱️ {log.duration_from_previous}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Prominent Reason / Comments box */}
                  {log.reason && (
                    <div
                      className={`mt-2 p-2.5 rounded-lg border text-xs leading-relaxed ${
                        isApproved
                          ? "bg-emerald-950/40 border-emerald-500/30 text-emerald-200"
                          : isRejected
                          ? "bg-rose-950/40 border-rose-500/30 text-rose-200"
                          : isDateChange
                          ? "bg-amber-950/40 border-amber-500/30 text-amber-200"
                          : "bg-slate-900 border-slate-800 text-slate-300"
                      }`}
                    >
                      <div className="font-bold text-[10px] uppercase tracking-wider opacity-80 mb-0.5">
                        {isApproved
                          ? "✓ Approval Reason & Comments:"
                          : isRejected
                          ? "⚠ Rejection Reason & Required Changes:"
                          : isDateChange
                          ? "📅 Reason for Schedule Change:"
                          : "Remarks / Reason:"}
                      </div>
                      <p className="italic">"{log.reason}"</p>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="pt-3 border-t border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
          >
            Close Logs
          </button>
        </div>
      </div>
    </Modal>
  );
}
