"use client";

import React, { useState, useMemo, useEffect, Suspense, useRef } from "react";
import { createPortal } from "react-dom";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Hammer,
  Play,
  Pause,
  CheckCircle,
  Clock,
  Layers,
  AlertTriangle,
  Plus,
  CalendarRange,
  Calendar,
  Building2,
  User,
  ShieldCheck,
  CheckCircle2,
  FileText,
  Boxes,
  ArrowRight,
  Search,
  Filter,
  Lock,
  Edit3,
  Send,
  History,
  X,
  ExternalLink,
  ChevronRight,
  Info,
  BadgeAlert,
  Flame,
  MoreVertical,
  LayoutGrid,
  Table as TableIcon,
} from "lucide-react";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Drawer } from "@/components/ui/Drawer";
import { StatCard } from "@/components/ui/StatCard";
import { formatDate, formatDateTime } from "@/lib/utils";

// -------------------------------------------------------------
// Interfaces & Types
// -------------------------------------------------------------

export interface AuditEntry {
  timestamp: string;
  user: string;
  action: string;
  details: string;
}

export interface GateCheckStatus {
  drawings_approved: boolean;
  drawing_number: string;
  drawing_approval_date: string;
  bom_released: boolean;
  bom_number: string;
  bom_items_count: number;
  material_available: boolean;
  material_shortage_qty: number;
}

export interface ProductionPlanItem {
  id: string;
  sales_order_id: string;
  sales_order_number: string;
  customer_name: string;
  product_description: string;
  quantity: number;
  unit: string;
  original_delivery_date: string; // Permanent - NEVER overwritten
  revised_delivery_date?: string | null;
  planned_start_date?: string | null;
  planned_end_date?: string | null;
  actual_start_date?: string | null;
  actual_end_date?: string | null;
  department: string;
  in_charge: string;
  priority: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  current_status:
    | "READY_FOR_PLANNING"
    | "SCHEDULED"
    | "RELEASED_TO_PRODUCTION"
    | "IN_PROGRESS"
    | "COMPLETED";
  gate_check: GateCheckStatus;
  remarks?: string;
  revision_audit_logs: AuditEntry[];
}

export interface JobCard {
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
  department?: string;
}

// -------------------------------------------------------------
// Initial Data (Realistic Mock Data adhering to System Rules)
// -------------------------------------------------------------

const INITIAL_PLANS: ProductionPlanItem[] = [
  {
    id: "plan-01",
    sales_order_id: "a88b499d-4d3c-43ed-bf55-ddec5d827c0f",
    sales_order_number: "SO-2026-0042",
    customer_name: "Reliance Petrochem Ltd",
    product_description: "General Arrangement — 5000L Pressure Vessel (SA516 Gr 70)",
    quantity: 2,
    unit: "NOS",
    original_delivery_date: "2026-10-30",
    revised_delivery_date: null,
    planned_start_date: "2026-10-19",
    planned_end_date: "2026-10-27",
    actual_start_date: null,
    actual_end_date: null,
    department: "Heavy Fabrication & Welding",
    in_charge: "Rajesh Sharma (Sr. Plant Eng)",
    priority: "HIGH",
    current_status: "SCHEDULED",
    gate_check: {
      drawings_approved: true,
      drawing_number: "DWG-SO-2026-0042-GA (Rev B)",
      drawing_approval_date: "2026-10-14",
      bom_released: true,
      bom_number: "BOM-SO-2026-0042",
      bom_items_count: 8,
      material_available: true,
      material_shortage_qty: 0,
    },
    remarks: "100% Raw material inward complete in Store. Scheduled for shell plate rolling.",
    revision_audit_logs: [
      {
        timestamp: "2026-10-16 11:20 AM",
        user: "Store Inward Head",
        action: "GATE_CHECK_PASSED",
        details: "Drawings, BOM & 100% materials verified in Store. Moved to Production Planning.",
      },
    ],
  },
  {
    id: "plan-02",
    sales_order_id: "38610888-30fa-4334-b108-a5bb6b50caeb",
    sales_order_number: "SO-2026-0043",
    customer_name: "Larsen & Toubro Heavy Eng",
    product_description: "Shell & Tube Heat Exchanger Type BEM-600 (SS304L Tube Bundle)",
    quantity: 1,
    unit: "SET",
    original_delivery_date: "2026-10-25",
    revised_delivery_date: "2026-11-05", // Revised date with audit trail
    planned_start_date: "2026-10-16",
    planned_end_date: "2026-10-30",
    actual_start_date: "2026-10-17",
    actual_end_date: null,
    department: "CNC Machining & Precision Boring",
    in_charge: "Vikram Singh (CNC Lead)",
    priority: "MEDIUM",
    current_status: "IN_PROGRESS",
    gate_check: {
      drawings_approved: true,
      drawing_number: "DWG-SO-2026-0043-DE (Rev A)",
      drawing_approval_date: "2026-10-12",
      bom_released: true,
      bom_number: "BOM-SO-2026-0043",
      bom_items_count: 14,
      material_available: true,
      material_shortage_qty: 0,
    },
    remarks: "Tube sheet CNC drilling in progress on Machine CNC-02.",
    revision_audit_logs: [
      {
        timestamp: "2026-10-14 02:45 PM",
        user: "Client Relations Lead",
        action: "DELIVERY_DATE_REVISED",
        details:
          "Original Delivery Date (2026-10-25) kept unchanged. Revised to 2026-11-05 due to customer nozzle orientation design change.",
      },
      {
        timestamp: "2026-10-16 09:30 AM",
        user: "Production Planner",
        action: "JOB_RELEASED",
        details: "Job JOB-2026-0043 released to Shopfloor. Production Department notified.",
      },
    ],
  },
  {
    id: "plan-03",
    sales_order_id: "b4ce8b41-7ad9-4332-bfab-e68a3e4c8f34",
    sales_order_number: "SO-2026-0051",
    customer_name: "Gujarat Alkalies & Chemicals Ltd",
    product_description: "High Pressure Exchanger Shell Assembly (Chlorine Service)",
    quantity: 3,
    unit: "NOS",
    original_delivery_date: "2026-10-10", // Past date -> OVERDUE (8 Days Delayed)
    revised_delivery_date: null,
    planned_start_date: "2026-10-02",
    planned_end_date: "2026-10-09",
    actual_start_date: null,
    actual_end_date: null,
    department: "Heavy Fabrication & Welding",
    in_charge: "Anil Verma (Fab Lead)",
    priority: "CRITICAL",
    current_status: "READY_FOR_PLANNING",
    gate_check: {
      drawings_approved: true,
      drawing_number: "DWG-SO-2026-0051-EX",
      drawing_approval_date: "2026-10-01",
      bom_released: true,
      bom_number: "BOM-SO-2026-0051",
      bom_items_count: 6,
      material_available: true,
      material_shortage_qty: 0,
    },
    remarks: "CRITICAL OVERDUE! Delivery date was crossed on 10 October. Immediate scheduling required.",
    revision_audit_logs: [
      {
        timestamp: "2026-10-05 10:00 AM",
        user: "Store Manager",
        action: "GATE_CHECK_PASSED",
        details: "All raw plates and forged flanges received in Store.",
      },
    ],
  },
  {
    id: "plan-04",
    sales_order_id: "f77e5920-f147-436a-8324-47a0c71f7fec",
    sales_order_number: "SO-2026-0044",
    customer_name: "Bharat Heavy Electricals Ltd (BHEL)",
    product_description: "Industrial Boiler Feedwater Header (35 Bar Design Pressure)",
    quantity: 12,
    unit: "NOS",
    original_delivery_date: "2026-10-30",
    revised_delivery_date: "2026-10-15", // Revised to past date -> OVERDUE (3 Days Delayed)
    planned_start_date: "2026-10-12",
    planned_end_date: "2026-10-20",
    actual_start_date: "2026-10-13",
    actual_end_date: null,
    department: "Pressure Vessel Assembly & Piping",
    in_charge: "Suresh Patel (Assembly Sup)",
    priority: "CRITICAL",
    current_status: "RELEASED_TO_PRODUCTION",
    gate_check: {
      drawings_approved: true,
      drawing_number: "DWG-SO-2026-0044-HDR",
      drawing_approval_date: "2026-10-08",
      bom_released: true,
      bom_number: "BOM-SO-2026-0044",
      bom_items_count: 10,
      material_available: true,
      material_shortage_qty: 0,
    },
    remarks: "Client expedited timeline to 15 Oct. Cutting and stub-welding under inspection.",
    revision_audit_logs: [
      {
        timestamp: "2026-10-10 04:00 PM",
        user: "Planning Head",
        action: "DELIVERY_DATE_REVISED",
        details:
          "Original Delivery Date (2026-10-30) preserved. Revised to 2026-10-15 per emergency client addendum.",
      },
      {
        timestamp: "2026-10-12 11:00 AM",
        user: "Planning Head",
        action: "JOB_RELEASED",
        details: "Job JOB-2026-0044 released to Shopfloor. Production Department notified.",
      },
    ],
  },
  {
    id: "plan-05",
    sales_order_id: "1cdd4dc9-85d5-4729-aff9-3098856c1298",
    sales_order_number: "SO-2026-0052",
    customer_name: "Hindustan Petroleum Corp (HPCL)",
    product_description: "Distillation Column Tray Section (24 Sieve Trays & Downcomers)",
    quantity: 4,
    unit: "SETS",
    original_delivery_date: "2026-10-21", // 3 Days Remaining -> Urgent deadline
    revised_delivery_date: null,
    planned_start_date: "2026-10-15",
    planned_end_date: "2026-10-20",
    actual_start_date: null,
    actual_end_date: null,
    department: "Heavy Fabrication & Welding",
    in_charge: "Rajesh Sharma (Sr. Plant Eng)",
    priority: "HIGH",
    current_status: "SCHEDULED",
    gate_check: {
      drawings_approved: true,
      drawing_number: "DWG-SO-2026-0052-COL",
      drawing_approval_date: "2026-10-13",
      bom_released: true,
      bom_number: "BOM-SO-2026-0052",
      bom_items_count: 9,
      material_available: true,
      material_shortage_qty: 0,
    },
    remarks: "Approaching delivery deadline (21 Oct). Material ready, scheduled for release.",
    revision_audit_logs: [
      {
        timestamp: "2026-10-15 08:30 AM",
        user: "Store Inward Head",
        action: "GATE_CHECK_PASSED",
        details: "Drawings, BOM & 100% materials verified in Store. Moved to Production Planning.",
      },
    ],
  },
];

