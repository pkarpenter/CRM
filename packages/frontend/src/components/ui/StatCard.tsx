import React from "react";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: string;
    isPositive: boolean;
  };
  colorScheme?: "indigo" | "emerald" | "amber" | "rose" | "blue" | "violet" | "zinc" | "slate";
  className?: string;
}

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  colorScheme = "emerald",
  className,
}: StatCardProps) {
  const schemeStyles: Record<string, { border: string; glow: string; iconBg: string }> = {
    zinc: {
      border: "hover:border-zinc-500/50",
      glow: "hover:shadow-[0_0_25px_rgba(255,255,255,0.06)]",
      iconBg: "bg-zinc-800 text-zinc-200 border-zinc-700",
    },
    slate: {
      border: "hover:border-zinc-500/50",
      glow: "hover:shadow-[0_0_25px_rgba(255,255,255,0.06)]",
      iconBg: "bg-zinc-800 text-zinc-200 border-zinc-700",
    },
    emerald: {
      border: "hover:border-emerald-500/40",
      glow: "hover:shadow-[0_0_25px_rgba(16,185,129,0.15)]",
      iconBg: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    },
    amber: {
      border: "hover:border-amber-500/40",
      glow: "hover:shadow-[0_0_25px_rgba(245,158,11,0.15)]",
      iconBg: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    },
    rose: {
      border: "hover:border-rose-500/40",
      glow: "hover:shadow-[0_0_25px_rgba(244,63,94,0.15)]",
      iconBg: "bg-rose-500/10 text-rose-400 border-rose-500/20",
    },
    indigo: {
      border: "hover:border-zinc-500/50",
      glow: "hover:shadow-[0_0_25px_rgba(255,255,255,0.06)]",
      iconBg: "bg-zinc-800 text-zinc-200 border-zinc-700",
    },
    blue: {
      border: "hover:border-zinc-500/50",
      glow: "hover:shadow-[0_0_25px_rgba(255,255,255,0.06)]",
      iconBg: "bg-zinc-800 text-zinc-200 border-zinc-700",
    },
    violet: {
      border: "hover:border-zinc-500/50",
      glow: "hover:shadow-[0_0_25px_rgba(255,255,255,0.06)]",
      iconBg: "bg-zinc-800 text-zinc-200 border-zinc-700",
    },
  };

  const scheme = schemeStyles[colorScheme];

  return (
    <div
      className={cn(
        "relative p-5 rounded-2xl bg-card border border-border/80 transition-all duration-300 group",
        scheme.border,
        scheme.glow,
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {title}
          </p>
          <h3 className="text-2xl font-bold tracking-tight text-foreground mt-2">
            {value}
          </h3>
          {subtitle && (
            <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
          )}
        </div>
        <div
          className={cn(
            "p-3 rounded-xl border transition-transform duration-300 group-hover:scale-110",
            scheme.iconBg
          )}
        >
          <Icon className="w-5 h-5" />
        </div>
      </div>

      {trend && (
        <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-border/50 text-xs">
          <span
            className={cn(
              "font-semibold",
              trend.isPositive ? "text-emerald-400" : "text-rose-400"
            )}
          >
            {trend.isPositive ? "↑" : "↓"} {trend.value}
          </span>
          <span className="text-muted-foreground">vs last month</span>
        </div>
      )}
    </div>
  );
}
