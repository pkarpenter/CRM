"use client";

import React from "react";
import { User, Calendar, CheckCircle2, XCircle } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Drawing } from "@/types";
import { formatDateTime } from "@/lib/utils";

interface DrawingApprovalModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDrawing: Drawing | null;
  user: any;
  reviewAction: "APPROVED" | "REVISION_REQUIRED";
  setReviewAction: (action: "APPROVED" | "REVISION_REQUIRED") => void;
  approvalDateTime: string;
  setApprovalDateTime: (dt: string) => void;
  reviewComments: string;
  setReviewComments: (c: string) => void;
  approvalError: string | null;
  setApprovalError: (err: string | null) => void;
  isApproving: boolean;
  handleReview: (e: React.FormEvent) => void;
}

export function DrawingApprovalModal({
  isOpen,
  onClose,
  selectedDrawing,
  user,
  reviewAction,
  setReviewAction,
  approvalDateTime,
  setApprovalDateTime,
  reviewComments,
  setReviewComments,
  approvalError,
  setApprovalError,
  isApproving,
  handleReview,
}: DrawingApprovalModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Engineering Review & Sign-Off: ${selectedDrawing?.drawing_number} (${selectedDrawing?.current_revision})`}
      description="Approving clears the drawing for BOM locking, procurement allocation, and shopfloor fabrication."
    >
      <form onSubmit={handleReview} className="space-y-4">
        {/* Reviewer & Timestamp info banner */}
        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
          <div>
            <span className="text-slate-500 block text-[10px] uppercase font-bold">Reviewing Official</span>
            <span className="font-semibold text-slate-200 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-violet-400" />
              {user?.full_name || "Alexander Wright (Executive Admin)"}
            </span>
          </div>
          <div className="text-right">
            <span className="text-slate-500 block text-[10px] uppercase font-bold">Decision Timestamp</span>
            <span className="font-mono text-slate-300 text-[11px]">
              {formatDateTime(new Date().toISOString())}
            </span>
          </div>
        </div>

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
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            Approve for Fabrication
          </button>
          <button
            type="button"
            onClick={() => setReviewAction("REVISION_REQUIRED")}
            className={`p-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition-all ${
              reviewAction === "REVISION_REQUIRED"
                ? "bg-rose-500/20 text-rose-300 border-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.2)]"
                : "bg-slate-950 border-slate-800 text-slate-400"
            }`}
          >
            <XCircle className="w-4 h-4 text-rose-400" />
            Revision Required / Reject
          </button>
        </div>

        {/* Decision Date & Time Picker */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-violet-400" />
              {reviewAction === "APPROVED" ? "Approval Date & Time *" : "Rejection Date & Time *"}
            </label>
            <span className="text-[10px] text-slate-500 font-normal">Defaults to current date & time</span>
          </div>
          <input
            type="datetime-local"
            required
            value={approvalDateTime}
            onChange={(e) => setApprovalDateTime(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-violet-500"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-slate-300">
              {reviewAction === "APPROVED"
                ? "Reason for Approval / Sign-Off Remarks *"
                : "Reason for Rejection / Changes Required *"}
            </label>
            <span className="text-[10px] text-amber-400 font-medium">Logged in Audit History</span>
          </div>
          <textarea
            rows={3}
            required
            value={reviewComments}
            onChange={(e) => setReviewComments(e.target.value)}
            placeholder={
              reviewAction === "APPROVED"
                ? "e.g. Dimensions and nozzle orientations verified against client data sheet. Cleared for fabrication."
                : "e.g. Nozzle N2 orientation overlaps with lifting trunnion. Revise drawing by 45 degrees."
            }
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-violet-500"
          />
        </div>

        {approvalError && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium">
            {approvalError}
          </div>
        )}

        <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              setApprovalError(null);
            }}
            className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isApproving}
            className={`px-5 py-2 rounded-xl font-bold text-xs shadow-lg disabled:opacity-50 disabled:cursor-not-allowed ${
              reviewAction === "APPROVED"
                ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30"
                : "bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/30"
            }`}
          >
            {isApproving
              ? "Approving…"
              : reviewAction === "APPROVED"
                ? "Approve & Sign-Off"
                : "Reject & Require Revision"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
