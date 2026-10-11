"use client";

import React from "react";
import { ExternalLink, Download } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Drawing, DesignDocument } from "@/types";
import { downloadTechnicalDocument, openDocumentInNewTab } from "@/lib/designDocExport";
import { todayISTDateString } from "@/lib/utils";

function formatBytes(bytes?: number): string {
  if (!bytes) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

interface PreviewDocModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDocForPreview: DesignDocument | null;
  selectedDrawing: Drawing | null;
}

export function PreviewDocModal({
  isOpen,
  onClose,
  selectedDocForPreview,
  selectedDrawing,
}: PreviewDocModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="5xl"
      title={selectedDocForPreview?.file_name || "Technical Blueprint Preview"}
      description={`${selectedDocForPreview?.doc_type || "Drawing Asset"} • ${formatBytes(selectedDocForPreview?.file_size)} • ${selectedDocForPreview?.revision || "Rev A"}`}
    >
      <div className="space-y-4">
        {selectedDocForPreview?.file_url ? (
          <div className="w-full h-[620px] rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-2xl relative">
            <object
              data={selectedDocForPreview.file_url}
              type="application/pdf"
              className="w-full h-full"
            >
              <iframe
                src={`${selectedDocForPreview.file_url}#toolbar=1`}
                className="w-full h-full border-none"
                title={selectedDocForPreview.file_name}
              />
            </object>
          </div>
        ) : (
          <div className="relative rounded-2xl bg-[#09090b] border border-slate-800 overflow-hidden shadow-2xl">
            <div className="w-full h-[520px] overflow-auto flex items-center justify-center p-2 bg-[#09090b]">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 1200 800"
                className="w-full h-auto max-h-[500px] select-none rounded-lg"
                style={{ background: "#09090b", fontFamily: "monospace" }}
              >
                <defs>
                  <pattern id="cad_grid" width="20" height="20" patternUnits="userSpaceOnUse">
                    <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e1b4b" strokeWidth="0.8" opacity="0.5"/>
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="#09090b"/>
                <rect width="100%" height="100%" fill="url(#cad_grid)" />
                
                <rect x="20" y="20" width="1160" height="760" fill="none" stroke="#8b5cf6" strokeWidth="2"/>
                <rect x="25" y="25" width="1150" height="750" fill="none" stroke="#3b82f6" strokeWidth="0.8" opacity="0.6"/>

                <rect x="750" y="620" width="425" height="155" fill="#121215" stroke="#8b5cf6" strokeWidth="1.5"/>
                <line x1="750" y1="660" x2="1175" y2="660" stroke="#27272a" strokeWidth="1"/>
                <line x1="750" y1="710" x2="1175" y2="710" stroke="#27272a" strokeWidth="1"/>
                <line x1="950" y1="620" x2="950" y2="775" stroke="#27272a" strokeWidth="1"/>

                <text x="760" y="645" fill="#a1a1aa" fontSize="11" fontWeight="bold">FORGECRAFT ENGINEERING CAD VAULT</text>
                <text x="960" y="645" fill="#8b5cf6" fontSize="13" fontWeight="bold">{selectedDrawing?.drawing_number || "DWG-REF"}</text>

                <text x="760" y="680" fill="#71717a" fontSize="9">CLIENT / CUSTOMER:</text>
                <text x="760" y="698" fill="#f4f4f5" fontSize="11" fontWeight="bold">{selectedDrawing?.customer_name || "Apex Engineering Ltd"}</text>

                <text x="960" y="680" fill="#71717a" fontSize="9">REVISION / STATUS:</text>
                <text x="960" y="698" fill="#10b981" fontSize="12" fontWeight="bold">{selectedDocForPreview?.revision || selectedDrawing?.current_revision || "Rev A"} [CERTIFIED]</text>

                <text x="760" y="730" fill="#71717a" fontSize="9">DOCUMENT TITLE:</text>
                <text x="760" y="748" fill="#f4f4f5" fontSize="11" fontWeight="bold">{selectedDocForPreview?.file_name}</text>

                <text x="960" y="730" fill="#71717a" fontSize="9">ENGINEER / DATE:</text>
                <text x="960" y="748" fill="#fbbf24" fontSize="10">{selectedDrawing?.assigned_to || "Marcus Vance"} • {todayISTDateString()}</text>

                <g stroke="#38bdf8" strokeWidth="1.8" fill="none">
                  <rect x="120" y="220" width="460" height="200" rx="8" stroke="#38bdf8" strokeWidth="2"/>
                  <path d="M 120 220 C 60 220, 60 420, 120 420" stroke="#38bdf8" strokeWidth="2" fill="#0284c715"/>
                  <path d="M 580 220 C 640 220, 640 420, 580 420" stroke="#38bdf8" strokeWidth="2" fill="#0284c715"/>
                  <line x1="40" y1="320" x2="660" y2="320" stroke="#f43f5e" strokeDasharray="10,4,2,4" strokeWidth="1.2"/>
                  
                  <rect x="220" y="160" width="45" height="60" stroke="#a855f7" strokeWidth="1.5" fill="#581c8720"/>
                  <rect x="210" y="150" width="65" height="10" stroke="#a855f7" strokeWidth="1.5"/>
                  <text x="215" y="140" fill="#c084fc" fontSize="10" stroke="none">N1 (INLET Ø150)</text>

                  <rect x="420" y="160" width="45" height="60" stroke="#a855f7" strokeWidth="1.5" fill="#581c8720"/>
                  <rect x="410" y="150" width="65" height="10" stroke="#a855f7" strokeWidth="1.5"/>
                  <text x="415" y="140" fill="#c084fc" fontSize="10" stroke="none">N2 (OUTLET Ø150)</text>

                  <rect x="330" y="420" width="35" height="50" stroke="#a855f7" strokeWidth="1.5" fill="#581c8720"/>
                  <rect x="320" y="470" width="55" height="10" stroke="#a855f7" strokeWidth="1.5"/>
                  <text x="310" y="500" fill="#c084fc" fontSize="10" stroke="none">N3 (DRAIN Ø50)</text>
                </g>

                <g stroke="#fbbf24" strokeWidth="1" fill="#fbbf24">
                  <line x1="120" y1="560" x2="580" y2="560"/>
                  <polyline points="130,556 120,560 130,564"/>
                  <polyline points="570,556 580,560 570,564"/>
                  <text x="310" y="580" fill="#fbbf24" fontSize="12" fontWeight="bold" stroke="none">L = 4,200 mm (SHELL LENGTH)</text>
                </g>

                <g stroke="#38bdf8" strokeWidth="1.5" fill="none">
                  <circle cx="950" cy="320" r="130" stroke="#38bdf8" strokeWidth="2" fill="#0284c710"/>
                  <circle cx="950" cy="320" r="100" stroke="#8b5cf6" strokeWidth="1.2" strokeDasharray="6,3"/>
                  <line x1="820" y1="320" x2="1080" y2="320" stroke="#f43f5e" strokeDasharray="8,4,2,4" strokeWidth="1"/>
                  <line x1="950" y1="190" x2="950" y2="450" stroke="#f43f5e" strokeDasharray="8,4,2,4" strokeWidth="1"/>
                  <text x="890" y="475" fill="#a1a1aa" fontSize="11" stroke="none">SECTION A-A (CROSS PROFILE)</text>
                </g>

                <text x="50" y="60" fill="#a855f7" fontSize="13" fontWeight="bold">ENGINEERING SPECIFICATIONS & NOTES:</text>
                <text x="50" y="85" fill="#e4e4e7" fontSize="10">1. DESIGN CODE: ASME BOILER & PRESSURE VESSEL CODE SEC VIII DIV 1</text>
                <text x="50" y="105" fill="#e4e4e7" fontSize="10">2. MATERIAL OF CONSTRUCTION: SHELL - SA516 GR 70, TUBES - SA249 TP304L</text>
                <text x="50" y="125" fill="#e4e4e7" fontSize="10">3. DESIGN PRESSURE: 24.5 BAR(G) @ 250°C • RADIOGRAPHY: 100% RT</text>
              </svg>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
          <span className="text-[11px] text-slate-500 font-mono">
            Size: {formatBytes(selectedDocForPreview?.file_size)}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
            >
              Close Preview
            </button>
            <button
              type="button"
              onClick={() => openDocumentInNewTab(selectedDocForPreview, selectedDrawing)}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 border border-slate-700"
            >
              <ExternalLink className="w-3.5 h-3.5 text-blue-400" />
              <span>Open in New Tab</span>
            </button>
            <button
              type="button"
              onClick={() => downloadTechnicalDocument(selectedDocForPreview, selectedDrawing)}
              className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-violet-600/30"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download CAD / PDF</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
