"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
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
  LogOut,
  FileText,
  History,
  CalendarRange,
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
  const router = useRouter();
  const { user, switchPersona, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [showPersonaMenu, setShowPersonaMenu] = useState(false);

  const navigationSections: NavSection[] = [
    {
      title: "Control Tower",
      items: [
        {
          label: "Executive Dashboard",
          href: "/dashboard",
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
      ],
    },
    {
      title: "Purchase Department",
      items: [
        {
          label: "Purchase Dashboard",
          href: "/purchase",
          icon: ShoppingCart,
          badge: "Module 5",
          badgeVariant: "warning",
        },
        {
          label: "Purchase Orders (PO)",
          href: "/purchase?tab=orders",
          icon: FileText,
        },
        {
          label: "Activity & Audit Logs",
          href: "/purchase?tab=logs",
          icon: History,
        },
      ],
    },
    {
      title: "Production Department",
      items: [
        {
          label: "Planning",
          href: "/production?tab=planning",
          icon: CalendarRange,
          badge: "Module 7",
          badgeVariant: "warning",
        },
        {
          label: "Execution",
          href: "/production?tab=execution",
          icon: Hammer,
          badge: "Live",
          badgeVariant: "default",
        },
      ],
    },
    {
      title: "Quality & Dispatch",
      items: [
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
        "relative flex flex-col h-screen bg-black border-r border-zinc-800 transition-all duration-300 z-30 select-none",
        collapsed ? "w-20" : "w-72"
      )}
    >
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-zinc-800">
        <Link href="/" className="flex items-center gap-3 overflow-hidden">
          <div className="w-9 h-9 rounded-xl bg-zinc-900 border border-zinc-700/80 flex items-center justify-center shadow-md flex-shrink-0 p-1.5">
            <Image src="/logo.png" alt="ForgeCraft CRM" width={24} height={24} className="object-contain rounded-md" priority />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-extrabold text-sm tracking-wider text-zinc-100 uppercase">
                ForgeCraft<span className="text-zinc-400">CRM</span>
              </span>
              <span className="text-[10px] text-zinc-400 tracking-tight font-medium">
                Enterprise Manufacturing
              </span>
            </div>
          )}
        </Link>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 transition-colors"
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
              <h4 className="px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                {sec.title}
              </h4>
            )}
            <div className="space-y-0.5">
              {sec.items.map((item) => {
                const Icon = item.icon;
                let isActive = false;
                if (item.href.includes("?tab=")) {
                  const [base, query] = item.href.split("?");
                  const tabParam = new URLSearchParams(query).get("tab");
                  const currentSearch = typeof window !== "undefined" ? window.location.search : "";
                  const currentTab = new URLSearchParams(currentSearch).get("tab") || "planning";
                  isActive = pathname === base && currentTab === tabParam;
                } else if (item.href === "/dashboard") {
                  isActive = pathname === "/dashboard";
                } else {
                  isActive = pathname.startsWith(item.href);
                }

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all group relative",
                      isActive
                        ? "bg-zinc-900 text-white border border-zinc-700 shadow-sm"
                        : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60 border border-transparent"
                    )}
                  >
                    <Icon
                      className={cn(
                        "w-4 h-4 flex-shrink-0 transition-transform duration-200 group-hover:scale-110",
                        isActive ? "text-emerald-400" : "text-zinc-400"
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
                            : "bg-zinc-800 text-zinc-300 border-zinc-700"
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
      <div className="p-3 border-t border-zinc-800 bg-black relative">
        <div
          onClick={() => setShowPersonaMenu(!showPersonaMenu)}
          className={cn(
            "flex items-center gap-3 p-2 rounded-xl cursor-pointer hover:bg-zinc-900 transition-all border border-zinc-800",
            showPersonaMenu && "ring-2 ring-zinc-600"
          )}
        >
          <div className="w-8 h-8 rounded-lg bg-zinc-900 text-zinc-200 border border-zinc-700 flex items-center justify-center font-bold text-xs flex-shrink-0">
            {user?.first_name?.[0]}
            {user?.last_name?.[0]}
          </div>

          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-zinc-200 truncate">
                {user?.full_name}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                <span className="text-[10px] text-zinc-400 truncate">
                  {user?.roles?.[0]?.display_name || "Operator"}
                </span>
              </div>
            </div>
          )}

          {!collapsed && (
            <UserCheck className="w-4 h-4 text-zinc-400 hover:text-white" />
          )}
        </div>

        {/* Persona Quick-Switch Dropdown */}
        {showPersonaMenu && (
          <div className="absolute bottom-28 left-3 right-3 bg-zinc-900 border border-zinc-700 rounded-2xl p-2 shadow-2xl z-50 animate-in fade-in slide-in-from-bottom-2">
            <div className="px-2 py-1.5 border-b border-zinc-800 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Switch Role Persona
              </span>
              <span className="text-[10px] bg-zinc-800 text-zinc-300 px-1.5 py-0.5 rounded border border-zinc-700">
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
                      ? "bg-zinc-800 text-white font-semibold"
                      : "hover:bg-zinc-800/60 text-zinc-300"
                  )}
                >
                  <span className="text-xs">{p.label}</span>
                  <span
                    className={cn(
                      "text-[10px]",
                      user?.email === p.email ? "text-zinc-400" : "text-zinc-500"
                    )}
                  >
                    {p.user.department_name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Logout Button in Left Bottom */}
        <div className="mt-2.5 pt-2 border-t border-slate-800/80">
          <button
            type="button"
            onClick={() => {
              logout();
              router.push("/login");
            }}
            title={collapsed ? "Logout" : undefined}
            className={cn(
              "w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:text-white hover:bg-rose-600/20 border border-rose-500/20 hover:border-rose-500/50 transition-all group shadow-sm",
              collapsed && "justify-center px-1.5"
            )}
          >
            <LogOut className="w-4 h-4 text-rose-400 group-hover:scale-110 group-hover:text-rose-300 transition-transform flex-shrink-0" />
            {!collapsed && <span>Logout Account</span>}
          </button>
        </div>
      </div>
    </aside>
  );
}
