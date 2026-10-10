import React from "react";
import { cn } from "@/lib/utils";
import { Check, Clock, AlertCircle } from "lucide-react";

export interface LifecycleStage {
  key: string;
  label: string;
  description: string;
}

export const LIFECYCLE_STAGES: LifecycleStage[] = [
  { key: "DRAFT", label: "Draft", description: "Contract drafting" },
  { key: "CONFIRMED", label: "Confirmed", description: "Advance & PO booked" },
  { key: "DESIGN", label: "CAD / Design", description: "Drawings approved" },
  { key: "BOM", label: "BOM Matrix", description: "Material estimation" },
  { key: "STORE_CHECK", label: "Store Check", description: "Inventory allocated" },
  { key: "PRODUCTION", label: "Manufacturing", description: "Assembly & Machining" },
  { key: "QC", label: "Quality Check", description: "NDT & Inspection" },
  { key: "DISPATCH", label: "Dispatch", description: "Packed & In Transit" },
  { key: "COMPLETED", label: "Delivered", description: "Consignee accepted" },
];

interface LifecycleStepperProps {
  currentStage: string;
  onSelectStage?: (stageKey: string) => void;
  className?: string;
}

export function LifecycleStepper({
  currentStage,
  onSelectStage,
  className,
}: LifecycleStepperProps) {
  // Compute stage index
  const currentIndex = LIFECYCLE_STAGES.findIndex(
    (s) =>
      s.key.toUpperCase() === currentStage?.toUpperCase() ||
      (currentStage?.toUpperCase() === "IN_PRODUCTION" && s.key === "PRODUCTION") ||
      (currentStage?.toUpperCase() === "IN_PLANNING" && s.key === "BOM") ||
      (currentStage?.toUpperCase() === "READY_FOR_DISPATCH" && s.key === "QC") ||
      (currentStage?.toUpperCase() === "DISPATCHED" && s.key === "DISPATCH") ||
      (currentStage?.toUpperCase() === "DELIVERED" && s.key === "COMPLETED")
  );

  return (
    <div className={cn("w-full py-4 overflow-x-auto", className)}>
      <div className="flex items-center justify-between min-w-[780px] px-2">
        {LIFECYCLE_STAGES.map((stage, idx) => {
          const isPassed = currentIndex > idx;
          const isCurrent = currentIndex === idx;
          const isPending = currentIndex < idx;

          return (
            <React.Fragment key={stage.key}>
              <div
                onClick={() => onSelectStage && onSelectStage(stage.key)}
                className={cn(
                  "flex flex-col items-center group cursor-pointer transition-all duration-200",
                  onSelectStage ? "hover:scale-105" : ""
                )}
              >
                <div
                  className={cn(
                    "w-9 h-9 rounded-full flex items-center justify-center font-semibold text-xs transition-all border-2",
                    isPassed &&
                      "bg-emerald-500/20 text-emerald-400 border-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.25)]",
                    isCurrent &&
                      "bg-emerald-600 text-white border-emerald-400 shadow-[0_0_16px_rgba(16,185,129,0.45)] ring-4 ring-emerald-500/20 animate-pulse",
                    isPending &&
                      "bg-slate-800/80 text-slate-500 border-slate-700/80"
                  )}
                >
                  {isPassed ? (
                    <Check className="w-4 h-4 stroke-[2.5]" />
                  ) : isCurrent ? (
                    <Clock className="w-4 h-4" />
                  ) : (
                    <span>{idx + 1}</span>
                  )}
                </div>

                <div className="text-center mt-2">
                  <p
                    className={cn(
                      "text-xs font-semibold whitespace-nowrap",
                      isCurrent && "text-emerald-400 font-bold",
                      isPassed && "text-slate-200",
                      isPending && "text-slate-500"
                    )}
                  >
                    {stage.label}
                  </p>
                  <p className="text-[10px] text-slate-500 hidden md:block max-w-[90px] truncate">
                    {stage.description}
                  </p>
                </div>
              </div>

              {idx < LIFECYCLE_STAGES.length - 1 && (
                <div
                  className={cn(
                    "flex-1 h-0.5 mx-2 rounded-full transition-all duration-300",
                    isPassed ? "bg-emerald-500/60" : "bg-slate-800"
                  )}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
