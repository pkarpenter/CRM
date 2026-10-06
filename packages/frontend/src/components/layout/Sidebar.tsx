"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuth, DEMO_PERSONAS } from "@/context/AuthContext";
import {
  LayoutDashboard,
  ShoppingCart,
  Users,
  Compass,
  Layers,
  Boxes,
  Truck,
  Hammer,
  CheckCircle2,
  PackageCheck,
  CheckSquare,
  Database,
  Settings,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  UserCheck,
  Building2,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  badge?: string | number;
  badgeVariant?: "default" | "warning" | "danger" | "success";
}

interface NavSection {
  title: string;
  items: NavItem[];
}

export function Sidebar() {
  const pathname = usePathname();
  const { user, switchPersona } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [showPersonaMenu, setShowPersonaMenu] = useState(false);

  const navigationSections: NavSection[] = [
    {
      title: "Control Tower",
      items: [
        {
          label: "Executive Dashboard",
          href: "/",
          icon: LayoutDashboard,
        },
      ],
    },
    {
      title: "Commercial & Orders",
      items: [
        {
          label: "Sales Orders",
          href: "/sales-orders",
          icon: ShoppingCart,
          badge: 24,
        },
        {
          label: "Customer Registry",
          href: "/customers",
          icon: Users,
        },
      ],
    },
    {
      title: "Engineering & Stores",
      items: [
        {
          label: "Design & Drawings",
          href: "/design",
          icon: Compass,
        },
        {
          label: "BOM & Estimation",
          href: "/bom",
          icon: Layers,
          badge: "4 alert",
          badgeVariant: "warning",
        },
        {
          label: "Inventory / Stores",
          href: "/inventory",
          icon: Boxes,
          badge: "Low stock",
          badgeVariant: "danger",
        },
        {
          label: "Procurement / PO",
          href: "/purchase",
          icon: Truck,
        },
      ],
    },
    {
      title: "Manufacturing & QC",
      items: [
        {
          label: "Shopfloor Production",
          href: "/production",
          icon: Hammer,
          badge: 8,
          badgeVariant: "default",
        },
        {
          label: "Quality Control (QC)",
          href: "/qc",
          icon: CheckCircle2,
        },
        {
          label: "Dispatch & Logistics",
          href: "/dispatch",
          icon: PackageCheck,
        },
        {
          label: "Department Tasks",
          href: "/tasks",
          icon: CheckSquare,
          badge: 3,
        },
      ],
    },
    {
      title: "Governance",
      items: [
        {
          label: "Master Data",
          href: "/masters",
          icon: Database,
        },
        {
          label: "Settings & System",
          href: "/settings",
          icon: Settings,
        },
      ],
    },
  ];

  return (
    <aside
      className={cn(
        "relative flex flex-col h-screen bg-slate-950 border-r border-slate-800/80 transition-all duration-300 z-30 select-none",
        collapsed ? "w-20" : "w-72"
      )}
    >
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-800/80">
        <Link href="/" className="flex items-center gap-3 overflow-hidden">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 flex items-center justify-center shadow-[0_0_15px_rgba(99,102,241,0.4)] flex-shrink-0">
            <Building2 className="w-5 h-5 text-white stroke-[2.5]" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-extrabold text-sm tracking-wider text-slate-100 uppercase">
                ForgeCraft<span className="text-indigo-400">CRM</span>
              </span>
              <span className="text-[10px] text-slate-400 tracking-tight font-medium">
                Enterprise Manufacturing
              </span>
            </div>
          )}
        </Link>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 transition-colors"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Nav List */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {navigationSections.map((sec) => (
          <div key={sec.title} className="space-y-1">
            {!collapsed && (
              <h4 className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {sec.title}
              </h4>
            )}
            <div className="space-y-0.5">
              {sec.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all group relative",
                      isActive
                        ? "bg-indigo-600/15 text-indigo-400 border border-indigo-500/30 shadow-[0_0_12px_rgba(99,102,241,0.15)]"
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent"
                    )}
                  >
                    <Icon
                      className={cn(
                        "w-4 h-4 flex-shrink-0 transition-transform duration-200 group-hover:scale-110",
                        isActive ? "text-indigo-400" : "text-slate-400"
                      )}
                    />
                    {!collapsed && (
                      <span className="flex-1 truncate">{item.label}</span>
                    )}

                    {!collapsed && item.badge && (
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] font-semibold border",
                          item.badgeVariant === "danger"
                            ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                            : item.badgeVariant === "warning"
                            ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                            : "bg-slate-800 text-slate-300 border-slate-700"
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* User Persona & Role Selector */}
      <div className="p-3 border-t border-slate-800/80 bg-slate-950/80 relative">
        <div
          onClick={() => setShowPersonaMenu(!showPersonaMenu)}
          className={cn(
            "flex items-center gap-3 p-2 rounded-xl cursor-pointer hover:bg-slate-900/90 transition-all border border-slate-800/60",
            showPersonaMenu && "ring-2 ring-indigo-500/40"
          )}
        >
          <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 flex items-center justify-center font-bold text-xs flex-shrink-0">
            {user?.first_name?.[0]}
            {user?.last_name?.[0]}
          </div>

          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-slate-200 truncate">
                {user?.full_name}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                <span className="text-[10px] text-slate-400 truncate">
                  {user?.roles?.[0]?.display_name || "Operator"}
                </span>
              </div>
            </div>
          )}

          {!collapsed && (
            <UserCheck className="w-4 h-4 text-slate-400 hover:text-indigo-400" />
          )}
        </div>

        {/* Persona Quick-Switch Dropdown */}
        {showPersonaMenu && (
          <div className="absolute bottom-16 left-3 right-3 bg-slate-900 border border-slate-700 rounded-2xl p-2 shadow-2xl z-50 animate-in fade-in slide-in-from-bottom-2">
            <div className="px-2 py-1.5 border-b border-slate-800 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Switch Role Persona
              </span>
              <span className="text-[10px] bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 rounded">
                Instant Mock
              </span>
            </div>
            <div className="max-h-60 overflow-y-auto mt-1 space-y-1">
              {DEMO_PERSONAS.map((p) => (
                <button
                  key={p.role}
                  onClick={() => {
                    switchPersona(p);
                    setShowPersonaMenu(false);
                  }}
                  className={cn(
                    "w-full text-left px-2.5 py-2 rounded-xl text-xs flex flex-col transition-colors",
                    user?.email === p.email
                      ? "bg-indigo-600 text-white font-semibold"
                      : "hover:bg-slate-800 text-slate-300"
                  )}
                >
                  <span className="text-xs">{p.label}</span>
                  <span
                    className={cn(
                      "text-[10px]",
                      user?.email === p.email ? "text-indigo-200" : "text-slate-500"
                    )}
                  >
                    {p.user.department_name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
