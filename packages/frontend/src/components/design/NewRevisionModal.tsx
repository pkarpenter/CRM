"use client";

import React from "react";
import { Modal } from "@/components/ui/Modal";
import { Drawing } from "@/types";

interface NewRevisionModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDrawing: Drawing | null;
  revFormData: {
    revision_number: string;
    notes: string;
    file_name: string;
  };
  setRevFormData: React.Dispatch<React.SetStateAction<any>>;
  handleCreateRevisionSubmit: (e: React.FormEvent) => void;
}

export function NewRevisionModal({
  isOpen,
  onClose,
  selectedDrawing,
  revFormData,
  setRevFormData,
  handleCreateRevisionSubmit,
}: NewRevisionModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Create New Revision for ${selectedDrawing?.drawing_number}`}
      description="Increments the revision letter/number and preserves historical revisions in the change ledger."
    >
      <form onSubmit={handleCreateRevisionSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              New Revision Number *
            </label>
            <input
              type="text"
              required
              value={revFormData.revision_number}
              onChange={(e) => setRevFormData({ ...revFormData, revision_number: e.target.value })}
              placeholder="e.g. Rev B"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Blueprint / CAD File Name
            </label>
            <input
              type="text"
              value={revFormData.file_name}
              onChange={(e) => setRevFormData({ ...revFormData, file_name: e.target.value })}
              placeholder="e.g. DWG_SO42_RevB_Draft.pdf"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-300 block mb-1">
            Revision Reason / Change Summary *
          </label>
          <textarea
            rows={3}
            required
            value={revFormData.notes}
            onChange={(e) => setRevFormData({ ...revFormData, notes: e.target.value })}
            placeholder="e.g. Revised nozzle orientation by 45 degrees as per client markup on 08/10/2026."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
          />
        </div>

        <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs shadow-lg shadow-violet-600/30"
          >
            Commit New Revision
          </button>
        </div>
      </form>
    </Modal>
  );
}
