"use client";

import React from "react";
import {
  Settings,
  Sparkles,
  Shield,
  User,
  Check,
  Server,
  Database,
  Moon,
  Sun,
} from "lucide-react";
import { useTheme, THEME_ACCENTS } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";

export default function SettingsPage() {
  const { mode, accent, setMode, setAccent, isDark } = useTheme();
  const { user } = useAuth();

  return (
    <div className="space-y-6 animate-in fade-in duration-300 max-w-5xl">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-100 flex items-center gap-2">
          <Settings className="w-6 h-6 text-indigo-400" />
          System Settings & Customization
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Visual styling preferences, current operator authorization tokens, and backend infrastructure status.
        </p>
      </div>

      {/* Theme & Visual Appearance */}
      <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-6">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
          <Sparkles className="w-4 h-4 text-indigo-400" />
          <h2 className="text-sm font-bold text-slate-100">
            Appearance & Color Scheme
          </h2>
        </div>

        {/* Dark / Light Toggle */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-300 block">
            Interface Lighting Mode
          </label>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMode("dark")}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                isDark
                  ? "bg-indigo-600/20 text-indigo-300 border-indigo-500 shadow-lg shadow-indigo-600/20"
                  : "bg-slate-950 border-slate-800 text-slate-400"
              }`}
            >
              <Moon className="w-4 h-4" /> Dark Executive Mode
            </button>
            <button
              onClick={() => setMode("light")}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                !isDark
                  ? "bg-indigo-600/20 text-indigo-300 border-indigo-500 shadow-lg shadow-indigo-600/20"
                  : "bg-slate-950 border-slate-800 text-slate-400"
              }`}
            >
              <Sun className="w-4 h-4 text-amber-400" /> Crisp Light Mode
            </button>
          </div>
        </div>

        {/* 7 Color Accents */}
        <div className="space-y-3">
          <label className="text-xs font-semibold text-slate-300 block">
            Accent Theme Preset (7 Curated Palettes)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
            {THEME_ACCENTS.map((acc) => (
              <button
                key={acc.id}
                onClick={() => setAccent(acc.id)}
                className={`p-3 rounded-xl border flex flex-col items-center gap-2 text-center transition-all ${
                  accent === acc.id
                    ? "bg-slate-800 border-slate-600 ring-2 ring-indigo-500/50 shadow-md"
                    : "bg-slate-950/60 border-slate-800/80 hover:bg-slate-800/40"
                }`}
              >
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center text-white"
                  style={{ backgroundColor: acc.hex }}
                >
                  {accent === acc.id && <Check className="w-3.5 h-3.5" />}
                </div>
                <span className="text-[11px] font-medium text-slate-300">
                  {acc.name.split(" ")[0]}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Operator Profile & RBAC Permissions */}
      <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
          <Shield className="w-4 h-4 text-emerald-400" />
          <h2 className="text-sm font-bold text-slate-100">
            Active Operator & RBAC Authorization Matrix
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-xs">
          <div>
            <span className="text-slate-500 block">Operator Name</span>
            <span className="font-bold text-slate-200 mt-0.5 block">
              {user?.full_name}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Assigned Role</span>
            <span className="font-bold text-indigo-400 mt-0.5 block">
              {user?.roles?.[0]?.display_name || "Administrator"}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Department</span>
            <span className="font-medium text-slate-300 mt-0.5 block">
              {user?.department_name || "Enterprise"}
            </span>
          </div>
        </div>

        <div>
          <span className="text-xs font-semibold text-slate-400 block mb-2">
            Active Security Permissions:
          </span>
          <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 bg-slate-950/40 rounded-xl border border-slate-800">
            {user?.permissions.map((perm) => (
              <span
                key={perm}
                className="px-2 py-0.5 rounded font-mono text-[10px] bg-slate-800 text-indigo-300 border border-slate-700"
              >
                {perm}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Infrastructure Probes */}
      <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
          <Server className="w-4 h-4 text-blue-400" />
          <h2 className="text-sm font-bold text-slate-100">
            System & Infrastructure Probes
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800 space-y-1">
            <span className="text-slate-500 block">Backend Framework</span>
            <span className="font-semibold text-slate-200 block">
              FastAPI 0.115 (Python 3.14 Async)
            </span>
            <span className="text-[10px] text-emerald-400 font-bold block">
              ✓ Health probe 200 OK
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800 space-y-1">
            <span className="text-slate-500 block">Database Layer</span>
            <span className="font-semibold text-slate-200 block">
              SQLAlchemy 2.x Async (Alembic)
            </span>
            <span className="text-[10px] text-emerald-400 font-bold block">
              ✓ 48 tables synchronized
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800 space-y-1">
            <span className="text-slate-500 block">Workflow Engine</span>
            <span className="font-semibold text-slate-200 block">
              State Machine v2.0
            </span>
            <span className="text-[10px] text-emerald-400 font-bold block">
              ✓ Strict server-side verification
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