const INITIAL_JOBS: JobCard[] = [
  {
    id: "job-01",
    jobNumber: "JOB-2026-0042",
    salesOrderNumber: "SO-2026-0042",
    customerName: "Reliance Petrochem Ltd",
    equipment: "General Arrangement — 5000L Pressure Vessel",
    currentStage: "WELDING",
    status: "IN_PROGRESS",
    completedQty: 1,
    targetQty: 2,
    department: "Heavy Fabrication & Welding",
  },
  {
    id: "job-02",
    jobNumber: "JOB-2026-0043",
    salesOrderNumber: "SO-2026-0043",
    customerName: "Larsen & Toubro Heavy Eng",
    equipment: "SS304 Seamless Tube Bundle & Tube Sheet",
    currentStage: "MACHINING",
    status: "ON_HOLD",
    completedQty: 0,
    targetQty: 1,
    holdReason: "Awaiting replacement cutting tool insert CNMG 120408 from Tool Crib",
    department: "CNC Machining & Precision Boring",
  },
  {
    id: "job-03",
    jobNumber: "JOB-2026-0044",
    salesOrderNumber: "SO-2026-0044",
    customerName: "Bharat Heavy Electricals Ltd (BHEL)",
    equipment: "Industrial Boiler Feedwater Header (35 Bar)",
    currentStage: "CUTTING",
    status: "PLANNED",
    completedQty: 0,
    targetQty: 12,
    department: "Pressure Vessel Assembly & Piping",
  },
];

// -------------------------------------------------------------
// Delivery SLA & Days Remaining / Delayed Engine
// -------------------------------------------------------------

function calculateDeliveryMetrics(originalDateStr: string, revisedDateStr?: string | null) {
  const effectiveDateStr = revisedDateStr || originalDateStr;
  if (!effectiveDateStr) {
    return {
      daysRemaining: 0,
      daysDelayed: 0,
      isOverdue: false,
      text: "No Date",
      variant: "default" as const,
    };
  }

  const effectiveDate = new Date(effectiveDateStr);
  effectiveDate.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diffMs = effectiveDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays > 0) {
    return {
      daysRemaining: diffDays,
      daysDelayed: 0,
      isOverdue: false,
      text: `${diffDays} ${diffDays === 1 ? "Day" : "Days"} Remaining`,
      variant: diffDays > 5 ? ("success" as const) : ("warning" as const),
    };
  } else if (diffDays === 0) {
    return {
      daysRemaining: 0,
      daysDelayed: 0,
      isOverdue: false,
      text: "Due Today",
      variant: "warning" as const,
    };
  } else {
    const delayedDays = Math.abs(diffDays);
    return {
      daysRemaining: 0,
      daysDelayed: delayedDays,
      isOverdue: true,
      text: `OVERDUE (${delayedDays} ${delayedDays === 1 ? "Day" : "Days"} Delayed)`,
      variant: "danger" as const,
    };
  }
}

// formatDate & formatDateTime are imported from @/lib/utils (DD/MM/YYYY format)

// -------------------------------------------------------------
// Plan Action Menu (3-Dots Dropdown)
// -------------------------------------------------------------

