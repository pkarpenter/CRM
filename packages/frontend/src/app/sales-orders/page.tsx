"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  Plus,
  Search,
  Filter,
  ArrowUpDown,
  Download,
  Calendar,
  Building,
} from "lucide-react";
import { StatusBadge, PriorityBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { MOCK_SALES_ORDERS, MOCK_CUSTOMERS } from "@/lib/mockData";
import { formatCurrency, formatDate } from "@/lib/utils";
import { SalesOrder, OrderStatus, Priority } from "@/types";

export default function SalesOrdersPage() {
  const [orders, setOrders] = useState<SalesOrder[]>(MOCK_SALES_ORDERS);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // New order form state
  const [newTitle, setNewTitle] = useState("");
  const [newCustomerId, setNewCustomerId] = useState(MOCK_CUSTOMERS[0].id);
  const [newPriority, setNewPriority] = useState<Priority>("HIGH");
  const [newQty, setNewQty] = useState(1);
  const [newPrice, setNewPrice] = useState(50000);
  const [newDeliveryDays, setNewDeliveryDays] = useState(30);

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const customer = MOCK_CUSTOMERS.find((c) => c.id === newCustomerId);
    const now = new Date();
    const delivery = new Date();
    delivery.setDate(now.getDate() + newDeliveryDays);

    const newOrder: SalesOrder = {
      id: `so-${Date.now()}`,
      order_number: `SO-2026-00${orders.length + 43}`,
      customer_id: newCustomerId,
      customer_name: customer?.company_name || "New Customer",
      title: newTitle,
      status: "DRAFT",
      priority: newPriority,
      current_stage: "Drafting",
      total_amount: newQty * newPrice,
      quantity: newQty,
      original_delivery_date: delivery.toISOString(),
      current_delivery_date: delivery.toISOString(),
      revision_count: 0,
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
      items: [
        {
          id: `item-${Date.now()}`,
          sales_order_id: `so-${Date.now()}`,
          item_number: 1,
          description: newTitle,
          quantity: newQty,
          unit_price: newPrice,
          total_price: newQty * newPrice,
          unit: "SET",
        },
      ],
    };

    setOrders([newOrder, ...orders]);
    setIsCreateOpen(false);
    setNewTitle("");
  };

  const filteredOrders = orders.filter((o) => {
    const matchesSearch =
      o.order_number.toLowerCase().includes(search.toLowerCase()) ||
      o.title.toLowerCase().includes(search.toLowerCase()) ||
      o.customer_name?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === "ALL" || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-100 flex items-center gap-2">
            <ShoppingCart className="w-6 h-6 text-indigo-400" />
            Sales Orders Repository
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Contracted manufacturing orders, technical drawings tracking, and delivery commitments.
          </p>
        </div>

        <button
          onClick={() => setIsCreateOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-all shadow-[0_0_20px_rgba(99,102,241,0.3)] hover:scale-[1.02]"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          Create New Order
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by SO number, project, customer..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-2 sm:pb-0">
          {["ALL", "DRAFT", "CONFIRMED", "IN_PLANNING", "IN_PRODUCTION", "COMPLETED"].map(
            (st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  statusFilter === st
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-800/80 text-slate-400 hover:text-slate-200"
                }`}
              >
                {st.replace(/_/g, " ")}
              </button>
            )
          )}
        </div>
      </div>

      {/* Orders Table */}
      <div className="rounded-2xl bg-slate-900/60 border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/40 text-slate-400 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">SO Number</th>
                <th className="py-3 px-4">Customer Name</th>
                <th className="py-3 px-4">Equipment Description</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Qty</th>
                <th className="py-3 px-4">Delivery Date</th>
                <th className="py-3 px-4 text-right">Total Amount</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-200">
              {filteredOrders.length > 0 ? (
                filteredOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-400">
                      <Link
                        href={`/sales-orders/${order.id}`}
                        className="hover:underline"
                      >
                        {order.order_number}
                      </Link>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-300">
                      {order.customer_name}
                    </td>
                    <td className="py-3.5 px-4 max-w-[240px] truncate text-slate-300">
                      {order.title}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="py-3.5 px-4">
                      <PriorityBadge priority={order.priority} />
                    </td>
                    <td className="py-3.5 px-4 font-semibold">{order.quantity}</td>
                    <td className="py-3.5 px-4 text-slate-400 whitespace-nowrap">
                      {formatDate(order.original_delivery_date)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-slate-100">
                      {formatCurrency(order.total_amount)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        href={`/sales-orders/${order.id}`}
                        className="inline-block px-3 py-1 rounded-lg bg-slate-800 hover:bg-indigo-600 text-slate-300 hover:text-white font-medium transition-colors"
                      >
                        Open Journey
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={9}
                    className="py-12 text-center text-xs text-slate-500"
                  >
                    No orders match your filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Order Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Book New Sales Order"
        description="Initialize order contract, schedule delivery milestone, and automatically trigger Design tasks."
      >
        <form onSubmit={handleCreateOrder} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Customer Account
            </label>
            <select
              value={newCustomerId}
              onChange={(e) => setNewCustomerId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              {MOCK_CUSTOMERS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.company_name} ({c.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Order Title / Machine Spec
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. 10,000L Reactor with Dimple Jacket"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Priority
              </label>
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as Priority)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="URGENT">URGENT</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Target Days to Delivery
              </label>
              <input
                type="number"
                min={5}
                value={newDeliveryDays}
                onChange={(e) => setNewDeliveryDays(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Quantity
              </label>
              <input
                type="number"
                min={1}
                value={newQty}
                onChange={(e) => setNewQty(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Unit Price (USD)
              </label>
              <input
                type="number"
                min={100}
                value={newPrice}
                onChange={(e) => setNewPrice(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors shadow-lg shadow-indigo-600/30"
            >
              Confirm & Book Order
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
