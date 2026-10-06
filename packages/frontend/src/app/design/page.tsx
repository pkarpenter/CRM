"use client";

import React, { useState } from "react";
import {
  Compass,
  FileText,
  CheckCircle,
  XCircle,
  Plus,
  Upload,
  Eye,
  Clock,
  Layers,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { MOCK_DRAWINGS } from "@/lib/mockData";
import { Drawing, DrawingRevision } from "@/types";
import { useAuth } from "@/context/AuthContext";

export default function DesignPage() {
  const { user } = useAuth();
  const [drawings, setDrawings] = useState<Drawing[]>(MOCK_DRAWINGS);
  const [selectedDrawing, setSelectedDrawing] = useState<Drawing>(MOCK_DRAWINGS[0]);
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);
  const [reviewAction, setReviewAction] = useState<"APPROVED" | "REJECTED">("APPROVED");
  const [reviewComments, setReviewComments] = useState("");

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = drawings.map((d) => {
      if (d.id === selectedDrawing.id) {
        return {
          ...d,
          status: reviewAction,
          revisions: d.revisions.map((r, idx) =>
            idx === d.revisions.length - 1
              ? { ...r, status: reviewAction, comments: reviewComments }
              : r
          ),
        };
      }
      return d;
    });
    setDrawings(updated);
    setSelectedDrawing(updated.find((d) => d.id === selectedDrawing.id)!);
    setApprovalModalOpen(false);
    setReviewComments("");
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-100 flex items-center gap-2">
            <Compass className="w-6 h-6 text-violet-400" />
            Engineering CAD & Technical Drawings
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Manufacturing blueprints, multi-revision versioning, client approvals, and fabrication clearance.
          </p>
        </div>

        <button
          onClick={() => {
            const newRevNum = selectedDrawing.current_revision_number + 1;
            const newRev: DrawingRevision = {
              id: `rev-${Date.now()}`,
              drawing_id: selectedDrawing.id,
              revision_number: newRevNum,
              status: "SUBMITTED",
              comments: "New revision drafted with revised nozzle orientation",
              created_at: new Date().toISOString(),
            };
            const updated = drawings.map((d) =>
              d.id === selectedDrawing.id
                ? {
                    ...d,
                    current_revision_number: newRevNum,
                    status: "SUBMITTED" as any,
                    revisions: [...d.revisions, newRev],
                  }
                : d
            );
            setDrawings(updated);
            setSelectedDrawing(updated.find((d) => d.id === selectedDrawing.id)!);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-xs transition-colors shadow-lg shadow-violet-600/30"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          Create Revision (Rev {selectedDrawing.current_revision_number + 1})
        </button>
      </div>

      {/* Main Grid: Drawings List + Active Drawing Review Pane */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Drawings Selector */}
        <div className="lg:col-span-1 p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 pb-2 border-b border-slate-800">
            Drawing Blueprints
          </h3>
          <div className="space-y-2">
            {drawings.map((dwg) => (
              <div
                key={dwg.id}
                onClick={() => setSelectedDrawing(dwg)}
                className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                  selectedDrawing.id === dwg.id
                    ? "bg-violet-600/15 border-violet-500/40 shadow-[0_0_15px_rgba(139,92,246,0.15)]"
                    : "bg-slate-950/40 border-slate-800/80 hover:bg-slate-800/50"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-violet-400">
                    {dwg.drawing_number}
                  </span>
                  <StatusBadge status={dwg.status} />
                </div>
                <h4 className="text-xs font-semibold text-slate-200 mt-1">
                  {dwg.title}
                </h4>
                <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2 pt-2 border-t border-slate-800/50">
                  <span>Current: Rev {dwg.current_revision_number}</span>
                  <span>{dwg.revisions.length} total revisions</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Selected Drawing Detail & Revision Trail */}
        <div className="lg:col-span-2 space-y-6">
          {/* Blueprint Viewer Card */}
          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
              <div>
                <span className="font-mono text-xs text-violet-400 font-bold">
                  {selectedDrawing.drawing_number}
                </span>
                <h2 className="text-lg font-bold text-slate-100 mt-0.5">
                  {selectedDrawing.title}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={selectedDrawing.status} />
                <button
                  onClick={() => setApprovalModalOpen(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors"
                >
                  Review & Sign-off
                </button>
              </div>
            </div>

            {/* CAD Graphic Mockup */}
            <div className="h-64 rounded-xl bg-slate-950 border border-slate-800 relative flex items-center justify-center overflow-hidden group">
              <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] opacity-40"></div>
              <div className="z-10 text-center space-y-2">
                <Compass className="w-12 h-12 text-violet-400/80 mx-auto animate-pulse" />
                <p className="text-xs font-mono text-slate-400">
                  CAD Model: {selectedDrawing.drawing_number}.STEP
                </p>
                <span className="inline-block px-2.5 py-1 rounded bg-slate-900/90 border border-slate-700 text-[10px] text-slate-300">
                  Rev {selectedDrawing.current_revision_number} • Scale 1:20 • ASME Compliant
                </span>
              </div>
            </div>

            {/* Revision Trail */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Revision Change Ledger
              </h3>
              <div className="space-y-2">
                {selectedDrawing.revisions.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800 flex items-start justify-between gap-4 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-200">
                          Revision #{rev.revision_number}
                        </span>
                        <StatusBadge status={rev.status} />
                      </div>
                      <p className="text-slate-400">{rev.comments || "No comments logged"}</p>
                    </div>
                    <span className="text-[11px] text-slate-500 whitespace-nowrap">
                      {new Date(rev.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sign-off Review Modal */}
      <Modal
        isOpen={approvalModalOpen}
        onClose={() => setApprovalModalOpen(false)}
        title={`Drawing Sign-Off: Rev ${selectedDrawing.current_revision_number}`}
        description="Approving this drawing enables the BOM to be locked and pushes tasks to Stores & Planning."
      >
        <form onSubmit={handleReview} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setReviewAction("APPROVED")}
              className={`p-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition-all ${
                reviewAction === "APPROVED"
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.2)]"
                  : "bg-slate-950 border-slate-800 text-slate-400"
              }`}
            >
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              Approve for Fabrication
            </button>
            <button
              type="button"
              onClick={() => setReviewAction("REJECTED")}
              className={`p-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition-all ${
                reviewAction === "REJECTED"
                  ? "bg-rose-500/20 text-rose-300 border-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.2)]"
                  : "bg-slate-950 border-slate-800 text-slate-400"
              }`}
            >
              <XCircle className="w-4 h-4 text-rose-400" />
              Reject & Request Changes
            </button>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Engineering Review Comments
            </label>
            <textarea
              rows={3}
              required
              value={reviewComments}
              onChange={(e) => setReviewComments(e.target.value)}
              placeholder="e.g. Dimensions verified against customer data sheet. Cleared."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setApprovalModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-lg shadow-indigo-600/30"
            >
              Submit Review Decision
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
