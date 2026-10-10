"use client";

import React from "react";
import Link from "next/link";
import {
  Building2,
  ArrowRight,
  ShieldCheck,
  Cpu,
  Layers,
  Boxes,
  Truck,
  ShoppingCart,
  Compass,
  Hammer,
  PackageCheck,
  Activity,
  Lock,
  Database,
  Sparkles,
  ChevronRight,
  KeyRound,
  FileCode2,
} from "lucide-react";
import { DEMO_PERSONAS } from "@/context/AuthContext";

export default function LandingPage() {
  const workflowSteps = [
    {
      num: "01",
      name: "Sales Intake",
      role: "Sales & Marketing",
      desc: "Commercial review, order validation, contracted delivery SLA logging.",
      icon: ShoppingCart,
      color: "from-zinc-800 to-zinc-900 text-zinc-300 border-zinc-700",
    },
    {
      num: "02",
      name: "CAD Design",
      role: "Design Engineering",
      desc: "2D/3D drawing drafting, revision approval cycles, specification lock.",
      icon: Compass,
      color: "from-zinc-800 to-zinc-900 text-emerald-400 border-emerald-500/30",
    },
    {
      num: "03",
      name: "BOM Estimation",
      role: "Estimation Dept",
      desc: "Multi-level Bill of Materials calculation and stock availability check.",
      icon: Layers,
      color: "from-zinc-800 to-zinc-900 text-amber-400 border-amber-500/30",
    },
    {
      num: "04",
      name: "Procurement",
      role: "Purchase Officer",
      desc: "Supplier quotations, automated PO generation, purchase requisitions.",
      icon: Truck,
      color: "from-zinc-800 to-zinc-900 text-zinc-300 border-zinc-700",
    },
    {
      num: "05",
      name: "Stores & FIFO",
      role: "Store Keeper",
      desc: "Inward MRN inspection, double-entry inventory ledger, material issue.",
      icon: Boxes,
      color: "from-zinc-800 to-zinc-900 text-zinc-300 border-zinc-700",
    },
    {
      num: "06",
      name: "Fabrication",
      role: "Shop Floor",
      desc: "Multi-stage routing jobs, CNC cutting, supervisor milestone logging.",
      icon: Hammer,
      color: "from-zinc-800 to-zinc-900 text-orange-400 border-orange-500/30",
    },
    {
      num: "07",
      name: "Quality Control",
      role: "QC Assurance",
      desc: "Multi-point inspection, tolerance verification, zero-defect sign-off.",
      icon: ShieldCheck,
      color: "from-zinc-800 to-zinc-900 text-rose-400 border-rose-500/30",
    },
    {
      num: "08",
      name: "Dispatch Gate",
      role: "Logistics",
      desc: "Consignment manifests, packing lists, delivery challans, outward scan.",
      icon: PackageCheck,
      color: "from-zinc-800 to-zinc-900 text-emerald-400 border-emerald-500/30",
    },
  ];

  const features = [
    {
      icon: Activity,
      title: "Executive Control Tower",
      desc: "Real-time surveillance radar tracking active factory pipeline value, queue bottlenecks, and departmental SLA milestones.",
      tag: "Surveillance",
      badgeColor: "bg-zinc-900 text-zinc-300 border-zinc-700",
    },
    {
      icon: ShoppingCart,
      title: "Commercial & Sales Orders",
      desc: "End-to-end customer order lifecycle with revision management, priority escalation, and automated CAD task dispatching.",
      tag: "Commercial",
      badgeColor: "bg-zinc-900 text-zinc-300 border-zinc-700",
    },
    {
      icon: Compass,
      title: "Design & CAD Engineering",
      desc: "Revision-controlled drawing repository with approval state machine, preventing unapproved specifications from reaching shopfloor.",
      tag: "Engineering",
      badgeColor: "bg-zinc-900 text-emerald-400 border-emerald-500/30",
    },
    {
      icon: Layers,
      title: "BOM & Material Estimation",
      desc: "Precise engineering bill of materials, yield loss calculation, automated shortage alerts, and direct store reservation.",
      tag: "Estimation",
      badgeColor: "bg-zinc-900 text-amber-400 border-amber-500/30",
    },
    {
      icon: Boxes,
      title: "Double-Entry Stock Ledger",
      desc: "Never lose raw material visibility. Mathematically verifiable transaction history with FIFO lot tracking and reorder thresholds.",
      tag: "Inventory",
      badgeColor: "bg-zinc-900 text-zinc-300 border-zinc-700",
    },
    {
      icon: Truck,
      title: "Procurement & Vendor POs",
      desc: "Supplier rate matrices, automated purchase order creation, goods receipt notes (MRN), and vendor performance scoring.",
      tag: "Supply Chain",
      badgeColor: "bg-zinc-900 text-zinc-300 border-zinc-700",
    },
    {
      icon: Hammer,
      title: "Shopfloor Manufacturing Jobs",
      desc: "Multi-stage routing cards with live tracking of machining, assembly, welding, and operator throughput rates.",
      tag: "Production",
      badgeColor: "bg-zinc-900 text-zinc-300 border-zinc-700",
    },
    {
      icon: ShieldCheck,
      title: "Quality Control & Assurance",
      desc: "In-process and final inspection checklists, defect logging with root-cause categorization, and rework authorizations.",
      tag: "Quality",
      badgeColor: "bg-zinc-900 text-rose-400 border-rose-500/30",
    },
    {
      icon: PackageCheck,
      title: "Packing & Dispatch Logistics",
      desc: "Barcode consignment generation, shipping documents, transporter assignment, and delivery proof archival.",
      tag: "Logistics",
      badgeColor: "bg-zinc-900 text-emerald-400 border-emerald-500/30",
    },
  ];

  return (
    <div className="min-h-screen bg-black text-zinc-100 selection:bg-zinc-800 relative overflow-x-hidden">
      {/* Background Subtle Monochromatic Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[550px] bg-gradient-to-b from-zinc-800/20 via-zinc-900/10 to-transparent rounded-full blur-[140px] pointer-events-none" />

      {/* ─── Top Navigation Bar ────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-black/85 border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-700 flex items-center justify-center shadow-lg group-hover:border-zinc-500 transition-all">
              <Building2 className="w-5 h-5 text-white stroke-[2.5]" />
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight text-white flex items-center gap-1">
                ForgeCraft<span className="text-zinc-400">CRM</span>
              </span>
              <span className="text-[10px] text-zinc-400 block -mt-1 font-mono">
                MES • Workflow Platform
              </span>
            </div>
          </Link>

          {/* Nav Links */}
          <nav className="hidden md:flex items-center gap-8 text-xs font-semibold text-zinc-300">
            <a href="#features" className="hover:text-white transition-colors">
              Modules & Features
            </a>
            <a href="#workflow" className="hover:text-white transition-colors">
              Manufacturing Lifecycle
            </a>
            <a href="#tech-stack" className="hover:text-white transition-colors">
              Architecture & DB
            </a>
            <a href="#roles" className="hover:text-white transition-colors">
              User Personas
            </a>
          </nav>

          {/* Actions: Always Require Login */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-emerald-400 text-[11px] font-semibold font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Supabase Live
            </div>

            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-100 hover:bg-white text-black font-extrabold text-xs transition-all shadow-md hover:scale-[1.02]"
            >
              <KeyRound className="w-3.5 h-3.5" />
              Sign In to Portal
            </Link>
          </div>
        </div>
      </header>

      {/* ─── Hero Section ─────────────────────────────────────────────── */}
      <section className="relative pt-16 pb-20 md:pt-24 md:pb-28 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
        {/* Status Pill */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300 text-xs font-semibold backdrop-blur-md animate-in fade-in slide-in-from-top-4 duration-500">
          <Sparkles className="w-3.5 h-3.5 text-zinc-400" />
          <span>Full-Stack Precision Manufacturing Execution & Workflow CRM</span>
        </div>

        {/* Headline */}
        <div className="max-w-4xl mx-auto space-y-4">
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.15]">
            From CAD Drawings to Dispatch —{" "}
            <span className="text-zinc-400 underline decoration-zinc-600 underline-offset-8">
              Zero Blind Spots
            </span>
          </h1>
          <p className="text-sm sm:text-base md:text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            Eliminate fabrication delays, material stock-outs, and inspection bottlenecks.
            A unified operations platform powered by Supabase PostgreSQL and Python FastAPI.
          </p>
        </div>

        {/* Hero CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
          <Link
            href="/login"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-zinc-100 hover:bg-white text-black font-extrabold text-sm transition-all shadow-xl hover:scale-[1.02]"
          >
            <KeyRound className="w-4 h-4 stroke-[2.5]" />
            Sign In to Control Tower
            <ArrowRight className="w-4 h-4" />
          </Link>

          <a
            href="#features"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-zinc-950 hover:bg-zinc-900 text-zinc-200 border border-zinc-800 font-semibold text-sm transition-colors"
          >
            <Layers className="w-4 h-4 text-zinc-400" />
            Explore Feature Modules
          </a>
        </div>

        {/* Demo Credentials Box */}
        <div className="max-w-md mx-auto p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-400 flex items-center justify-between gap-4 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <div className="text-left font-mono">
              <span className="text-zinc-200 font-semibold block text-[11px]">
                Pre-configured Super Admin
              </span>
              <span className="text-[10px] text-zinc-400">
                admin@crm.internal • Admin@123456
              </span>
            </div>
          </div>
          <Link
            href="/login"
            className="text-[11px] font-bold text-zinc-200 hover:text-white underline underline-offset-2 flex-shrink-0"
          >
            Go to Login →
          </Link>
        </div>

        {/* Highlights Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-10 border-t border-zinc-850 max-w-5xl mx-auto">
          <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 text-left">
            <span className="text-2xl font-black text-white">8 Stages</span>
            <p className="text-xs text-zinc-400 mt-0.5">End-to-End Workflow Pipeline</p>
          </div>
          <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 text-left">
            <span className="text-2xl font-black text-emerald-400">100%</span>
            <p className="text-xs text-zinc-400 mt-0.5">Immutable Double-Entry Ledger</p>
          </div>
          <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 text-left">
            <span className="text-2xl font-black text-zinc-300">Supabase</span>
            <p className="text-xs text-zinc-400 mt-0.5">Cloud PostgreSQL Integration</p>
          </div>
          <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 text-left">
            <span className="text-2xl font-black text-zinc-300">JWT Bearer</span>
            <p className="text-xs text-zinc-400 mt-0.5">Role-Based Granular Access</p>
          </div>
        </div>
      </section>

      {/* ─── Manufacturing Lifecycle Workflow Section ────────────────── */}
      <section id="workflow" className="py-20 border-t border-zinc-800 bg-zinc-950/60 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-3 max-w-3xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">
              Complete Traceability
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
              The 8-Stage Manufacturing Execution Journey
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400">
              Each order strictly advances through audited stages. Next-department tasks
              are spawned automatically with SLA day targets.
            </p>
          </div>

          {/* Steps Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {workflowSteps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="p-5 rounded-2xl bg-zinc-950 border border-zinc-850 hover:border-zinc-700 transition-all hover:-translate-y-1 group relative overflow-hidden"
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-black font-mono text-zinc-500 group-hover:text-white transition-colors">
                      {step.num}
                    </span>
                    <div
                      className={`w-9 h-9 rounded-xl bg-gradient-to-br ${step.color} border flex items-center justify-center`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <h3 className="text-sm font-bold text-white group-hover:text-zinc-200 transition-colors">
                    {step.name}
                  </h3>
                  <span className="text-[10px] font-semibold text-zinc-400 block mb-2">
                    {step.role}
                  </span>
                  <p className="text-xs text-zinc-400 leading-relaxed">{step.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── Features & Modules Grid ─────────────────────────────────── */}
      <section id="features" className="py-20 border-t border-zinc-800 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-3 max-w-3xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">
              Enterprise Suite
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
              Engineered for Modern Precision Factories
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400">
              Nine integrated modules covering commercial sales, CAD revisions, BOM estimation,
              double-entry inventory, and shopfloor routing.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="p-6 rounded-2xl bg-zinc-950 border border-zinc-850 hover:border-zinc-700 transition-all flex flex-col justify-between group"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${feat.badgeColor}`}
                      >
                        {feat.tag}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-white group-hover:text-zinc-200 transition-colors">
                      {feat.title}
                    </h3>
                    <p className="text-xs text-zinc-400 leading-relaxed">{feat.desc}</p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-zinc-850 flex items-center justify-between text-xs font-semibold text-zinc-300 group-hover:text-white">
                    <Link href="/login" className="flex items-center gap-1 hover:underline">
                      Sign in to Access <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── Tech Stack & Architecture ───────────────────────────────── */}
      <section
        id="tech-stack"
        className="py-20 border-t border-zinc-800 bg-zinc-950/70 relative"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-3 max-w-3xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              Modern Tech Infrastructure
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
              Built on High-Performance Industry Standards
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400">
              Zero compromises on database reliability, async concurrency, and security.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-zinc-900 border border-zinc-700 text-emerald-400 flex items-center justify-center">
                <Database className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-bold text-white">Supabase PostgreSQL</h4>
              <p className="text-xs text-zinc-400">
                Connected via AsyncPG pooler. Houses 48 normalized relational tables with
                strict foreign keys and constraints.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-200 flex items-center justify-center">
                <FileCode2 className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-bold text-white">FastAPI Python Backend</h4>
              <p className="text-xs text-zinc-400">
                Pydantic v2 schemas, SQLAlchemy 2.0 Asyncio engine, structlog JSON auditing,
                and automatic Swagger UI docs.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-200 flex items-center justify-center">
                <Cpu className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-bold text-white">Next.js 16 App Router</h4>
              <p className="text-xs text-zinc-400">
                React 19 Server & Client Components, AG-Grid data tables, and Pitch-Black
                monochrome design system.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-200 flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-bold text-white">Cryptographic JWT Auth</h4>
              <p className="text-xs text-zinc-400">
                HS256 signed access tokens with 30-min expiry, 7-day refresh tokens, and
                Axios interceptors for auto-bearer injection.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Role Personas Showcase ──────────────────────────────────── */}
      <section id="roles" className="py-20 border-t border-zinc-800 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-3 max-w-3xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">
              Role-Based Access
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
              Tailored for Every Department Specialist
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400">
              Each user persona sees filtered tasks, actions, and approvals according to
              their responsibilities.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {DEMO_PERSONAS.map((p) => (
              <div
                key={p.role}
                className="p-5 rounded-2xl bg-zinc-950 border border-zinc-850 hover:border-zinc-700 transition-all space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 font-bold text-xs flex items-center justify-center">
                      {p.user.first_name[0]}
                      {p.user.last_name[0]}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white">{p.label}</h4>
                      <span className="text-[10px] text-zinc-400 font-mono">
                        {p.email}
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-900 text-zinc-300 font-semibold border border-zinc-800">
                    {p.role}
                  </span>
                </div>
                <p className="text-xs text-zinc-400">{p.user.department_name}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Bottom CTA Banner ───────────────────────────────────────── */}
      <section className="py-20 border-t border-zinc-800 bg-zinc-950 relative">
        <div className="max-w-4xl mx-auto px-4 text-center space-y-6">
          <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-zinc-700 mx-auto flex items-center justify-center shadow-xl">
            <Building2 className="w-7 h-7 text-white stroke-[2.5]" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Take Command of Your Factory Operations
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-lg mx-auto">
            Login as Super Administrator to access the Executive Control Tower,
            dispatch orders, manage BOMs, and monitor real-time stock levels.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-zinc-100 hover:bg-white text-black font-extrabold text-sm transition-all shadow-xl hover:scale-[1.02]"
            >
              Sign In to Control Tower
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ─── Footer ─────────────────────────────────────────────────── */}
      <footer className="border-t border-zinc-800 py-8 bg-black text-zinc-500 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-zinc-300">ForgeCraft CRM</span>
            <span>•</span>
            <span>Enterprise Manufacturing Execution Platform</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/login" className="hover:text-zinc-300 transition-colors">
              Login Portal
            </Link>
            <a
              href="http://localhost:8000/docs"
              target="_blank"
              rel="noreferrer"
              className="hover:text-zinc-300 transition-colors"
            >
              API Swagger Docs
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
