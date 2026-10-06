"use client";

import React, { useState } from "react";
import {
  Hammer,
  Play,
  Pause,
  CheckCircle,
  Clock,
  Layers,
  AlertTriangle,
  Plus,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";

interface JobCard {
  id: string;
  jobNumber: string;
  salesOrderNumber: string;
  customerName: string;
  equipment: string;
  currentStage: "CUTTING" | "MACHINING" | "WELDING" | "ASSEMBLY" | "TESTING";
  status: "PLANNED" | "IN_PROGRESS" | "ON_HOLD" | "COMPLETED";
  completedQty: number;
  targetQty: number;
  holdReason?: string;
}

export default function ProductionPage() {
  const [jobs, setJobs] = useState<JobCard[]>([
    {
      id: "job-01",
      jobNumber: "JOB-2026-0042",
      salesOrderNumber: "SO-2026-0042",
      customerName: "Apex Engineering Ltd",
      equipment: "Dual Pressure Vessel 5000L Shell",
      currentStage: "WELDING",
      status: "IN_PROGRESS",
      completedQty: 1,
      targetQty: 2,
    },
    {
      id: "job-02",
      jobNumber: "JOB-2026-0043",
      salesOrderNumber: "SO-2026-0043",
      customerName: "Bharat PetroChem Systems",
      equipment: "SS304 Seamless Tube Bundle",
      currentStage: "MACHINING",
      status: "ON_HOLD",
      completedQty: 0,
      targetQty: 1,
      holdReason: "Awaiting replacement cutting tool insert CNMG 120408",
    },
    {
      id: "job-03",
      jobNumber: "JOB-2026-0044",
      salesOrderNumber: "SO-2026-0044",
      customerName: "Quantum Dynamics Solutions",
      equipment: "Titanium Flange Hydro-formed Ring",
      currentStage: "CUTTING",
      status: "PLANNED",
      completedQty: 0,
      targetQty: 12,
    },
  ]);

  const [holdModalOpen, setHoldModalOpen] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [holdReasonInput, setHoldReasonInput] = useState("");

  const handleStart = (id: string) => {
    setJobs(
      jobs.map((j) => (j.id === id ? { ...j, status: "IN_PROGRESS" } : j))
    );
  };

  const handleOpenHold = (id: string) => {
    setSelectedJobId(id);
    setHoldModalOpen(true);
  };

  const handleConfirmHold = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJobId) return;
    setJobs(
      jobs.map((j) =>
        j.id === selectedJobId
          ? { ...j, status: "ON_HOLD", holdReason: holdReasonInput }
          : j
      )
    );
    setHoldModalOpen(false);
    setHoldReasonInput("");
  };

  const handleResume = (id: string) => {
    setJobs(
      jobs.map((j) =>
        j.id === id ? { ...j, status: "IN_PROGRESS", holdReason: undefined } : j
      )
    );
  };

  const handleCompleteStage = (id: string) => {
    const stages: JobCard["currentStage"][] = [
      "CUTTING",
      "MACHINING",
      "WELDING",
      "ASSEMBLY",
      "TESTING",
    ];
    setJobs(
      jobs.map((j) => {
        if (j.id === id) {
          const nextIdx = stages.indexOf(j.currentStage) + 1;
          if (nextIdx < stages.length) {
            return { ...j, currentStage: stages[nextIdx] };
          } else {
            return { ...j, status: "COMPLETED", completedQty: j.targetQty };
          }
        }
        return j;
      })
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-100 flex items-center gap-2">
            <Hammer className="w-6 h-6 text-emerald-400" />
            Shopfloor Production & Job Cards
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Manufacturing stages: Cutting, CNC Machining, Welding & NDT, Assembly, and Hydrostatic Testing.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300">
            Active Jobs: {jobs.filter((j) => j.status === "IN_PROGRESS").length}
          </span>
        </div>
      </div>

      {/* Job Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {jobs.map((job) => (
          <div
            key={job.id}
            className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between space-y-4 hover:border-slate-700 transition-all group"
          >
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <span className="font-mono text-xs font-bold text-emerald-400">
                  {job.jobNumber}
                </span>
                <StatusBadge status={job.status} />
              </div>

              <div className="mt-3 space-y-1">
                <span className="font-mono text-[11px] text-indigo-400 block font-semibold">
                  {job.salesOrderNumber}
                </span>
                <h3 className="text-sm font-bold text-slate-100 group-hover:text-emerald-300 transition-colors">
                  {job.equipment}
                </h3>
                <p className="text-xs text-slate-400">{job.customerName}</p>
              </div>

              {/* Manufacturing Stages Visual */}
              <div className="mt-4 pt-4 border-t border-slate-800/80 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Active Operation:</span>
                  <span className="font-bold text-amber-400 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                    {job.currentStage}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Completed Qty:</span>
                  <span className="font-bold text-slate-200">
                    {job.completedQty} / {job.targetQty} Units
                  </span>
                </div>
              </div>

              {/* Hold Reason Banner */}
              {job.status === "ON_HOLD" && job.holdReason && (
                <div className="mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Stage On Hold:
                  </div>
                  <p className="text-[11px] text-amber-400/90">{job.holdReason}</p>
                </div>
              )}
            </div>

            {/* Action Bar */}
            <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-2">
              {job.status === "PLANNED" && (
                <button
                  onClick={() => handleStart(job.id)}
                  className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/30"
                >
                  <Play className="w-3.5 h-3.5" /> Start Job
                </button>
              )}

              {job.status === "IN_PROGRESS" && (
                <>
                  <button
                    onClick={() => handleOpenHold(job.id)}
                    className="flex-1 py-2 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/30 font-semibold text-xs transition-colors flex items-center justify-center gap-1"
                  >
                    <Pause className="w-3.5 h-3.5" /> Put On Hold
                  </button>
                  <button
                    onClick={() => handleCompleteStage(job.id)}
                    className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1 shadow-md shadow-emerald-600/30"
                  >
                    <CheckCircle className="w-3.5 h-3.5" /> Next Stage
                  </button>
                </>
              )}

              {job.status === "ON_HOLD" && (
                <button
                  onClick={() => handleResume(job.id)}
                  className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/30"
                >
                  <Play className="w-3.5 h-3.5" /> Resume Operation
                </button>
              )}

              {job.status === "COMPLETED" && (
                <div className="w-full py-2 text-center text-xs font-bold text-emerald-400 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                  ✓ Fabrication Completed
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Hold Reason Modal */}
      <Modal
        isOpen={holdModalOpen}
        onClose={() => setHoldModalOpen(false)}
        title="Place Production Job On Hold"
        description="Reason and timestamp will be logged to the shopfloor audit trail and alert the supervisor."
      >
        <form onSubmit={handleConfirmHold} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Hold Reason & Root Cause
            </label>
            <textarea
              rows={3}
              required
              value={holdReasonInput}
              onChange={(e) => setHoldReasonInput(e.target.value)}
              placeholder="e.g. CNC spindle vibration detected; pending maintenance inspection."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setHoldModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs shadow-lg shadow-amber-600/30"
            >
              Confirm Hold
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
