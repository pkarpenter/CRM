"use client";

import React from "react";
import { UploadCloud } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { DesignDocType } from "@/types";

interface UploadDocModalProps {
  isOpen: boolean;
  onClose: () => void;
  docFormData: {
    doc_type: DesignDocType;
    file_name: string;
    file_url: string;
    file_size: number;
    revision: string;
    notes: string;
  };
  setDocFormData: React.Dispatch<React.SetStateAction<any>>;
  docCategories: { type: DesignDocType; label: string; icon: any; color: string }[];
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  handleFilePicked: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleDocUploadSubmit: (e: React.FormEvent) => void;
}

export function UploadDocModal({
  isOpen,
  onClose,
  docFormData,
  setDocFormData,
  docCategories,
  fileInputRef,
  handleFilePicked,
  handleDocUploadSubmit,
}: UploadDocModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Upload Design & Engineering Document"
      description="Select category and choose your technical CAD / PDF files."
    >
      <form onSubmit={handleDocUploadSubmit} className="space-y-4">
        <div>
          <label className="text-xs font-bold text-slate-300 block mb-2">
            Document Category *
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {docCategories.map((cat) => (
              <button
                key={cat.type}
                type="button"
                onClick={() => setDocFormData({ ...docFormData, doc_type: cat.type })}
                className={`px-3 py-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-all font-semibold text-xs ${
                  docFormData.doc_type === cat.type
                    ? "bg-violet-600/25 border-violet-500 text-white shadow-[0_0_12px_rgba(139,92,246,0.25)] ring-1 ring-violet-500/50"
                    : "bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-900 hover:text-white"
                }`}
              >
                <cat.icon className="w-4 h-4 text-violet-400 shrink-0" />
                <span className="truncate">{cat.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-300 block mb-1">
            Select File to Upload
          </label>
          <div
            onClick={() => fileInputRef.current?.click()}
            className="p-6 rounded-xl border-2 border-dashed border-slate-700 hover:border-violet-500 bg-slate-950/60 cursor-pointer text-center space-y-2 transition-all"
          >
            <UploadCloud className="w-8 h-8 mx-auto text-violet-400 animate-bounce" />
            <div>
              <span className="text-xs font-bold text-slate-200">
                {docFormData.file_name || "Click to browse or drag & drop CAD / PDF files"}
              </span>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Supported formats: DWG, DXF, STEP, PDF, DOCX, XLSX up to 50MB
              </p>
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFilePicked}
            className="hidden"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              File / Document Name *
            </label>
            <input
              type="text"
              required
              value={docFormData.file_name}
              onChange={(e) => setDocFormData({ ...docFormData, file_name: e.target.value })}
              placeholder="e.g. DWG_SO42_Fabrication_Layout.pdf"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Revision Tag
            </label>
            <input
              type="text"
              value={docFormData.revision}
              onChange={(e) => setDocFormData({ ...docFormData, revision: e.target.value })}
              placeholder="e.g. Rev A"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-violet-500"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-300 block mb-1">
            Engineering Notes / Comments
          </label>
          <textarea
            rows={2}
            value={docFormData.notes}
            onChange={(e) => setDocFormData({ ...docFormData, notes: e.target.value })}
            placeholder="e.g. Client verified nozzle schedule. Cleared for fabrication."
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
            Upload Document
          </button>
        </div>
      </form>
    </Modal>
  );
}
