"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  AlertTriangle,
  Clock,
  DollarSign,
  Layers,
  Boxes,
  ArrowUpRight,
  Plus,
  Play,
  ShieldCheck,
  Truck,
  Activity,
  CheckCircle2,
  Filter,
} from "lucide-react";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge, PriorityBadge } from "@/components/ui/Badge";
import { MOCK_CONTROL_TOWER, MOCK_SALES_ORDERS, MOCK_TASKS } from "@/lib/mockData";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function DashboardPage() {
  const [filterPriority, setFilterPriority] = useState<string>("ALL");

  const filteredOrders =
    filterPriority === "ALL"
      ? MOCK_SALES_ORDERS
      : MOCK_SALES_ORDERS.filter((o) => o.priority === filterPriority);

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Page Title & Quick Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-100">
              Executive Control Tower
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              Live Operations
            </span>
          </div>
          <p className="text-xs md:text-sm text-slate-400 mt-1">
            Real-time shopfloor metrics, lifecycle bottleneck radar, and SLA milestone surveillance.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <Link
            href="/sales-orders?create=true"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-all shadow-[0_0_20px_rgba(99,102,241,0.35)] hover:scale-[1.02]"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            New Sales Order
          </Link>
          <Link
            href="/bom"
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-200 font-medium text-xs transition-colors"
          >
            <Layers className="w-4 h-4 text-amber-400" />
            BOM Store Check
          </Link>
          <Link
            href="/qc"
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-200 font-medium text-xs transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Inspection Log
          </Link>
        </div>
      </div>

      {/* KPI Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Active Sales Orders"
          value={MOCK_CONTROL_TOWER.total_active_orders}
          subtitle="Orders currently in fabrication lifecycle"
          icon={ShoppingCart}
          trend={{ value: "+12.4%", isPositive: true }}
          colorScheme="indigo"
        />
        <StatCard
          title="Active Pipeline Value"
          value={formatCurrency(MOCK_CONTROL_TOWER.pipeline_value)}
          subtitle="Total committed revenue in shopfloor"
          icon={DollarSign}
          trend={{ value: "+8.1%", isPositive: true }}
          colorScheme="emerald"
        />
        <StatCard
          title="SLA Risk & Bottlenecks"
          value={MOCK_CONTROL_TOWER.critical_delayed_orders}
          subtitle="Orders exceeding department SLA allowed days"
          icon={AlertTriangle}
          trend={{ value: "-2 orders", isPositive: true }}
          colorScheme="rose"
        />
        <StatCard
          title="Material Shortages"
          value={MOCK_CONTROL_TOWER.shortage_bom_count}
          subtitle="BOM lines pending stores inward receipt"
          icon={Boxes}
          colorScheme="amber"
        />
      </div>

      {/* Middle Grid: Department Workload & Urgent Operations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Department Workload Distribution */}
        <div className="lg:col-span-1 p-6 rounded-2xl bg-slate-900/60 border border-slate-800/80 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <Activity className="w-4 h-4 text-indigo-400" />
                Department Queue Load
              </h3>
              <span className="text-[11px] text-slate-500">Real-time</span>
            </div>
            <div className="mt-5 space-y-4">
              {Object.entries(MOCK_CONTROL_TOWER.department_workload).map(
                ([dept, count]) => {
                  const percentage = Math.min(Math.round((count / 10) * 100), 100);
                  return (
                    <div key={dept} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-medium">
                        <span className="text-slate-300">{dept}</span>
                        <span className="text-slate-400">{count} Active Jobs</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-500 transition-all duration-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs">
            <span className="text-slate-400">Total Factory Capacity</span>
            <span className="font-bold text-emerald-400">76% Utilized</span>
          </div>
        </div>

        {/* Priority Department Tasks with SLA Countdown */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-slate-900/60 border border-slate-800/80 flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                Critical Department Tasks
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Tasks with strict SLA allowed turnaround days
              </p>
            </div>
            <Link
              href="/tasks"
              className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
            >
              All Tasks ({MOCK_TASKS.length}) <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="mt-4 space-y-3 flex-1 overflow-y-auto">
            {MOCK_TASKS.map((task) => (
              <div
                key={task.id}
                className="p-4 rounded-xl bg-slate-950/50 border border-slate-800 hover:border-slate-700 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-indigo-400">
                      {task.sales_order_number}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium">
                      {task.task_type} • {task.stage}
                    </span>
                    <PriorityBadge priority={task.priority} />
                    <StatusBadge status={task.status} />
                  </div>
                  <h4 className="text-xs font-semibold text-slate-200 group-hover:text-indigo-300 transition-colors">
                    {task.title}
                  </h4>
                  {task.hold_reason && (
                    <p className="text-[11px] text-amber-400/90 flex items-center gap-1.5 mt-1 bg-amber-500/10 px-2 py-1 rounded border border-amber-500/20">
                      <AlertTriangle className="w-3 h-3 flex-shrink-0" />
                      Hold Reason: {task.hold_reason}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-4 text-xs sm:self-center">
                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 block">Assignee</span>
                    <span className="font-medium text-slate-300">
                      {task.assigned_to_name}
                    </span>
                  </div>
                  <Link
                    href={`/sales-orders/${task.sales_order_id}`}
                    className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-indigo-600 transition-colors"
                    title="View Sales Order"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Active Orders Lifecycle Tracker Table */}
      <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-indigo-400" />
              Active Manufacturing Sales Orders
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Current progress, contracted delivery schedules, and stage milestone health
            </p>
          </div>

          {/* Priority Filter */}
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            <span className="text-xs text-slate-400">Priority:</span>
            {["ALL", "URGENT", "HIGH", "MEDIUM"].map((p) => (
              <button
                key={p}
                onClick={() => setFilterPriority(p)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  filterPriority === p
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-800 text-slate-400 hover:text-slate-200"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-3">Order Number</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Equipment / Project</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Priority</th>
                <th className="py-3 px-3">Current Stage</th>
                <th className="py-3 px-3">Contract Delivery</th>
                <th className="py-3 px-3 text-right">Order Value</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-200">
              {filteredOrders.map((order) => (
                <tr
                  key={order.id}
                  className="hover:bg-slate-800/40 transition-colors group"
                >
                  <td className="py-3.5 px-3 font-mono font-bold text-indigo-400">
                    <Link
                      href={`/sales-orders/${order.id}`}
                      className="hover:underline flex items-center gap-1"
                    >
                      {order.order_number}
                    </Link>
                  </td>
                  <td className="py-3.5 px-3 font-medium truncate max-w-[180px]">
                    {order.customer_name}
                  </td>
                  <td className="py-3.5 px-3 truncate max-w-[220px] text-slate-300">
                    {order.title}
                  </td>
                  <td className="py-3.5 px-3">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="py-3.5 px-3">
                    <PriorityBadge priority={order.priority} />
                  </td>
                  <td className="py-3.5 px-3 font-medium text-slate-300">
                    {order.current_stage || "DRAFT"}
                  </td>
                  <td className="py-3.5 px-3 whitespace-nowrap text-slate-400">
                    {formatDate(order.original_delivery_date)}
                    {order.revision_count > 0 && (
                      <span className="ml-1 text-[10px] text-amber-400 font-semibold">
                        (Rev {order.revision_count})
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-right font-bold text-slate-100">
                    {formatCurrency(order.total_amount)}
                  </td>
                  <td className="py-3.5 px-3 text-right">
                    <Link
                      href={`/sales-orders/${order.id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-indigo-600 text-slate-300 hover:text-white font-medium text-xs transition-colors"
                    >
                      View Journey →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
