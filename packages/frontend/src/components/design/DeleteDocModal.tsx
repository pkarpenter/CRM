"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Drawing, DesignDocument } from "@/types";

interface DeleteDocModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDrawing: Drawing | null;
  docToDelete: DesignDocument | null;
  onConfirmDeleteDoc: () => void;
}

export function DeleteDocModal({
  isOpen,
  onClose,
  selectedDrawing,
  docToDelete,
  onConfirmDeleteDoc,
}: DeleteDocModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Remove Document from Vault"
      description="Are you sure you want to delete this technical drawing asset from the engineering vault?"
    >
      <div className="space-y-4">
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
          <div>
            <span className="font-bold block text-slate-100">
              {docToDelete?.file_name}
            </span>
            <span className="text-[11px] text-slate-400">
              Category: <strong className="text-violet-300">{docToDelete?.doc_type}</strong> • Revision: <strong className="text-emerald-300">{docToDelete?.revision || "Rev A"}</strong>
            </span>
            <p className="mt-1 text-[11px] text-rose-300/80">
              This document will be permanently removed from Drawing #{selectedDrawing?.drawing_number}.
            </p>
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
            onClick={onConfirmDeleteDoc}
            className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-600/30 transition-all"
          >
            Confirm Remove Document
          </button>
        </div>
      </div>
    </Modal>
  );
}
