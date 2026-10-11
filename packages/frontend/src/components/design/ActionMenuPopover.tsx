"use client";

import React from "react";
import {
  Eye,
  Calendar,
  Edit3,
  UploadCloud,
  History,
  Send,
  RefreshCw,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import { Drawing } from "@/types";

interface ActionMenuPopoverProps {
  actionMenu: { drawing: Drawing; x: number; y: number } | null;
  onClose: () => void;
  onViewDetails: (drawing: Drawing) => void;
  onUpdateDates: (drawing: Drawing) => void;
  onEdit: (drawing: Drawing) => void;
  onUploadDoc: (drawing: Drawing) => void;
  onViewLogs: (drawing: Drawing) => void;
  onSubmitForApproval: (drawing: Drawing) => void;
  onCreateNewRevision: (drawing: Drawing) => void;
  onReviewSignOff: (drawing: Drawing) => void;
  onDelete: (drawing: Drawing) => void;
}

export function ActionMenuPopover({
  actionMenu,
  onClose,
  onViewDetails,
  onUpdateDates,
  onEdit,
  onUploadDoc,
  onViewLogs,
  onSubmitForApproval,
  onCreateNewRevision,
  onReviewSignOff,
  onDelete,
}: ActionMenuPopoverProps) {
  if (!actionMenu) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-transparent"
        onClick={onClose}
      />
      <div
        style={{
          position: "fixed",
          top: Math.min(actionMenu.y + 4, typeof window !== "undefined" ? window.innerHeight - 340 : 300),
          left: Math.max(16, actionMenu.x - 220),
          zIndex: 50,
        }}
        className="w-56 rounded-2xl bg-zinc-950/95 backdrop-blur-xl border border-zinc-800 shadow-[0_10px_40px_rgba(0,0,0,0.8)] p-1.5 text-xs text-zinc-200 animate-in fade-in zoom-in-95 duration-150 space-y-0.5"
      >
        <div className="px-3 py-2 border-b border-zinc-800/80 mb-1">
          <p className="font-mono font-bold text-violet-400 truncate text-[11px]">
            {actionMenu.drawing.drawing_number}
          </p>
          <p className="text-[10px] text-zinc-400 truncate">
            {actionMenu.drawing.title}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            onViewDetails(actionMenu.drawing);
            onClose();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-violet-950/40 hover:text-violet-200 transition-colors text-left"
        >
          <Eye className="w-4 h-4 text-violet-400" />
          <span>View Details</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onUpdateDates(actionMenu.drawing);
            onClose();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-amber-950/40 hover:text-amber-200 transition-colors text-left"
        >
          <Calendar className="w-4 h-4 text-amber-400" />
          <span>Update Dates & Schedule</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onEdit(actionMenu.drawing);
            onClose();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-zinc-800 hover:text-zinc-100 transition-colors text-left"
        >
          <Edit3 className="w-4 h-4 text-sky-400" />
          <span>Edit Drawing Details</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onUploadDoc(actionMenu.drawing);
            onClose();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-emerald-950/40 hover:text-emerald-200 transition-colors text-left"
        >
          <UploadCloud className="w-4 h-4 text-emerald-400" />
          <span>Upload Document</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onViewLogs(actionMenu.drawing);
            onClose();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-blue-950/40 hover:text-blue-200 transition-colors text-left"
        >
          <History className="w-4 h-4 text-blue-400" />
          <span>Audit & Change Logs</span>
        </button>

        {(actionMenu.drawing.status === "Pending" || actionMenu.drawing.status === "Under Preparation") && (
          <button
            type="button"
            onClick={() => {
              onSubmitForApproval(actionMenu.drawing);
              onClose();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-amber-950/40 hover:text-amber-200 transition-colors text-left font-medium"
          >
            <Send className="w-4 h-4 text-amber-400" />
            <span>Submit for Approval</span>
          </button>
        )}

        {actionMenu.drawing.status === "Revision Required" && (
          <button
            type="button"
            onClick={() => {
              onCreateNewRevision(actionMenu.drawing);
              onClose();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-rose-950/40 hover:text-rose-200 transition-colors text-left font-medium text-rose-300"
          >
            <RefreshCw className="w-4 h-4 text-rose-400" />
            <span>Create New Revision</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            onReviewSignOff(actionMenu.drawing);
            onClose();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-emerald-950/40 hover:text-emerald-200 transition-colors text-left"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Review / Sign-Off</span>
        </button>

        <div className="pt-1 mt-1 border-t border-zinc-800/80">
          <button
            type="button"
            onClick={() => {
              onDelete(actionMenu.drawing);
              onClose();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-rose-950/50 text-rose-400 hover:text-rose-300 transition-colors text-left"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete Record</span>
          </button>
        </div>
      </div>
    </>
  );
}
