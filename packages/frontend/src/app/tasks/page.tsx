"use client";

import React, { useState } from "react";
import {
  CheckSquare,
  Play,
  Pause,
  CheckCircle,
  Clock,
  AlertTriangle,
  User,
  Filter,
} from "lucide-react";
import { StatusBadge, PriorityBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { MOCK_TASKS } from "@/lib/mockData";
import { Task, TaskStatus } from "@/types";

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>(MOCK_TASKS);
  const [activeTab, setActiveTab] = useState<"ALL" | "IN_PROGRESS" | "ON_HOLD" | "COMPLETED">("ALL");
  const [holdModalOpen, setHoldModalOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [holdReason, setHoldReason] = useState("");

  const handleStartTask = (id: string) => {
    setTasks(
      tasks.map((t) => (t.id === id ? { ...t, status: "IN_PROGRESS" } : t))
    );
  };

  const handleCompleteTask = (id: string) => {
    setTasks(
      tasks.map((t) => (t.id === id ? { ...t, status: "COMPLETED" } : t))
    );
  };

  const handleOpenHold = (id: string) => {
    setSelectedTaskId(id);
    setHoldModalOpen(true);
  };

  const handleConfirmHold = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTaskId) return;
    setTasks(
      tasks.map((t) =>
        t.id === selectedTaskId
          ? { ...t, status: "ON_HOLD", hold_reason: holdReason }
          : t
      )
    );
    setHoldModalOpen(false);
    setHoldReason("");
  };

  const handleResumeTask = (id: string) => {
    setTasks(
      tasks.map((t) =>
        t.id === id ? { ...t, status: "IN_PROGRESS", hold_reason: undefined } : t
      )
    );
  };

  const filteredTasks = tasks.filter((t) => {
    if (activeTab === "ALL") return true;
    return t.status === activeTab;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-100 flex items-center gap-2">
            <CheckSquare className="w-6 h-6 text-indigo-400" />
            Cross-Department Task Board
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Department SLA allowed days, real-time hold reason tracking, and automated workflow triggers.
          </p>
        </div>

        {/* Tab Filters */}
        <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
          {(["ALL", "IN_PROGRESS", "ON_HOLD", "COMPLETED"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === tab
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab.replace(/_/g, " ")}
            </button>
          ))}
        </div>
      </div>

      {/* Task Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTasks.map((t) => (
          <div
            key={t.id}
            className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between space-y-4 hover:border-slate-700 transition-all group"
          >
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <span className="font-mono text-xs font-bold text-indigo-400">
                  {t.sales_order_number}
                </span>
                <StatusBadge status={t.status} />
              </div>

              <div className="mt-3 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    {t.task_type} • {t.stage}
                  </span>
                  <PriorityBadge priority={t.priority} />
                </div>
                <h3 className="text-sm font-bold text-slate-100 group-hover:text-indigo-300 transition-colors">
                  {t.title}
                </h3>
              </div>

              {/* SLA Allowed Days */}
              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  SLA Allowed: {t.allowed_days} Days
                </span>
                <span className="flex items-center gap-1 text-slate-300 font-medium">
                  <User className="w-3.5 h-3.5 text-slate-500" />
                  {t.assigned_to_name}
                </span>
              </div>

              {/* Hold Reason Banner */}
              {t.status === "ON_HOLD" && t.hold_reason && (
                <div className="mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Task On Hold:
                  </div>
                  <p className="text-[11px] text-amber-400/90">{t.hold_reason}</p>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
              {t.status === "PENDING" && (
                <button
                  onClick={() => handleStartTask(t.id)}
                  className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" /> Start Task
                </button>
              )}

              {t.status === "IN_PROGRESS" && (
                <>
                  <button
                    onClick={() => handleOpenHold(t.id)}
                    className="flex-1 py-2 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/30 font-semibold text-xs transition-colors flex items-center justify-center gap-1"
                  >
                    <Pause className="w-3.5 h-3.5" /> Hold
                  </button>
                  <button
                    onClick={() => handleCompleteTask(t.id)}
                    className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1 shadow-md shadow-emerald-600/30"
                  >
                    <CheckCircle className="w-3.5 h-3.5" /> Complete
                  </button>
                </>
              )}

              {t.status === "ON_HOLD" && (
                <button
                  onClick={() => handleResumeTask(t.id)}
                  className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" /> Resume Task
                </button>
              )}

              {t.status === "COMPLETED" && (
                <div className="w-full py-2 text-center text-xs font-bold text-emerald-400 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                  ✓ Task Completed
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
        title="Place Department Task On Hold"
        description="All task holds are logged with user timestamps and reasons to maintain transparent SLA accountability."
      >
        <form onSubmit={handleConfirmHold} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Hold Reason & Obstacle
            </label>
            <textarea
              rows={3}
              required
              value={holdReason}
              onChange={(e) => setHoldReason(e.target.value)}
              placeholder="e.g. Awaiting client revised design approval."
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
              Confirm Task Hold
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
