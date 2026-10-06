"use client";

import React from "react";
import Link from "next/link";
import { X, CheckCheck, AlertTriangle, CheckCircle, Info, Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { MOCK_NOTIFICATIONS } from "@/lib/mockData";
import { Notification } from "@/types";

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notifications?: Notification[];
  onMarkAllRead?: () => void;
}

export function NotificationDrawer({
  isOpen,
  onClose,
  notifications = MOCK_NOTIFICATIONS,
  onMarkAllRead,
}: NotificationDrawerProps) {
  if (!isOpen) return null;

  const getIcon = (type: string) => {
    switch (type) {
      case "CRITICAL":
      case "WARNING":
        return <AlertTriangle className="w-4 h-4 text-amber-400" />;
      case "SUCCESS":
        return <CheckCircle className="w-4 h-4 text-emerald-400" />;
      case "INFO":
      default:
        return <Info className="w-4 h-4 text-blue-400" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-slate-900 border-l border-slate-800 shadow-2xl flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-indigo-400" />
              <h3 className="text-sm font-bold text-slate-100">
                Manufacturing Activity & Alerts
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onMarkAllRead}
                className="text-[11px] text-slate-400 hover:text-indigo-400 flex items-center gap-1 transition-colors"
                title="Mark all as read"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark read
              </button>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {notifications.length > 0 ? (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={cn(
                    "p-3 rounded-xl border transition-all",
                    n.is_read
                      ? "bg-slate-950/40 border-slate-800/80 opacity-75"
                      : "bg-slate-800/60 border-slate-700/80 shadow-sm"
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div className="p-1.5 rounded-lg bg-slate-800 border border-slate-700 mt-0.5">
                      {getIcon(n.notification_type)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-semibold text-slate-200">
                          {n.title}
                        </h4>
                        <span className="text-[10px] text-slate-500">
                          {n.created_at}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                        {n.message}
                      </p>
                      {n.link_url && (
                        <Link
                          href={n.link_url}
                          onClick={onClose}
                          className="inline-block mt-2 text-[11px] font-semibold text-indigo-400 hover:text-indigo-300 underline"
                        >
                          View Details →
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-12 text-center text-xs text-slate-500">
                No active notifications or alerts.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
