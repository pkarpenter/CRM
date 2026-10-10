import React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?:
    | "default"
    | "secondary"
    | "success"
    | "warning"
    | "danger"
    | "info"
    | "outline"
    | "accent";
  size?: "sm" | "md";
}

export function Badge({
  className,
  variant = "default",
  size = "md",
  children,
  ...props
}: BadgeProps) {
  const variantStyles = {
    default: "bg-slate-700/60 text-slate-200 border-slate-600/50",
    secondary: "bg-slate-800 text-slate-300 border-slate-700",
    success: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    warning: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    danger: "bg-rose-500/15 text-rose-400 border-rose-500/30",
    info: "bg-blue-500/15 text-blue-400 border-blue-500/30",
    outline: "border-slate-700 text-slate-300 bg-transparent",
    accent: "bg-zinc-800 text-zinc-200 border-zinc-700",
  };

  const sizeStyles = {
    sm: "text-[10px] px-2 py-0.5",
    md: "text-xs px-2.5 py-1",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center font-medium rounded-full border transition-colors",
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const normalized = status?.toUpperCase()?.replace(/[\s_-]+/g, "_");
  switch (normalized) {
    case "COMPLETED":
    case "APPROVED":
    case "DELIVERED":
    case "AVAILABLE":
      return <Badge variant="success">{status}</Badge>;
    case "IN_PROGRESS":
    case "IN_PRODUCTION":
    case "UNDER_PREPARATION":
    case "PACKED":
      return <Badge variant="info">{status}</Badge>;
    case "SUBMITTED":
    case "SUBMITTED_FOR_APPROVAL":
      return <Badge variant="accent">{status}</Badge>;
    case "CONFIRMED":
    case "IN_PLANNING":
      return <Badge variant="accent">{status}</Badge>;
    case "PENDING":
    case "HOLD":
    case "ON_HOLD":
    case "SHORTAGE":
      return <Badge variant="warning">{status}</Badge>;
    case "REVISION_REQUIRED":
    case "REJECTED":
    case "CANCELLED":
    case "CRITICAL":
      return <Badge variant="danger">{status}</Badge>;
    case "DRAFT":
    default:
      return <Badge variant="secondary">{status || "DRAFT"}</Badge>;
  }
}

export function PriorityBadge({ priority }: { priority: string }) {
  switch (priority?.toUpperCase()) {
    case "URGENT":
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
          URGENT
        </span>
      );
    case "HIGH":
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
          HIGH
        </span>
      );
    case "MEDIUM":
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-blue-500/15 text-blue-300 border border-blue-500/30">
          MEDIUM
        </span>
      );
    case "LOW":
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-slate-800 text-slate-400 border border-slate-700">
          LOW
        </span>
      );
  }
}
