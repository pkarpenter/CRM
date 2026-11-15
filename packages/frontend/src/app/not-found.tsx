"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { LayoutDashboard, LogIn, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center p-6 bg-black text-zinc-100 relative overflow-hidden">
      {/* Background radial gradient glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-emerald-500/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="w-full max-w-md bg-zinc-950/80 border border-zinc-800 backdrop-blur-xl rounded-2xl shadow-2xl p-8 relative z-10 text-center space-y-6">
        {/* Brand */}
        <div className="flex flex-col items-center gap-2">
          <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-zinc-700/80 flex items-center justify-center shadow-lg p-2">
            <Image
              src="/logo.png"
              alt="ForgeCraft CRM"
              width={32}
              height={32}
              className="object-contain rounded-md"
            />
          </div>
          <span className="text-xs uppercase tracking-widest text-zinc-400 font-bold">
            ForgeCraft<span className="text-zinc-200">CRM</span>
          </span>
        </div>

        {/* 404 Badge & Notice */}
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-xs font-mono text-zinc-300">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            HTTP 404 • Resource Not Found
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white">
            Page Not Found
          </h1>
          <p className="text-xs text-zinc-400 max-w-sm mx-auto leading-relaxed">
            The page or route you navigated to does not exist or may have been moved.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 flex flex-col gap-2.5">
          <Link
            href="/dashboard"
            className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-zinc-200 text-black font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md"
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Go to Control Tower Dashboard</span>
          </Link>
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/login"
              className="w-full py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <LogIn className="w-3.5 h-3.5 text-zinc-400" />
              <span>Login Portal</span>
            </Link>
            <button
              onClick={() => window.history.back()}
              className="w-full py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-zinc-400" />
              <span>Go Back</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
