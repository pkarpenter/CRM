"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  AlertTriangle,
  Clock,
  IndianRupee,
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
  Loader2,
} from "lucide-react";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge, PriorityBadge } from "@/components/ui/Badge";
import { MOCK_CONTROL_TOWER } from "@/lib/mockData";
import { formatCurrency, formatDate } from "@/lib/utils";
import api from "@/lib/api";
import { ControlTowerData, SalesOrder, Task } from "@/types";

export default function DashboardPage() {
  const [filterPriority, setFilterPriority] = useState<string>("ALL");
  const [stats, setStats] = useState<ControlTowerData>(MOCK_CONTROL_TOWER);
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;

    async function fetchDashboard() {
      try {
        setLoading(true);
        const [statsRes, ordersRes, tasksRes] = await Promise.allSettled([
          api.get("/dashboard/control-tower"),
          api.get("/sales-orders?page=1&page_size=50"),
          api.get("/tasks?page=1&page_size=20"),
        ]);

        if (!isMounted) return;

        if (statsRes.status === "fulfilled" && statsRes.value?.data?.data) {
          const s = statsRes.value.data.data;
          setStats({
            total_active_orders: s.total_active_orders || 0,
            critical_delayed_orders: s.orders_delayed || 0,
            orders_on_hold: s.on_hold_tasks || 0,
            pipeline_value: s.pipeline_value || 0,
            shortage_bom_count: s.material_shortages_count || 0,
            low_stock_materials_count: s.low_stock_materials_count || 0,
            orders_by_status: (s.orders_by_status || []).reduce(
              (acc: any, cur: any) => {
                acc[cur.status] = cur.count;
                return acc;
              },
              {}
            ),
            orders_by_priority: {},
            department_workload: (s.department_workload || []).reduce(
              (acc: any, cur: any) => {
                acc[cur.department_name] = cur.task_count;
                return acc;
              },
              {}
            ),
          });
        }

        if (ordersRes.status === "fulfilled" && ordersRes.value?.data?.data) {
          const list = ordersRes.value.data.data.items || ordersRes.value.data.data;
          if (Array.isArray(list)) {
            setOrders(
              list.map((o: any) => ({
                id: o.id,
                order_number: o.order_number,
                customer_id: o.customer_id || "",
                customer_name:
                  o.customer?.company_name || o.customer_name || "Unknown",
                title: o.title || "",
                status: o.status || "CONFIRMED",
                priority: o.priority || "MEDIUM",
                current_stage: o.current_stage || o.status || "DRAFT",
                original_delivery_date: o.original_delivery_date || "",
                total_amount: o.total_amount || 0,
                quantity: o.quantity || 1,
                revision_count: o.revision_count || 0,
                created_at: o.created_at || new Date().toISOString(),
                updated_at: o.updated_at || new Date().toISOString(),
              }))
            );
          }
        }

        if (tasksRes.status === "fulfilled" && tasksRes.value?.data?.data) {
          const tList = tasksRes.value.data.data.items || tasksRes.value.data.data;
          if (Array.isArray(tList)) {
            setTasks(
              tList.map((t: any) => ({
                id: t.id,
                title: t.title || "",
                sales_order_id: t.sales_order_id || "",
                sales_order_number:
                  t.sales_order_number || t.sales_order?.order_number || "-",
                task_type: t.task_type || "TASK",
                stage: t.stage || "-",
                priority: t.priority || "MEDIUM",
                status: t.status || "OPEN",
                allowed_days: t.allowed_days || 0,
                created_at: t.created_at || new Date().toISOString(),
                assigned_to_name:
                  t.assigned_to?.full_name || t.assigned_to_name || "Unassigned",
                hold_reason: t.hold_reason,
              }))
            );
          }
        }
      } catch (err) {
        console.error("Dashboard live fetch error:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchDashboard();
    return () => {
      isMounted = false;
    };
  }, []);

  const filteredOrders =
    filterPriority === "ALL"
      ? orders
      : orders.filter((o) => o.priority === filterPriority);

  const deptWorkloadEntries = Object.entries(stats.department_workload || {});

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Page Title & Quick Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              Executive Control Tower
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-zinc-800 text-zinc-300 border border-zinc-700">
              Live Operations
            </span>
            {loading && (
              <span className="flex items-center gap-1.5 text-xs text-zinc-500">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-zinc-400" />
                Syncing...
              </span>
            )}
          </div>
          <p className="text-xs md:text-sm text-zinc-400 mt-1">
            Real-time shopfloor metrics, lifecycle bottleneck radar, and SLA milestone surveillance.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <Link
            href="/sales-orders?create=true"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-100 hover:bg-white text-black font-extrabold text-xs transition-all shadow-md hover:scale-[1.02]"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            New Sales Order
          </Link>
          <Link
            href="/bom"
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-200 font-medium text-xs transition-colors"
          >
            <Layers className="w-4 h-4 text-amber-400" />
            BOM Store Check
          </Link>
          <Link
            href="/qc"
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-200 font-medium text-xs transition-colors"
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
          value={stats.total_active_orders}
          subtitle="Orders currently in fabrication lifecycle"
          icon={ShoppingCart}
          colorScheme="zinc"
        />
        <StatCard
          title="Active Pipeline Value"
          value={formatCurrency(stats.pipeline_value)}
          subtitle="Total committed revenue in shopfloor"
          icon={IndianRupee}
          colorScheme="emerald"
        />
        <StatCard
          title="SLA Risk & Bottlenecks"
          value={stats.critical_delayed_orders}
          subtitle="Orders exceeding department SLA allowed days"
          icon={AlertTriangle}
          colorScheme="rose"
        />
        <StatCard
          title="Material Shortages"
          value={stats.shortage_bom_count}
          subtitle="BOM lines pending stores inward receipt"
          icon={Boxes}
          colorScheme="amber"
        />
      </div>

      {/* Middle Grid: Department Workload & Urgent Operations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Department Workload Distribution */}
        <div className="lg:col-span-1 p-6 rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
              <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-400" />
                Department Queue Load
              </h3>
              <span className="text-[11px] text-zinc-500">Real-time</span>
            </div>
            <div className="mt-5 space-y-4">
              {deptWorkloadEntries.length === 0 || deptWorkloadEntries.every(([_, c]) => c === 0) ? (
                <div className="py-8 text-center text-zinc-500">
                  <CheckCircle2 className="w-6 h-6 text-zinc-700 mx-auto mb-2" />
                  <p className="text-xs font-medium">All queues optimal</p>
                  <p className="text-[11px] text-zinc-600 mt-0.5">0 pending jobs across departments</p>
                </div>
              ) : (
                deptWorkloadEntries.map(([dept, count]) => {
                  const percentage = Math.min(Math.round(((count as number) / 10) * 100), 100);
                  return (
                    <div key={dept} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-medium">
                        <span className="text-zinc-300">{dept}</span>
                        <span className="text-zinc-400">{count} Active Jobs</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-zinc-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-zinc-800 flex items-center justify-between text-xs">
            <span className="text-zinc-400">Total Factory Capacity</span>
            <span className="font-bold text-emerald-400">
              {stats.total_active_orders > 0 ? "76% Utilized" : "Ready / Idle (0% Utilized)"}
            </span>
          </div>
        </div>

        {/* Priority Department Tasks with SLA Countdown */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
            <div>
              <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                Critical Department Tasks
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Tasks with strict SLA allowed turnaround days
              </p>
            </div>
            <Link
              href="/tasks"
              className="text-xs font-semibold text-zinc-300 hover:text-white flex items-center gap-1"
            >
              All Tasks ({tasks.length}) <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="mt-4 space-y-3 flex-1 overflow-y-auto">
            {tasks.length === 0 ? (
              <div className="py-12 text-center text-zinc-500 flex flex-col items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-zinc-700 mb-2" />
                <p className="text-xs font-semibold text-zinc-400">All queues clear</p>
                <p className="text-[11px] text-zinc-600 mt-0.5">No pending SLA tasks or bottlenecks.</p>
              </div>
            ) : (
              tasks.map((task) => (
                <div
                  key={task.id}
                  className="p-4 rounded-xl bg-black border border-zinc-800 hover:border-zinc-700 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-zinc-100">
                        {task.sales_order_number}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 font-medium">
                        {task.task_type} • {task.stage}
                      </span>
                      <PriorityBadge priority={task.priority} />
                      <StatusBadge status={task.status} />
                    </div>
                    <h4 className="text-xs font-semibold text-zinc-200 group-hover:text-white transition-colors">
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
                      <span className="text-[10px] text-zinc-500 block">Assignee</span>
                      <span className="font-medium text-zinc-300">
                        {task.assigned_to_name}
                      </span>
                    </div>
                    <Link
                      href={`/sales-orders/${task.sales_order_id}`}
                      className="p-2 rounded-lg bg-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-700 transition-colors"
                      title="View Sales Order"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Active Orders Lifecycle Tracker Table */}
      <div className="p-6 rounded-2xl bg-zinc-950 border border-zinc-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-800">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-zinc-300" />
              Active Manufacturing Sales Orders
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Current progress, contracted delivery schedules, and stage milestone health
            </p>
          </div>

          {/* Priority Filter */}
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-zinc-500" />
            <span className="text-xs text-zinc-400">Priority:</span>
            {["ALL", "URGENT", "HIGH", "MEDIUM"].map((p) => (
              <button
                key={p}
                onClick={() => setFilterPriority(p)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  filterPriority === p
                    ? "bg-zinc-100 text-black font-extrabold"
                    : "bg-zinc-900 text-zinc-400 hover:text-zinc-200"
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
              <tr className="border-b border-zinc-800 text-zinc-400 uppercase tracking-wider text-[11px]">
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
            <tbody className="divide-y divide-zinc-800/60 text-zinc-200">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-zinc-500">
                    <p className="text-sm font-medium">No sales orders found.</p>
                    <p className="text-xs text-zinc-600 mt-1">
                      Start fresh by creating your first sales order using the button above.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="hover:bg-zinc-900/40 transition-colors group"
                  >
                    <td className="py-3.5 px-3 font-mono font-bold text-zinc-100">
                      <Link
                        href={`/sales-orders/${order.id}`}
                        className="hover:underline hover:text-emerald-400 flex items-center gap-1"
                      >
                        {order.order_number}
                      </Link>
                    </td>
                    <td className="py-3.5 px-3 font-medium truncate max-w-[180px]">
                      {order.customer_name}
                    </td>
                    <td className="py-3.5 px-3 truncate max-w-[220px] text-zinc-300">
                      {order.title}
                    </td>
                    <td className="py-3.5 px-3">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="py-3.5 px-3">
                      <PriorityBadge priority={order.priority} />
                    </td>
                    <td className="py-3.5 px-3 font-medium text-zinc-300">
                      {order.current_stage || "DRAFT"}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap text-zinc-400">
                      {formatDate(order.original_delivery_date)}
                      {order.revision_count > 0 && (
                        <span className="ml-1 text-[10px] text-amber-400 font-semibold">
                          (Rev {order.revision_count})
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-right font-bold text-zinc-100">
                      {formatCurrency(order.total_amount)}
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <Link
                        href={`/sales-orders/${order.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white font-medium text-xs transition-colors border border-zinc-800"
                      >
                        View Journey →
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
