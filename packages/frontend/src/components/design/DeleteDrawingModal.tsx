"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Drawing } from "@/types";

interface DeleteDrawingModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDrawing: Drawing | null;
  onConfirmDelete: () => void;
}

export function DeleteDrawingModal({
  isOpen,
  onClose,
  selectedDrawing,
  onConfirmDelete,
}: DeleteDrawingModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Delete Drawing Record"
      description="Are you sure you want to delete this engineering drawing? This action cannot be undone."
    >
      <div className="space-y-4">
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
          <div>
            <span className="font-bold block">Permanent Deletion Warning</span>
            Drawing #{selectedDrawing?.drawing_number} ({selectedDrawing?.title}) and all linked revisions & documents will be removed.
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirmDelete}
            className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-600/30 transition-all"
          >
            Confirm Delete
          </button>
        </div>
      </div>
    </Modal>
  );
}
