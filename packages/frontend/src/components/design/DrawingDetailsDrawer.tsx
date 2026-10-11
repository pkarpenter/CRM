"use client";

import React from "react";
import {
  FileText,
  ChevronDown,
  Edit3,
  CheckCircle2,
  XCircle,
  Clock,
  Calendar,
  Lock,
  FolderOpen,
  UploadCloud,
  Eye,
  Trash2,
  History,
  Activity,
  Plus,
} from "lucide-react";
import { Drawer } from "@/components/ui/Drawer";
import { Drawing, DrawingStatus, DesignDocument } from "@/types";
import { formatDate, formatDateTime } from "@/lib/utils";

// Format file size
function formatBytes(bytes?: number): string {
  if (!bytes) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

interface DrawingDetailsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDrawing: Drawing | null;
  activeLinkedOrder: any;
  handleQuickStatusChange: (drawingId: string, newStatus: DrawingStatus) => void;
  getStatusBadgeStyle: (st: string) => string;
  drawingStatuses: DrawingStatus[];
  onOpenEdit: (drawing: Drawing) => void;
  onOpenSignOff: () => void;
  onOpenDateModal: (drawing: Drawing) => void;
  onOpenDocUpload: () => void;
  onOpenDocPreview: (doc: DesignDocument) => void;
  promptDeleteDoc: (doc: DesignDocument) => void;
  onOpenNewRevision: () => void;
}

