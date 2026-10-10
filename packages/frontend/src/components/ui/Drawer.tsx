"use client";

import React, { useEffect } from "react";
import { cn } from "@/lib/utils";
import { X, LucideIcon } from "lucide-react";

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  icon?: LucideIcon;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl";
}

export function Drawer({
  isOpen,
  onClose,
  title,
  description,
  icon: Icon,
  children,
  footer,
  maxWidth = "xl",
}: DrawerProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const maxWidthStyles = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
    "2xl": "max-w-2xl",
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Blurred Pitch-Black Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10 pointer-events-none">
        {/* Right-Side Slide-Over Container */}
        <div
          className={cn(
            "w-screen bg-black border-l border-zinc-800 shadow-[0_0_50px_rgba(0,0,0,0.9)] flex flex-col pointer-events-auto h-full animate-in slide-in-from-right duration-300 ease-out",
            maxWidthStyles[maxWidth]
          )}
        >
          {/* Header with Title and Prominent Cross Button */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur-md">
            <div className="flex items-center gap-3 min-w-0 pr-3">
              {Icon && (
                <div className="w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-100 flex items-center justify-center flex-shrink-0 shadow-inner">
                  <Icon className="w-5 h-5 text-emerald-400" />
                </div>
              )}
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-white tracking-tight truncate">
                  {title}
                </h2>
                {description && (
                  <p className="text-xs text-zinc-400 mt-0.5 truncate">{description}</p>
                )}
              </div>
            </div>

            {/* Dedicated Cross Button */}
            <button
              type="button"
              onClick={onClose}
              className="p-2.5 rounded-xl text-zinc-400 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 transition-all flex-shrink-0 group shadow-sm hover:scale-105 active:scale-95"
              title="Close panel (Esc)"
              aria-label="Close"
            >
              <X className="w-4 h-4 stroke-[2.5] group-hover:rotate-90 transition-transform duration-200" />
            </button>
          </div>

          {/* Scrollable Form Body */}
          <div className="flex-1 overflow-y-auto px-6 py-5 bg-black">{children}</div>

          {/* Sticky Bottom Actions */}
          {footer && (
            <div className="p-4 px-6 border-t border-zinc-800 bg-zinc-950/95 flex items-center justify-end gap-3 backdrop-blur-md">
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