function PlanActionMenu({
  plan,
  onReleaseJob,
  onReviseDate,
  onEditSchedule,
  onViewAudit,
}: {
  plan: ProductionPlanItem;
  onReleaseJob: (plan: ProductionPlanItem) => void;
  onReviseDate: (plan: ProductionPlanItem) => void;
  onEditSchedule: (plan: ProductionPlanItem) => void;
  onViewAudit: (plan: ProductionPlanItem) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, right: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);

  const isReleasedOrDone =
    plan.current_status === "RELEASED_TO_PRODUCTION" ||
    plan.current_status === "IN_PROGRESS" ||
    plan.current_status === "COMPLETED";

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const approxHeight = 260;
      const spaceBelow = window.innerHeight - rect.bottom;
      const top =
        spaceBelow < approxHeight
          ? Math.max(10, rect.top - approxHeight)
          : rect.bottom + 6;
      setCoords({
        top,
        right: Math.max(10, window.innerWidth - rect.right),
      });
    }
    setIsOpen(!isOpen);
  };

  useEffect(() => {
    function handleDismiss() {
      if (isOpen) setIsOpen(false);
    }
    if (isOpen) {
      window.addEventListener("scroll", handleDismiss, true);
      window.addEventListener("resize", handleDismiss);
    }
    return () => {
      window.removeEventListener("scroll", handleDismiss, true);
      window.removeEventListener("resize", handleDismiss);
    };
  }, [isOpen]);

  return (
    <div className="relative inline-flex items-center justify-center">
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        title="Actions (Release, Revise, Schedule, History)"
        className={`inline-flex items-center justify-center w-7 h-7 rounded-lg border transition-all cursor-pointer ${
          isOpen
            ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-md ring-2 ring-emerald-500/20"
            : "bg-zinc-900/90 hover:bg-zinc-800 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700"
        }`}
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[9998]"
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(false);
            }}
          >
            <div
              className="fixed w-64 bg-zinc-950/95 backdrop-blur-xl border border-zinc-800 rounded-2xl shadow-[0_10px_38px_rgba(0,0,0,0.85)] p-1.5 z-[9999] animate-in fade-in zoom-in-95 duration-100"
              style={{ top: `${coords.top}px`, right: `${coords.right}px` }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header Info */}
              <div className="px-3 py-2 border-b border-zinc-800/80 mb-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-emerald-400 text-xs truncate">
                    {plan.sales_order_number}
                  </span>
                  <span className="text-[10px] text-zinc-400 font-medium truncate max-w-[120px]">
                    {plan.customer_name}
                  </span>
                </div>
              </div>

              {/* 1. Release Job / In Shopfloor */}
              {!isReleasedOrDone ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsOpen(false);
                    onReleaseJob(plan);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-white bg-emerald-600 hover:bg-emerald-500 font-bold transition-all text-left cursor-pointer shadow-md shadow-emerald-600/20 mb-1"
                >
                  <Send className="w-3.5 h-3.5 shrink-0" />
                  <div className="flex flex-col text-left">
                    <span>Release Job to Shopfloor</span>
                    <span className="text-[10px] text-emerald-100 font-normal">
                      Notify Production Dept (SOP P.15)
                    </span>
                  </div>
                </button>
              ) : (
                <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-emerald-400 bg-emerald-950/30 border border-emerald-800/30 mb-1">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                  <div className="flex flex-col text-left">
                    <span className="font-semibold">In Shopfloor</span>
                    <span className="text-[10px] text-emerald-500/80 font-normal">
                      Job card active ({plan.current_status})
                    </span>
                  </div>
                </div>
              )}

              {/* 2. Revise Delivery Date */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                  onReviseDate(plan);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-zinc-200 hover:bg-zinc-800/80 hover:text-white transition-colors text-left cursor-pointer group"
              >
                <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 group-hover:bg-amber-500/20">
                  <CalendarRange className="w-3.5 h-3.5" />
                </div>
                <div className="flex flex-col text-left">
                  <span className="font-medium">Revise Delivery Date</span>
                  <span className="text-[10px] text-zinc-400">
                    Stores immutable audit entry
                  </span>
                </div>
              </button>

              {/* 3. Edit Schedule */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                  onEditSchedule(plan);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-zinc-200 hover:bg-zinc-800/80 hover:text-white transition-colors text-left cursor-pointer group"
              >
                <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 group-hover:bg-blue-500/20">
                  <Edit3 className="w-3.5 h-3.5" />
                </div>
                <div className="flex flex-col text-left">
                  <span className="font-medium">Edit Schedule & In-charge</span>
                  <span className="text-[10px] text-zinc-400">
                    Dates, dept & assignment
                  </span>
                </div>
              </button>

              <div className="my-1 border-t border-zinc-800/80" />

              {/* 4. Audit Trail Timeline */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                  onViewAudit(plan);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-zinc-200 hover:bg-zinc-800/80 hover:text-white transition-colors text-left cursor-pointer group"
              >
                <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400 group-hover:bg-purple-500/20">
                  <History className="w-3.5 h-3.5" />
                </div>
                <div className="flex flex-col text-left">
                  <span className="font-medium">View Revision Audit Trail</span>
                  <span className="text-[10px] text-zinc-400">
                    {plan.revision_audit_logs?.length || 0} history logs
                  </span>
                </div>
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

// -------------------------------------------------------------
// Main Component Wrapper (with Suspense for useSearchParams)
// -------------------------------------------------------------

export default function ProductionPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-zinc-400">Loading Production Module...</div>
      }
    >
      <ProductionContent />
    </Suspense>
  );
}

function ProductionContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  // Tab state synced with URL: "planning" | "execution"
  const tabFromUrl = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState<"planning" | "execution">(
    tabFromUrl === "execution" ? "execution" : "planning"
  );

  useEffect(() => {
    if (tabFromUrl === "execution") {
      setActiveTab("execution");
    } else if (tabFromUrl === "planning") {
      setActiveTab("planning");
    }
  }, [tabFromUrl]);

  const handleTabSwitch = (newTab: "planning" | "execution") => {
    setActiveTab(newTab);
    router.replace(`/production?tab=${newTab}`);
  };

  // State
  const [plans, setPlans] = useState<ProductionPlanItem[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("crm_production_plans_v1");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return INITIAL_PLANS;
  });

  const [jobs, setJobs] = useState<JobCard[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("crm_production_jobs_v1");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return INITIAL_JOBS;
  });

  // Save state on change
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("crm_production_plans_v1", JSON.stringify(plans));
    }
  }, [plans]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("crm_production_jobs_v1", JSON.stringify(jobs));
    }
  }, [jobs]);

  // Toast Notification State
  const [toast, setToast] = useState<{
    show: boolean;
    type: "success" | "error" | "info" | "warning";
    message: string;
  }>({
    show: false,
    type: "success",
    message: "",
  });

  const showToast = (message: string, type: "success" | "error" | "info" | "warning" = "success") => {
    setToast({ show: true, type, message });
    setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 4500);
  };

  // Filters & Search State
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [departmentFilter, setDepartmentFilter] = useState<string>("ALL");
  const [overdueOnly, setOverdueOnly] = useState<boolean>(false);

  // Execution Tab View States (Default Table as requested)
  const [executionViewMode, setExecutionViewMode] = useState<"table" | "cards">("table");
  const [executionSearchQuery, setExecutionSearchQuery] = useState("");
  const [executionStatusFilter, setExecutionStatusFilter] = useState<string>("ALL");

  // Modals & Drawer States
  const [reviseModal, setReviseModal] = useState<{
    open: boolean;
    plan?: ProductionPlanItem;
    newDate: string;
    reason: string;
  }>({
    open: false,
    newDate: "",
    reason: "",
  });

  const [scheduleModal, setScheduleModal] = useState<{
    open: boolean;
    plan?: ProductionPlanItem;
    plannedStart: string;
    plannedEnd: string;
    department: string;
    inCharge: string;
    remarks: string;
  }>({
    open: false,
    plannedStart: "",
    plannedEnd: "",
    department: "Heavy Fabrication & Welding",
    inCharge: "Rajesh Sharma (Sr. Plant Eng)",
    remarks: "",
  });

  const [gateCheckModal, setGateCheckModal] = useState<{
    open: boolean;
    plan?: ProductionPlanItem;
  }>({
    open: false,
  });

  const [auditDrawer, setAuditDrawer] = useState<{
    open: boolean;
    plan?: ProductionPlanItem;
  }>({
    open: false,
  });

  // Shopfloor Job Modals
  const [holdModalOpen, setHoldModalOpen] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [holdReasonInput, setHoldReasonInput] = useState("");

  // -------------------------------------------------------------
  // Filtered Plans Logic
  // -------------------------------------------------------------

  const filteredPlans = useMemo(() => {
    return plans.filter((p) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        p.sales_order_number.toLowerCase().includes(q) ||
        p.customer_name.toLowerCase().includes(q) ||
        p.product_description.toLowerCase().includes(q) ||
        p.in_charge.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q);

      const matchesStatus = statusFilter === "ALL" || p.current_status === statusFilter;
      const matchesDept = departmentFilter === "ALL" || p.department === departmentFilter;

      const metrics = calculateDeliveryMetrics(p.original_delivery_date, p.revised_delivery_date);
      const matchesOverdue = !overdueOnly || metrics.isOverdue;

      return matchesSearch && matchesStatus && matchesDept && matchesOverdue;
    });
  }, [plans, searchQuery, statusFilter, departmentFilter, overdueOnly]);

  // KPI Calculations
  const stats = useMemo(() => {
    let overdueCount = 0;
    let approachingCount = 0;
    let onTrackCount = 0;
    let releasedCount = 0;

    plans.forEach((p) => {
      const m = calculateDeliveryMetrics(p.original_delivery_date, p.revised_delivery_date);
      if (m.isOverdue) overdueCount++;
      else if (m.daysRemaining <= 3) approachingCount++;
      else onTrackCount++;

      if (p.current_status === "RELEASED_TO_PRODUCTION" || p.current_status === "IN_PROGRESS") {
        releasedCount++;
      }
    });

    return {
      total: plans.length,
      overdue: overdueCount,
      approaching: approachingCount,
      onTrack: onTrackCount,
      released: releasedCount,
    };
  }, [plans]);

  // -------------------------------------------------------------
  // Action Handlers (Adhering to Business Rules)
  // -------------------------------------------------------------

  // Rule 2: Delivery Date Revision (Original is NEVER overwritten; stored in Revised Delivery Date with audit)
  const handleConfirmRevision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviseModal.plan || !reviseModal.newDate || !reviseModal.reason.trim()) {
      showToast("New delivery date and mandatory reason are required!", "error");
      return;
    }

    const plan = reviseModal.plan;
    const oldEffective = plan.revised_delivery_date || plan.original_delivery_date;
    const newDate = reviseModal.newDate;
    const reason = reviseModal.reason.trim();
    const timestamp = formatDateTime(new Date().toISOString());

    const newAuditLog: AuditEntry = {
      timestamp,
      user: "Production Planning Head",
      action: "DELIVERY_DATE_REVISED",
      details: `Delivery date revised from ${formatDate(oldEffective)} to ${formatDate(
        newDate
      )}. Original date (${formatDate(
        plan.original_delivery_date
      )}) retained. Reason: ${reason}`,
    };

    setPlans((prev) =>
      prev.map((p) =>
        p.id === plan.id
          ? {
              ...p,
              revised_delivery_date: newDate,
              revision_audit_logs: [newAuditLog, ...p.revision_audit_logs],
            }
          : p
      )
    );

    setReviseModal({ open: false, newDate: "", reason: "" });
    showToast(
      `Delivery date revised to ${formatDate(newDate)}. Original Date preserved & Audit Logged.`,
      "success"
    );
  };

  // Rule 3: Release Job to Execution & Notify Production Department
  const handleReleaseJob = (plan: ProductionPlanItem) => {
    // 1. Gate-check validation
    if (
      !plan.gate_check.drawings_approved ||
      !plan.gate_check.bom_released ||
      !plan.gate_check.material_available
    ) {
      showToast(
        "Cannot release job! Gate check requirements (Drawings, BOM & Material) are incomplete.",
        "error"
      );
      return;
    }

    const timestamp = formatDateTime(new Date().toISOString());

    const newAuditLog: AuditEntry = {
      timestamp,
      user: "Production Planner",
      action: "JOB_RELEASED_TO_PRODUCTION",
      details: `Job card released to Shopfloor. Production Department notified as per SOP (Page 15).`,
    };

    // Update plan status
    setPlans((prev) =>
      prev.map((p) =>
        p.id === plan.id
          ? {
              ...p,
              current_status: "RELEASED_TO_PRODUCTION",
              actual_start_date: p.actual_start_date || new Date().toISOString().split("T")[0],
              revision_audit_logs: [newAuditLog, ...p.revision_audit_logs],
            }
          : p
      )
    );

    // Create / ensure job card in Execution tab
    const existingJob = jobs.find((j) => j.salesOrderNumber === plan.sales_order_number);
    if (!existingJob) {
      const newJobCard: JobCard = {
        id: `job-${Date.now()}`,
        jobNumber: `JOB-${new Date().getFullYear()}-${plan.sales_order_number.replace(/\D/g, "").slice(-4) || "0099"}`,
        salesOrderNumber: plan.sales_order_number,
        customerName: plan.customer_name,
        equipment: plan.product_description,
        currentStage: "CUTTING",
        status: "PLANNED",
        completedQty: 0,
        targetQty: plan.quantity,
        department: plan.department,
      };
      setJobs((prev) => [newJobCard, ...prev]);
    }

    // High-visibility Toast simulating Production Department Broadcast Notification
    showToast(
      `Job for ${plan.sales_order_number} released! Production Department has been NOTIFIED.`,
      "success"
    );
  };

  // Schedule Dates Update
  const handleSaveSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleModal.plan) return;

    const plan = scheduleModal.plan;
    const timestamp = formatDateTime(new Date().toISOString());

    const newAuditLog: AuditEntry = {
      timestamp,
      user: "Production Planner",
      action: "SCHEDULE_UPDATED",
      details: `Planned timeline updated: Start ${formatDate(
        scheduleModal.plannedStart
      )} → End ${formatDate(scheduleModal.plannedEnd)}. In-charge: ${scheduleModal.inCharge}.`,
    };

    setPlans((prev) =>
      prev.map((p) =>
        p.id === plan.id
          ? {
              ...p,
              planned_start_date: scheduleModal.plannedStart,
              planned_end_date: scheduleModal.plannedEnd,
              department: scheduleModal.department,
              in_charge: scheduleModal.inCharge,
              remarks: scheduleModal.remarks,
              current_status: p.current_status === "READY_FOR_PLANNING" ? "SCHEDULED" : p.current_status,
              revision_audit_logs: [newAuditLog, ...p.revision_audit_logs],
            }
          : p
      )
    );

    setScheduleModal({
      open: false,
      plannedStart: "",
      plannedEnd: "",
      department: "",
      inCharge: "",
      remarks: "",
    });
    showToast("Production schedule and assignment saved successfully!", "success");
  };

  // Shopfloor Execution Handlers
  const handleStartJob = (id: string) => {
    setJobs(jobs.map((j) => (j.id === id ? { ...j, status: "IN_PROGRESS" } : j)));
    showToast("Job operation started on shopfloor!", "info");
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
    showToast("Job placed on hold. Supervisor and planner alerted.", "warning");
  };

  const handleResumeJob = (id: string) => {
    setJobs(
      jobs.map((j) =>
        j.id === id ? { ...j, status: "IN_PROGRESS", holdReason: undefined } : j
      )
    );
    showToast("Job resumed on shopfloor.", "success");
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
            showToast(`Stage completed! Transferred to ${stages[nextIdx]}.`, "success");
            return { ...j, currentStage: stages[nextIdx] };
          } else {
            showToast("All manufacturing stages completed! Moved to Final Inspection.", "success");
            return { ...j, status: "COMPLETED", completedQty: j.targetQty };
          }
        }
        return j;
      })
    );
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Toast Alert */}
      {toast.show && (
        <div className="fixed top-5 right-5 z-50 animate-in slide-in-from-top-3 duration-300">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-2xl border text-xs font-semibold backdrop-blur-md ${
              toast.type === "success"
                ? "bg-emerald-950/90 text-emerald-200 border-emerald-500/40 shadow-emerald-950/50"
                : toast.type === "error"
                ? "bg-rose-950/90 text-rose-200 border-rose-500/40 shadow-rose-950/50"
                : toast.type === "warning"
                ? "bg-amber-950/90 text-amber-200 border-amber-500/40 shadow-amber-950/50"
                : "bg-sky-950/90 text-sky-200 border-sky-500/40 shadow-sky-950/50"
            }`}
          >
            {toast.type === "success" && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
            {toast.type === "error" && <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />}
            {toast.type === "warning" && <Flame className="w-4 h-4 text-amber-400 shrink-0" />}
            {toast.type === "info" && <Info className="w-4 h-4 text-sky-400 shrink-0" />}
            <span>{toast.message}</span>
            <button
              onClick={() => setToast((prev) => ({ ...prev, show: false }))}
              className="ml-2 text-zinc-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Header & Sub-Tabs Navigation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-2.5">
              <CalendarRange className="w-7 h-7 text-amber-400" />
              Production Department
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
              Module 7
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-1 max-w-3xl">
            Manufacturing Lifecycle Control — Production Planning & Scheduling, Real-time Delivery SLA Calculation,
            Gate-check Verification, and Shopfloor Execution.
          </p>
        </div>

        {/* 2 Primary Tabs: Planning vs Execution */}
        <div className="flex items-center gap-1.5 p-1 bg-zinc-900 border border-zinc-800 rounded-2xl shrink-0">
          <button
            onClick={() => handleTabSwitch("planning")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "planning"
                ? "bg-amber-500 text-black shadow-lg shadow-amber-500/20"
                : "text-zinc-400 hover:text-white hover:bg-zinc-800/60"
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Planning</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                activeTab === "planning"
                  ? "bg-black/20 text-black font-extrabold"
                  : "bg-zinc-800 text-zinc-300"
              }`}
            >
              {plans.length}
            </span>
          </button>

          <button
            onClick={() => handleTabSwitch("execution")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "execution"
                ? "bg-emerald-500 text-black shadow-lg shadow-emerald-500/20"
                : "text-zinc-400 hover:text-white hover:bg-zinc-800/60"
            }`}
          >
            <Hammer className="w-4 h-4" />
            <span>Execution</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                activeTab === "execution"
                  ? "bg-black/20 text-black font-extrabold"
                  : "bg-zinc-800 text-zinc-300"
              }`}
            >
              {jobs.length}
            </span>
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* TAB 1: PRODUCTION PLANNING                                 */}
      {/* ========================================================= */}
      {activeTab === "planning" && (
        <div className="space-y-6">
          {/* Top KPI Stat Cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
            <StatCard
              title="Active Production Plans"
              value={stats.total}
              subtitle="All verified orders"
              icon={CalendarRange}
              colorScheme="amber"
            />
            <StatCard
              title="On Track (>5 Days)"
              value={stats.onTrack}
              subtitle="Safe delivery buffer"
              icon={CheckCircle}
              colorScheme="emerald"
            />
            <StatCard
              title="Approaching Deadline"
              value={stats.approaching}
              subtitle="Within 1–3 days"
              icon={Clock}
              colorScheme="amber"
            />
            <StatCard
              title="CRITICAL OVERDUE"
              value={stats.overdue}
              subtitle="Delivery date crossed"
              icon={AlertTriangle}
              colorScheme="rose"
            />
            <StatCard
              title="Released to Shopfloor"
              value={stats.released}
              subtitle="In execution"
              icon={Hammer}
              colorScheme="blue"
            />
          </div>

          {/* Gate-Check Rule Compliance Banner (Functional Doc Page 15) */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-zinc-900 via-zinc-900/90 to-zinc-900 border border-zinc-800/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center shrink-0 mt-0.5">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <h4 className="text-xs font-bold text-white flex items-center gap-2">
                  <span>Manufacturing Gate-Check Rule (Page 15 of 44)</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950/60 text-emerald-300 border border-emerald-800/40 font-mono">
                    System Enforced
                  </span>
                </h4>
                <p className="text-[11px] text-zinc-400 leading-relaxed">
                  Orders automatically enter Production Planning <strong className="text-zinc-200">ONLY</strong> once{" "}
                  <strong className="text-emerald-400">Drawings are Approved</strong>,{" "}
                  <strong className="text-emerald-400">BOM is Frozen</strong>, and{" "}
                  <strong className="text-emerald-400">100% Required Materials</strong> are available in Store.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 text-[11px] font-mono text-zinc-300">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Drawings Approved
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> BOM Released
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Store Material Ready
              </span>
            </div>
          </div>

          {/* Search, Status & Department Filters */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-3 rounded-2xl bg-zinc-900/60 border border-zinc-800">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              {/* Search Bar */}
              <div className="relative flex-1 min-w-[240px]">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by Sales Order #, Customer, Product, In-charge..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-300 focus:outline-none focus:border-amber-500"
              >
                <option value="ALL">All Planning Statuses</option>
                <option value="READY_FOR_PLANNING">Ready for Planning</option>
                <option value="SCHEDULED">Scheduled</option>
                <option value="RELEASED_TO_PRODUCTION">Released to Production</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
              </select>

              {/* Department Filter */}
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-300 focus:outline-none focus:border-amber-500"
              >
                <option value="ALL">All Departments</option>
                <option value="Heavy Fabrication & Welding">Heavy Fabrication & Welding</option>
                <option value="CNC Machining & Precision Boring">CNC Machining & Precision Boring</option>
                <option value="Pressure Vessel Assembly & Piping">Pressure Vessel Assembly & Piping</option>
              </select>

              {/* Overdue Toggle */}
              <button
                type="button"
                onClick={() => setOverdueOnly(!overdueOnly)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all border ${
                  overdueOnly
                    ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
                    : "bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-white"
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                <span>Overdue Only ({stats.overdue})</span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <span>Showing {filteredPlans.length} of {plans.length} orders</span>
            </div>
          </div>

          {/* ======================================================= */}
          {/* Main Planning Table                                      */}
          {/* ======================================================= */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-zinc-950/90 border-b border-zinc-800 text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                    <th className="py-3 px-3.5 whitespace-nowrap">Sales Order No.</th>
                    <th className="py-3 px-3.5 whitespace-nowrap">Customer</th>
                    <th className="py-3 px-3.5 whitespace-nowrap min-w-[200px]">Product Description</th>
                    <th className="py-3 px-3 whitespace-nowrap text-center">Qty</th>
                    <th className="py-3 px-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-1" title="Original delivery date is permanent and NEVER overwritten">
                        <Lock className="w-3 h-3 text-zinc-500" />
                        <span>Original Delivery</span>
                      </div>
                    </th>
                    <th className="py-3 px-3.5 whitespace-nowrap">Revised Delivery</th>
                    <th className="py-3 px-3.5 whitespace-nowrap text-center bg-zinc-900/90">
                      Days Remaining / Delayed
                    </th>
                    <th className="py-3 px-3 whitespace-nowrap">Planned Start</th>
                    <th className="py-3 px-3 whitespace-nowrap">Planned End</th>
                    <th className="py-3 px-3 whitespace-nowrap">Actual Start</th>
                    <th className="py-3 px-3 whitespace-nowrap">Actual End</th>
                    <th className="py-3 px-3.5 whitespace-nowrap">Department</th>
                    <th className="py-3 px-3.5 whitespace-nowrap">Production In-charge</th>
                    <th className="py-3 px-3 whitespace-nowrap text-center">Priority</th>
                    <th className="py-3 px-3.5 whitespace-nowrap text-center">Current Status</th>
                    <th className="py-3 px-3.5 whitespace-nowrap text-center sticky right-0 bg-zinc-950/90 shadow-[-6px_0_12px_rgba(0,0,0,0.5)] w-16 min-w-[64px]">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-zinc-800/60 font-medium">
                  {filteredPlans.length === 0 ? (
                    <tr>
                      <td colSpan={16} className="py-12 text-center text-zinc-500">
                        No production planning records match your search criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredPlans.map((plan) => {
                      const deliveryMetrics = calculateDeliveryMetrics(
                        plan.original_delivery_date,
                        plan.revised_delivery_date
                      );

                      return (
                        <tr
                          key={plan.id}
                          className={`hover:bg-zinc-800/40 transition-colors group ${
                            deliveryMetrics.isOverdue ? "bg-rose-950/10" : ""
                          }`}
                        >
                          {/* 1. Sales Order No. */}
                          <td className="py-3 px-3.5 whitespace-nowrap font-mono font-bold">
                            <Link
                              href={`/sales-orders/${plan.sales_order_id}`}
                              className="text-amber-400 hover:text-amber-300 hover:underline flex items-center gap-1"
                              title="View Sales Order details"
                            >
                              <span>{plan.sales_order_number}</span>
                              <ExternalLink className="w-2.5 h-2.5 opacity-60 group-hover:opacity-100" />
                            </Link>
                          </td>

                          {/* 2. Customer */}
                          <td className="py-3 px-3.5 whitespace-nowrap">
                            <div className="flex items-center gap-1.5 text-zinc-200">
                              <Building2 className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                              <span className="truncate max-w-[140px]" title={plan.customer_name}>
                                {plan.customer_name}
                              </span>
                            </div>
                          </td>

                          {/* 3. Product Description */}
                          <td className="py-3 px-3.5">
                            <div className="flex flex-col justify-center leading-tight">
                              <span className="text-white font-semibold line-clamp-1" title={plan.product_description}>
                                {plan.product_description}
                              </span>
                              <div className="flex items-center gap-2 mt-0.5">
                                <button
                                  type="button"
                                  onClick={() => setGateCheckModal({ open: true, plan })}
                                  className="text-[10px] font-mono text-emerald-400 hover:text-emerald-300 hover:underline flex items-center gap-1"
                                  title="Click to view Gate Check Proofs"
                                >
                                  <ShieldCheck className="w-3 h-3 text-emerald-400" />
                                  <span>Gate-check Passed ✓</span>
                                </button>
                              </div>
                            </div>
                          </td>

                          {/* 4. Quantity */}
                          <td className="py-3 px-3 whitespace-nowrap text-center font-mono">
                            <span className="font-bold text-zinc-100">{plan.quantity}</span>{" "}
                            <span className="text-[10px] text-zinc-500">{plan.unit}</span>
                          </td>

                          {/* 5. Original Delivery Date (NEVER overwritten!) */}
                          <td className="py-3 px-3.5 whitespace-nowrap font-mono">
                            <div className="flex items-center gap-1.5 text-zinc-300">
                              <Calendar className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                              <span>{formatDate(plan.original_delivery_date)}</span>
                            </div>
                          </td>

                          {/* 6. Revised Delivery Date (Stored with audit entry) */}
                          <td className="py-3 px-3.5 whitespace-nowrap font-mono">
                            {plan.revised_delivery_date ? (
                              <div className="flex items-center gap-1.5">
                                <span className="text-amber-300 font-bold">
                                  {formatDate(plan.revised_delivery_date)}
                                </span>
                                <span
                                  className="px-1.5 py-0.2 rounded text-[9px] bg-amber-500/20 text-amber-300 border border-amber-500/30 cursor-pointer"
                                  onClick={() => setAuditDrawer({ open: true, plan })}
                                  title="View revision audit entry"
                                >
                                  Rev
                                </span>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setReviseModal({
                                    open: true,
                                    plan,
                                    newDate: "",
                                    reason: "",
                                  })
                                }
                                className="text-[11px] text-zinc-500 hover:text-amber-400 hover:underline italic flex items-center gap-1"
                              >
                                <span>— Set Rev</span>
                                <Edit3 className="w-2.5 h-2.5" />
                              </button>
                            )}
                          </td>

                          {/* 7. Days Remaining / Delayed (Calculated automatically every day) */}
                          <td className="py-3 px-3.5 whitespace-nowrap text-center bg-zinc-950/40 font-mono">
                            <Badge
                              variant={deliveryMetrics.variant}
                              size="sm"
                              className={
                                deliveryMetrics.isOverdue
                                  ? "animate-pulse font-extrabold tracking-tight shadow-md shadow-rose-950/50"
                                  : "font-bold"
                              }
                            >
                              {deliveryMetrics.text}
                            </Badge>
                          </td>

                          {/* 8. Planned Start Date */}
                          <td className="py-3 px-3 whitespace-nowrap font-mono text-zinc-400">
                            {formatDate(plan.planned_start_date)}
                          </td>

                          {/* 9. Planned Completion Date */}
                          <td className="py-3 px-3 whitespace-nowrap font-mono text-zinc-400">
                            {formatDate(plan.planned_end_date)}
                          </td>

                          {/* 10. Actual Start Date */}
                          <td className="py-3 px-3 whitespace-nowrap font-mono text-zinc-300">
                            {plan.actual_start_date ? (
                              <span className="text-emerald-400 font-medium">
                                {formatDate(plan.actual_start_date)}
                              </span>
                            ) : (
                              <span className="text-zinc-600">—</span>
                            )}
                          </td>

                          {/* 11. Actual Completion Date */}
                          <td className="py-3 px-3 whitespace-nowrap font-mono text-zinc-300">
                            {plan.actual_end_date ? (
                              <span className="text-emerald-400 font-bold">
                                {formatDate(plan.actual_end_date)}
                              </span>
                            ) : (
                              <span className="text-zinc-600">—</span>
                            )}
                          </td>

                          {/* 12. Production Department */}
                          <td className="py-3 px-3.5 whitespace-nowrap text-zinc-300">
                            <span className="truncate max-w-[150px] block" title={plan.department}>
                              {plan.department}
                            </span>
                          </td>

                          {/* 13. Production In-charge */}
                          <td className="py-3 px-3.5 whitespace-nowrap text-zinc-300">
                            <div className="flex items-center gap-1.5">
                              <User className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                              <span className="truncate max-w-[130px]" title={plan.in_charge}>
                                {plan.in_charge.split("(")[0]}
                              </span>
                            </div>
                          </td>

                          {/* 14. Priority */}
                          <td className="py-3 px-3 whitespace-nowrap text-center">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                plan.priority === "CRITICAL"
                                  ? "bg-rose-950/80 text-rose-300 border border-rose-800/60"
                                  : plan.priority === "HIGH"
                                  ? "bg-amber-950/80 text-amber-300 border border-amber-800/60"
                                  : plan.priority === "MEDIUM"
                                  ? "bg-sky-950/80 text-sky-300 border border-sky-800/60"
                                  : "bg-zinc-800 text-zinc-400 border border-zinc-700"
                              }`}
                            >
                              {plan.priority}
                            </span>
                          </td>

                          {/* 15. Current Status */}
                          <td className="py-3 px-3.5 whitespace-nowrap text-center">
                            <StatusBadge status={plan.current_status} />
                          </td>

                          {/* 16. Actions (3-Dots Dropdown) */}
                          <td className="py-3 px-3.5 whitespace-nowrap text-center sticky right-0 bg-zinc-950/90 shadow-[-6px_0_12px_rgba(0,0,0,0.5)] w-16 min-w-[64px]">
                            <PlanActionMenu
                              plan={plan}
                              onReleaseJob={handleReleaseJob}
                              onReviseDate={(p) =>
                                setReviseModal({
                                  open: true,
                                  plan: p,
                                  newDate: p.revised_delivery_date || "",
                                  reason: "",
                                })
                              }
                              onEditSchedule={(p) =>
                                setScheduleModal({
                                  open: true,
                                  plan: p,
                                  plannedStart: p.planned_start_date || "",
                                  plannedEnd: p.planned_end_date || "",
                                  department: p.department,
                                  inCharge: p.in_charge,
                                  remarks: p.remarks || "",
                                })
                              }
                              onViewAudit={(p) => setAuditDrawer({ open: true, plan: p })}
                            />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: PRODUCTION EXECUTION (Shopfloor & Job Cards)        */}
      {/* ========================================================= */}
      {activeTab === "execution" && (
        <div className="space-y-6">
          {/* Execution KPIs */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <StatCard
              title="Shopfloor Jobs"
              value={jobs.length}
              subtitle="Active job cards"
              icon={Hammer}
              colorScheme="emerald"
            />
            <StatCard
              title="Running in Machine / Bay"
              value={jobs.filter((j) => j.status === "IN_PROGRESS").length}
              subtitle="Active manufacturing"
              icon={Play}
              colorScheme="emerald"
            />
            <StatCard
              title="On Hold Operations"
              value={jobs.filter((j) => j.status === "ON_HOLD").length}
              subtitle="Tooling / material hold"
              icon={AlertTriangle}
              colorScheme="amber"
            />
            <StatCard
              title="Completed Fabrications"
              value={jobs.filter((j) => j.status === "COMPLETED").length}
              subtitle="Ready for QC testing"
              icon={CheckCircle}
              colorScheme="blue"
            />
          </div>

          {/* Job Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {jobs.map((job) => (
              <div
                key={job.id}
                className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 flex flex-col justify-between space-y-4 hover:border-zinc-700 transition-all group"
              >
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                    <span className="font-mono text-xs font-bold text-emerald-400">
                      {job.jobNumber}
                    </span>
                    <StatusBadge status={job.status} />
                  </div>

                  <div className="mt-3 space-y-1">
                    <span className="font-mono text-[11px] text-amber-400 block font-semibold">
                      {job.salesOrderNumber}
                    </span>
                    <h3 className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors">
                      {job.equipment}
                    </h3>
                    <p className="text-xs text-zinc-400">{job.customerName}</p>
                    {job.department && (
                      <span className="inline-block mt-1 text-[10px] font-mono text-zinc-400 px-2 py-0.5 rounded bg-zinc-800 border border-zinc-700">
                        {job.department}
                      </span>
                    )}
                  </div>

                  {/* Manufacturing Stages Visual */}
                  <div className="mt-4 pt-4 border-t border-zinc-800 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-500">Active Operation:</span>
                      <span className="font-bold text-amber-400 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                        {job.currentStage}
                      </span>
                    </div>

                    {/* Stage Visual Progress Bar */}
                    <div className="flex items-center gap-1 pt-1">
                      {["CUTTING", "MACHINING", "WELDING", "ASSEMBLY", "TESTING"].map((st, idx) => {
                        const stagesList = ["CUTTING", "MACHINING", "WELDING", "ASSEMBLY", "TESTING"];
                        const currentIdx = stagesList.indexOf(job.currentStage);
                        const isDone = idx < currentIdx || job.status === "COMPLETED";
                        const isCurrent = idx === currentIdx && job.status !== "COMPLETED";

                        return (
                          <div
                            key={st}
                            className={`flex-1 h-1.5 rounded-full ${
                              isDone
                                ? "bg-emerald-500"
                                : isCurrent
                                ? "bg-amber-400 animate-pulse"
                                : "bg-zinc-800"
                            }`}
                            title={`${st}: ${isDone ? "Completed" : isCurrent ? "In Progress" : "Pending"}`}
                          />
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className="text-zinc-500">Completed Qty:</span>
                      <span className="font-bold text-zinc-200">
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
                <div className="pt-4 border-t border-zinc-800 flex items-center justify-between gap-2">
                  {job.status === "PLANNED" && (
                    <button
                      onClick={() => handleStartJob(job.id)}
                      className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/30"
                    >
                      <Play className="w-3.5 h-3.5" /> Start Operation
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
                      onClick={() => handleResumeJob(job.id)}
                      className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/30"
                    >
                      <Play className="w-3.5 h-3.5" /> Resume Operation
                    </button>
                  )}

                  {job.status === "COMPLETED" && (
                    <div className="w-full py-2 text-center text-xs font-bold text-emerald-400 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                      ✓ Manufacturing Completed → Sent to QC
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 1: REVISE DELIVERY DATE (Rule: Original date never overwritten) */}
      {/* ========================================================= */}
      <Modal
        isOpen={reviseModal.open}
        onClose={() => setReviseModal({ open: false, newDate: "", reason: "" })}
        title="Revise Sales Order Delivery Date"
        description="Business Rule: Original Delivery Date is permanent and NEVER overwritten. Revisions are stored in Revised Delivery Date with mandatory audit entry."
      >
        <form onSubmit={handleConfirmRevision} className="space-y-4 pt-2">
          {reviseModal.plan && (
            <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-500">Sales Order No:</span>
                <span className="font-mono font-bold text-amber-400">
                  {reviseModal.plan.sales_order_number}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-zinc-500">Customer:</span>
                <span className="font-bold text-white">{reviseModal.plan.customer_name}</span>
              </div>
              <div className="flex justify-between text-xs border-t border-zinc-800/80 pt-2">
                <span className="text-zinc-500 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-emerald-400" />
                  Original Delivery Date (Locked):
                </span>
                <span className="font-mono font-bold text-emerald-400">
                  {formatDate(reviseModal.plan.original_delivery_date)}
                </span>
              </div>
              {reviseModal.plan.revised_delivery_date && (
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-500">Current Revised Date:</span>
                  <span className="font-mono text-amber-400">
                    {formatDate(reviseModal.plan.revised_delivery_date)}
                  </span>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1">
              New Revised Delivery Date <span className="text-rose-400">*</span>
            </label>
            <input
              type="date"
              required
              value={reviseModal.newDate}
              onChange={(e) => setReviseModal({ ...reviseModal, newDate: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1">
              Revision Reason & Justification <span className="text-rose-400">*</span>
            </label>
            <textarea
              rows={3}
              required
              value={reviseModal.reason}
              onChange={(e) => setReviseModal({ ...reviseModal, reason: e.target.value })}
              placeholder="e.g. Client requested nozzle orientation design change; or raw material alloy plate supplier delayed dispatch."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="pt-4 border-t border-zinc-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setReviseModal({ open: false, newDate: "", reason: "" })}
              className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs shadow-lg shadow-amber-500/20"
            >
              Save Revision & Log Audit
            </button>
          </div>
        </form>
      </Modal>

      {/* ========================================================= */}
      {/* MODAL 2: SCHEDULE PLAN DATES & ASSIGNMENT                 */}
      {/* ========================================================= */}
      {/* ========================================================= */}
      {/* DRAWER: SCHEDULE PLAN DATES & ASSIGNMENT (RIGHT-SIDE)     */}
      {/* ========================================================= */}
      <Drawer
        isOpen={scheduleModal.open}
        onClose={() => setScheduleModal({ ...scheduleModal, open: false })}
        title="Production Scheduling & Department Assignment"
        description="Set planned manufacturing window, assign production department, and designate shopfloor in-charge."
        icon={CalendarRange}
        maxWidth="lg"
      >
        <form onSubmit={handleSaveSchedule} className="space-y-5">
          {scheduleModal.plan && (
            <div className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono text-amber-400 font-bold">
                  {scheduleModal.plan.sales_order_number}
                </span>
                <span className="text-[11px] text-zinc-400 font-medium">
                  Delivery Target: {formatDate(scheduleModal.plan.revised_delivery_date || scheduleModal.plan.original_delivery_date)}
                </span>
              </div>
              <p className="font-semibold text-white truncate">{scheduleModal.plan.product_description}</p>
              <p className="text-zinc-400 truncate">{scheduleModal.plan.customer_name}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">
                Planned Start Date
              </label>
              <input
                type="date"
                required
                value={scheduleModal.plannedStart}
                onChange={(e) =>
                  setScheduleModal({ ...scheduleModal, plannedStart: e.target.value })
                }
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">
                Planned Completion Date
              </label>
              <input
                type="date"
                required
                value={scheduleModal.plannedEnd}
                onChange={(e) =>
                  setScheduleModal({ ...scheduleModal, plannedEnd: e.target.value })
                }
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1">
              Production Department
            </label>
            <select
              value={scheduleModal.department}
              onChange={(e) =>
                setScheduleModal({ ...scheduleModal, department: e.target.value })
              }
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
            >
              <option value="Heavy Fabrication & Welding">Heavy Fabrication & Welding</option>
              <option value="CNC Machining & Precision Boring">CNC Machining & Precision Boring</option>
              <option value="Pressure Vessel Assembly & Piping">Pressure Vessel Assembly & Piping</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1">
              Production In-charge
            </label>
            <select
              value={scheduleModal.inCharge}
              onChange={(e) =>
                setScheduleModal({ ...scheduleModal, inCharge: e.target.value })
              }
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
            >
              <option value="Rajesh Sharma (Sr. Plant Eng)">Rajesh Sharma (Sr. Plant Eng)</option>
              <option value="Anil Verma (Fab Lead)">Anil Verma (Fab Lead)</option>
              <option value="Vikram Singh (CNC Lead)">Vikram Singh (CNC Lead)</option>
              <option value="Suresh Patel (Assembly Sup)">Suresh Patel (Assembly Sup)</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1">Remarks</label>
            <textarea
              rows={3}
              value={scheduleModal.remarks}
              onChange={(e) =>
                setScheduleModal({ ...scheduleModal, remarks: e.target.value })
              }
              placeholder="e.g. Bay 2 reserved; plate rolling fixture pre-aligned."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="pt-5 border-t border-zinc-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setScheduleModal({ ...scheduleModal, open: false })}
              className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              Save Schedule
            </button>
          </div>
        </form>
      </Drawer>

      {/* ========================================================= */}
      {/* MODAL 3: GATE-CHECK DETAILS                                */}
      {/* ========================================================= */}
      <Modal
        isOpen={gateCheckModal.open}
        onClose={() => setGateCheckModal({ open: false })}
        title="Manufacturing Gate-Check Checklist"
        description="Verification proof that drawings, BOM, and required materials are 100% ready before entering Production Planning."
      >
        {gateCheckModal.plan && (
          <div className="space-y-4 pt-2">
            <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 space-y-1 text-xs">
              <span className="font-mono text-amber-400 font-bold">
                {gateCheckModal.plan.sales_order_number}
              </span>
              <p className="font-semibold text-white">{gateCheckModal.plan.product_description}</p>
              <p className="text-zinc-400">{gateCheckModal.plan.customer_name}</p>
            </div>

            <div className="space-y-3">
              {/* Gate 1: Drawings */}
              <div className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-500/30 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">1. Engineering Drawings</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                      APPROVED
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-zinc-300">
                    {gateCheckModal.plan.gate_check.drawing_number}
                  </p>
                  <p className="text-[10px] text-zinc-400">
                    Approved on: {gateCheckModal.plan.gate_check.drawing_approval_date} by Design Lead
                  </p>
                </div>
              </div>

              {/* Gate 2: BOM */}
              <div className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-500/30 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">2. Bill of Materials (BOM)</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                      RELEASED & FROZEN
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-zinc-300">
                    {gateCheckModal.plan.gate_check.bom_number}
                  </p>
                  <p className="text-[10px] text-zinc-400">
                    Total components: {gateCheckModal.plan.gate_check.bom_items_count} verified line items
                  </p>
                </div>
              </div>

              {/* Gate 3: Materials in Store */}
              <div className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-500/30 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">3. Store Material Readiness</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                      100% INWARD READY
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-300">
                    Store check verified 0 shortages. All raw material plates, tubes, and hardware are reserved in warehouse.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-800 flex justify-end">
              <button
                type="button"
                onClick={() => setGateCheckModal({ open: false })}
                className="px-5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold"
              >
                Close Checklist
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* ========================================================= */}
      {/* DRAWER: REVISION AUDIT TIMELINE                           */}
      {/* ========================================================= */}
      <Drawer
        isOpen={auditDrawer.open}
        onClose={() => setAuditDrawer({ open: false })}
        title={`Audit Trail & Revisions: ${auditDrawer.plan?.sales_order_number || ""}`}
        description="Chronological log of delivery date revisions, schedule changes, and department notifications."
      >
        {auditDrawer.plan && (
          <div className="space-y-5 p-4 text-xs">
            <div className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2">
              <div className="flex justify-between">
                <span className="text-zinc-500">Original Delivery Date:</span>
                <span className="font-mono font-bold text-emerald-400">
                  {formatDate(auditDrawer.plan.original_delivery_date)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Revised Delivery Date:</span>
                <span className="font-mono font-bold text-amber-400">
                  {formatDate(auditDrawer.plan.revised_delivery_date) || "None (Original Active)"}
                </span>
              </div>
            </div>

            <div className="space-y-4 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-zinc-800">
              {auditDrawer.plan.revision_audit_logs.map((log, idx) => (
                <div key={idx} className="relative pl-7 space-y-1">
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-400 border-2 border-black absolute left-2 top-1 -translate-x-1/2" />
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono text-zinc-400">{log.timestamp}</span>
                    <span className="font-bold text-zinc-300">{log.user}</span>
                  </div>
                  <div className="font-mono text-[10px] text-amber-400/90 font-bold">
                    {log.action}
                  </div>
                  <p className="text-zinc-300 text-[11px] leading-relaxed bg-zinc-900/60 p-2 rounded-xl border border-zinc-800/80">
                    {log.details}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </Drawer>

      {/* ========================================================= */}
      {/* MODAL 4: SHOPFLOOR PUT ON HOLD                            */}
      {/* ========================================================= */}
      <Modal
        isOpen={holdModalOpen}
        onClose={() => setHoldModalOpen(false)}
        title="Place Production Job On Hold"
        description="Reason and timestamp will be logged to the shopfloor audit trail and alert the supervisor."
      >
        <form onSubmit={handleConfirmHold} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1">
              Hold Reason & Root Cause
            </label>
            <textarea
              rows={3}
              required
              value={holdReasonInput}
              onChange={(e) => setHoldReasonInput(e.target.value)}
              placeholder="e.g. CNC spindle vibration detected; pending maintenance inspection."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="pt-4 border-t border-zinc-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setHoldModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-xs font-medium"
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