export function DrawingDetailsDrawer({
  isOpen,
  onClose,
  selectedDrawing,
  activeLinkedOrder,
  handleQuickStatusChange,
  getStatusBadgeStyle,
  drawingStatuses,
  onOpenEdit,
  onOpenSignOff,
  onOpenDateModal,
  onOpenDocUpload,
  onOpenDocPreview,
  promptDeleteDoc,
  onOpenNewRevision,
}: DrawingDetailsDrawerProps) {
  if (!selectedDrawing) return null;

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={selectedDrawing?.title || "Drawing Details"}
      description={`${selectedDrawing?.drawing_number || ""} • ${selectedDrawing?.current_revision || "Rev A"} • ${selectedDrawing?.customer_name || ""}`}
      icon={FileText}
      maxWidth="2xl"
    >
      <div className="space-y-6">
        {/* Quick Status Bar with Interactive Dropdown */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-950 border border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs text-violet-400 font-extrabold">
              {selectedDrawing.drawing_number}
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-violet-950/60 text-violet-300 border border-violet-800/40">
              {selectedDrawing.current_revision || "Rev A"}
            </span>
            {/* Live Status Dropdown */}
            <div className="relative">
              <select
                value={selectedDrawing.status}
                onChange={(e) => handleQuickStatusChange(selectedDrawing.id, e.target.value as DrawingStatus)}
                className={`appearance-none pl-3 pr-7 py-1 rounded-xl text-xs font-bold border transition-all cursor-pointer focus:outline-none ${getStatusBadgeStyle(
                  selectedDrawing.status
                )}`}
              >
                {drawingStatuses.map((st) => (
                  <option key={st} value={st} className="bg-slate-900 text-slate-100 font-medium">
                    {st}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-80" />
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onOpenEdit(selectedDrawing);
                onClose();
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1 border border-slate-700"
            >
              <Edit3 className="w-3 h-3 text-amber-400" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSignOff();
              }}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 shadow-sm"
            >
              <CheckCircle2 className="w-3 h-3" />
              Sign-off
            </button>
          </div>
        </div>

        {/* Specifications Matrix */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
              Sales Order No.
            </span>
            <span className="font-mono font-bold text-blue-400">
              {selectedDrawing.sales_order_number || activeLinkedOrder?.order_number || "—"}
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
              Customer
            </span>
            <span className="font-semibold text-slate-200 truncate block">
              {selectedDrawing.customer_name || "Apex Engineering Ltd"}
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
              Assigned Engineer
            </span>
            <span className="font-medium text-amber-300">
              {selectedDrawing.assigned_to || "Unassigned"}
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
              Quantity
            </span>
            <span className="font-bold text-white">
              {selectedDrawing.quantity || 1} Units
            </span>
          </div>
        </div>

        {/* Engineering Review & Decision Sign-Off Banner */}
        <div className={`p-4 rounded-xl border text-xs space-y-2.5 ${
          selectedDrawing.status === "Approved"
            ? "bg-emerald-950/20 border-emerald-500/30 text-emerald-300"
            : selectedDrawing.status === "Revision Required"
            ? "bg-rose-950/20 border-rose-500/30 text-rose-300"
            : "bg-slate-950 border-slate-800 text-slate-400"
        }`}>
          <div className="flex items-center justify-between">
            <span className="font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
              {selectedDrawing.status === "Approved" ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Approved for Fabrication
                </>
              ) : selectedDrawing.status === "Revision Required" ? (
                <>
                  <XCircle className="w-4 h-4 text-rose-400" />
                  Revision Required / Rejected
                </>
              ) : (
                <>
                  <Clock className="w-4 h-4 text-amber-400" />
                  Engineering Review Pending
                </>
              )}
            </span>
            {(selectedDrawing.approved_at || selectedDrawing.actual_completion_date) && (
              <span className="font-mono text-[10px] text-slate-400">
                {formatDateTime(selectedDrawing.approved_at || selectedDrawing.actual_completion_date)}
              </span>
            )}
          </div>

          {selectedDrawing.approved_by && (
            <div className="text-[11px] text-slate-300">
              <span className="text-slate-400 font-medium">Decided by:</span>{" "}
              <strong className="text-white font-semibold">{selectedDrawing.approved_by}</strong>
            </div>
          )}

          {selectedDrawing.approval_reason && (
            <div className="p-2.5 rounded-lg bg-black/40 border border-slate-800/80 text-[11px] text-slate-200">
              <span className="text-slate-400 font-semibold block text-[10px] uppercase mb-0.5">Decision Reason / Remarks:</span>
              <p className="italic">"{selectedDrawing.approval_reason}"</p>
            </div>
          )}
        </div>

        {/* Dates Row with Quick Update Button */}
        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
            <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              Drawing Schedule & Timeline
            </span>
            <button
              type="button"
              onClick={() => onOpenDateModal(selectedDrawing)}
              className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[11px] font-semibold flex items-center gap-1 transition-all"
            >
              <Edit3 className="w-3 h-3" />
              <span>Update Dates</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] pt-1">
            <div>
              <span className="text-slate-500 flex items-center gap-1 mb-0.5">
                <Lock className="w-2.5 h-2.5 text-zinc-500" />
                Start Date:
              </span>
              <span className="font-mono text-slate-300">{formatDate(selectedDrawing.design_start_date)}</span>
              <span className="text-[9px] text-zinc-500 block">Permanent</span>
            </div>
            <div>
              <span className="text-slate-500 block mb-0.5">Target Date:</span>
              <span className="font-mono text-amber-400 font-bold">{formatDate(selectedDrawing.target_completion_date)}</span>
            </div>
            <div>
              <span className="text-slate-500 block mb-0.5">Actual Date:</span>
              <span className="font-mono text-emerald-400 font-bold">{formatDate(selectedDrawing.actual_completion_date) || "In Progress"}</span>
            </div>
            <div>
              <span className="text-slate-500 block mb-0.5 flex items-center gap-1">
                <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" />
                Approved:
              </span>
              {selectedDrawing.status === "Approved" ? (
                <span className="font-mono text-emerald-400 font-bold text-[10px] block">
                  {formatDateTime(selectedDrawing.approved_at || selectedDrawing.actual_completion_date)}
                </span>
              ) : (
                <span className="text-zinc-500 italic text-[10px] block">Pending</span>
              )}
            </div>
          </div>
        </div>

        {/* Documents Vault */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <FolderOpen className="w-4 h-4 text-violet-400" />
              Attached Technical Vault Files ({(selectedDrawing.documents || []).length})
            </h4>
            <button
              type="button"
              onClick={onOpenDocUpload}
              className="text-xs text-violet-400 hover:text-violet-300 font-semibold flex items-center gap-1"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              Upload
            </button>
          </div>

          {(selectedDrawing.documents || []).length === 0 ? (
            <div className="p-6 rounded-xl bg-slate-950 border border-dashed border-slate-800 text-center text-xs text-slate-500">
              No blueprints uploaded yet.
            </div>
          ) : (
            <div className="space-y-2">
              {selectedDrawing.documents.map((doc) => (
                <div
                  key={doc.id}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-violet-950 text-violet-300 border border-violet-800">
                        {doc.doc_type}
                      </span>
                      <span className="font-semibold text-slate-200 truncate">{doc.file_name}</span>
                    </div>
                    <span className="text-[10px] text-slate-500 block mt-0.5">
                      {formatBytes(doc.file_size)} • {formatDate(doc.uploaded_at)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenDocPreview(doc)}
                      className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                      title="Preview Technical Document"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => promptDeleteDoc(doc)}
                      className="p-1.5 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-400"
                      title="Delete Technical Document"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ─── Status & Data Change Audit Trail (With elapsed durations) ─── */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between pb-1 border-b border-slate-800">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <History className="w-4 h-4 text-violet-400" />
              Status & Data Change Audit Trail
            </h4>
            <span className="text-[10px] text-slate-500 font-mono">
              {(selectedDrawing.activity_logs || []).length} events
            </span>
          </div>

          <div className="space-y-2">
            {(selectedDrawing.activity_logs || []).length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800 text-center text-xs text-slate-500">
                No change records logged yet.
              </div>
            ) : (
              selectedDrawing.activity_logs?.map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-200 flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-violet-400" />
                      {log.description}
                    </span>
                    {log.duration_from_previous && (
                      <span className="px-2 py-0.5 rounded-full bg-violet-950/60 border border-violet-800/40 text-violet-300 font-mono text-[10px] font-bold">
                        ⏱️ {log.duration_from_previous}
                      </span>
                    )}
                  </div>
                  {log.reason && (
                    <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-300 italic">
                      <strong className="not-italic text-slate-400 font-semibold block text-[10px] uppercase mb-0.5">Reason / Remarks:</strong>
                      "{log.reason}"
                    </div>
                  )}
                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5">
                    <span>by {log.changed_by}</span>
                    <span className="font-mono">{formatDateTime(log.created_at)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Revisions History */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Revision Change History
            </h4>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenNewRevision();
              }}
              className="text-xs text-violet-400 hover:text-violet-300 font-semibold flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              New Revision
            </button>
          </div>
          <div className="space-y-2">
            {(selectedDrawing.revisions || []).map((rev) => (
              <div
                key={rev.id}
                className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-violet-300">
                    {rev.revision_number || "Rev A"}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {formatDate(rev.created_at || (rev as any).uploaded_at)}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  {rev.comments || (rev as any).notes || "Drafting verified"}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Drawer>
  );
}
