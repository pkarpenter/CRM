"use client";

import React from "react";
import { Edit3, ShoppingCart, Lock } from "lucide-react";
import { Drawer } from "@/components/ui/Drawer";
import { Drawing, DrawingStatus } from "@/types";

interface EditDrawingDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDrawing: Drawing | null;
  formData: {
    sales_order_id: string;
    sales_order_number: string;
    drawing_number: string;
    title: string;
    description: string;
    customer_name: string;
    product_description: string;
    quantity: number;
    assigned_to: string;
    design_start_date: string;
    target_completion_date: string;
    actual_completion_date: string;
    current_revision: string;
    status: DrawingStatus;
  };
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  availableSalesOrders: any[];
  handleSalesOrderSelect: (soId: string) => void;
  handleEditSubmit: (e: React.FormEvent) => void;
  drawingStatuses: DrawingStatus[];
}

export function EditDrawingDrawer({
  isOpen,
  onClose,
  selectedDrawing,
  formData,
  setFormData,
  availableSalesOrders,
  handleSalesOrderSelect,
  handleEditSubmit,
  drawingStatuses,
}: EditDrawingDrawerProps) {
  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={`Edit Drawing: ${selectedDrawing?.drawing_number}`}
      description="Update specifications, linked order, assigned engineer, and completion dates."
      icon={Edit3}
      maxWidth="2xl"
    >
      <form onSubmit={handleEditSubmit} className="space-y-5">
        {/* Sales Order Selection */}
        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
          <label className="text-xs font-bold text-blue-400 block uppercase tracking-wider flex items-center gap-1.5">
            <ShoppingCart className="w-3.5 h-3.5" />
            Linked Sales Order
          </label>
          <select
            value={formData.sales_order_id}
            onChange={(e) => handleSalesOrderSelect(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
          >
            <option value="">-- Standalone (No Sales Order Linked) --</option>
            {availableSalesOrders.map((so) => (
              <option key={so.id} value={so.id}>
                {so.order_number} — {so.customer_name || so.customer?.company_name || "Customer"}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Drawing Number *
            </label>
            <input
              type="text"
              required
              value={formData.drawing_number}
              onChange={(e) => setFormData({ ...formData, drawing_number: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Current Revision *
            </label>
            <input
              type="text"
              required
              value={formData.current_revision}
              onChange={(e) => setFormData({ ...formData, current_revision: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-violet-500"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-300 block mb-1">
            Drawing Title *
          </label>
          <input
            type="text"
            required
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Customer Name
            </label>
            <input
              type="text"
              value={formData.customer_name}
              onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Quantity
            </label>
            <input
              type="number"
              min={1}
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) || 1 })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-300 block mb-1">
            Product Description
          </label>
          <textarea
            rows={2}
            value={formData.product_description}
            onChange={(e) => setFormData({ ...formData, product_description: e.target.value })}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Design Assigned To
            </label>
            <input
              type="text"
              value={formData.assigned_to}
              onChange={(e) => setFormData({ ...formData, assigned_to: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Drawing Status
            </label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as DrawingStatus })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
            >
              {drawingStatuses.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Dates Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                <Lock className="w-3 h-3 text-amber-400" />
                <span>Start Date (Fixed)</span>
              </label>
              <span className="text-[10px] text-amber-400">Locked</span>
            </div>
            <input
              type="date"
              disabled
              readOnly
              value={formData.design_start_date}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-400 opacity-70 cursor-not-allowed"
            />
            <p className="text-[10px] text-slate-500 mt-1">Initial creation date is permanent.</p>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-400 block mb-1">
              Target Completion Date
            </label>
            <input
              type="date"
              value={formData.target_completion_date}
              onChange={(e) => setFormData({ ...formData, target_completion_date: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-400 block mb-1">
              Actual Completion Date
            </label>
            <input
              type="date"
              value={formData.actual_completion_date}
              onChange={(e) => setFormData({ ...formData, actual_completion_date: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="pt-6 border-t border-slate-800 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs shadow-lg shadow-violet-600/30"
          >
            Save Changes
          </button>
        </div>
      </form>
    </Drawer>
  );
}
