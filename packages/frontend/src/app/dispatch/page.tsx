"use client";

import React, { useState } from "react";
import {
  PackageCheck,
  Truck,
  CheckCircle,
  Plus,
  Boxes,
  MapPin,
  Calendar,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Dispatch } from "@/types";

export default function DispatchPage() {
  const [dispatches, setDispatches] = useState<Dispatch[]>([
    {
      id: "disp-01",
      dispatch_number: "DSP-2026-0038",
      sales_order_id: "so-100",
      sales_order_number: "SO-2026-0038",
      status: "DELIVERED",
      total_packages: 4,
      transporter_name: "BlueDart Express Freight",
      vehicle_number: "KA-01-MJ-9912",
      tracking_number: "BLD-8829910",
      received_by: "Rohan Gupta, Apex Engineering Ltd",
      dispatched_at: "2026-10-01T08:00:00Z",
      delivered_at: "2026-10-03T14:30:00Z",
      created_at: "2026-09-30T10:00:00Z",
    },
    {
      id: "disp-02",
      dispatch_number: "DSP-2026-0041",
      sales_order_id: "so-101",
      sales_order_number: "SO-2026-0042",
      status: "PACKED",
      total_packages: 2,
      transporter_name: "SafeExpress Heavy Logistics",
      created_at: "2026-10-05T09:00:00Z",
    },
  ]);

  const [shipModalOpen, setShipModalOpen] = useState(false);
  const [activeDispatch, setActiveDispatch] = useState<Dispatch | null>(null);
  const [vehicleNo, setVehicleNo] = useState("MH-12-TX-4402");
  const [transporter, setTransporter] = useState("SafeExpress Heavy Logistics");
  const [trackingNo, setTrackingNo] = useState("SFX-900214");

  const handleShip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDispatch) return;
    setDispatches(
      dispatches.map((d) =>
        d.id === activeDispatch.id
          ? {
              ...d,
              status: "DISPATCHED",
              vehicle_number: vehicleNo,
              transporter_name: transporter,
              tracking_number: trackingNo,
              dispatched_at: new Date().toISOString(),
            }
          : d
      )
    );
    setShipModalOpen(false);
  };

  const handleDeliver = (id: string) => {
    setDispatches(
      dispatches.map((d) =>
        d.id === id
          ? {
              ...d,
              status: "DELIVERED",
              delivered_at: new Date().toISOString(),
              received_by: "Consignee Site Engineer",
            }
          : d
      )
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-100 flex items-center gap-2">
            <PackageCheck className="w-6 h-6 text-blue-400" />
            Packaging, Shipping & Logistics
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Dispatch packing slips, transport waybills, vehicle registration tracking, and delivery receipts.
          </p>
        </div>
      </div>

      {/* Dispatches List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {dispatches.map((d) => (
          <div
            key={d.id}
            className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4 hover:border-slate-700 transition-all"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="font-mono text-xs font-bold text-blue-400">
                {d.dispatch_number}
              </span>
              <StatusBadge status={d.status} />
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-mono font-semibold text-indigo-400">
                {d.sales_order_number}
              </span>
              <h3 className="text-sm font-bold text-slate-100">
                Consignment: {d.total_packages || 1} Heavy Wooden Crates
              </h3>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs space-y-1.5">
              <div className="flex items-center justify-between text-slate-400">
                <span>Transporter:</span>
                <span className="font-medium text-slate-200">
                  {d.transporter_name || "Unassigned"}
                </span>
              </div>
              {d.vehicle_number && (
                <div className="flex items-center justify-between text-slate-400">
                  <span>Vehicle Registration:</span>
                  <span className="font-mono font-bold text-slate-200">
                    {d.vehicle_number}
                  </span>
                </div>
              )}
              {d.tracking_number && (
                <div className="flex items-center justify-between text-slate-400">
                  <span>Tracking / Waybill:</span>
                  <span className="font-mono text-indigo-400">
                    {d.tracking_number}
                  </span>
                </div>
              )}
              {d.received_by && (
                <div className="flex items-center justify-between text-slate-400 pt-1 border-t border-slate-800">
                  <span>Received By:</span>
                  <span className="font-medium text-emerald-400">
                    {d.received_by}
                  </span>
                </div>
              )}
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              {d.status === "PACKED" && (
                <button
                  onClick={() => {
                    setActiveDispatch(d);
                    setShipModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition-colors flex items-center gap-1.5 shadow-md shadow-blue-600/30"
                >
                  <Truck className="w-3.5 h-3.5" /> Handover to Carrier
                </button>
              )}

              {d.status === "DISPATCHED" && (
                <button
                  onClick={() => handleDeliver(d.id)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors flex items-center gap-1.5 shadow-md shadow-emerald-600/30"
                >
                  <CheckCircle className="w-3.5 h-3.5" /> Confirm Consignee Delivery
                </button>
              )}

              {d.status === "DELIVERED" && (
                <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                  ✓ Order Lifecycle Completed
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Ship Modal */}
      <Modal
        isOpen={shipModalOpen}
        onClose={() => setShipModalOpen(false)}
        title="Assign Logistics Carrier & Vehicle"
        description="Records departure timestamp, carrier airway bill, and vehicle registration."
      >
        <form onSubmit={handleShip} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Transporter / Carrier
            </label>
            <input
              type="text"
              required
              value={transporter}
              onChange={(e) => setTransporter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Vehicle Number
              </label>
              <input
                type="text"
                required
                value={vehicleNo}
                onChange={(e) => setVehicleNo(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Waybill / Docket Number
              </label>
              <input
                type="text"
                required
                value={trackingNo}
                onChange={(e) => setTrackingNo(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShipModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-lg shadow-blue-600/30"
            >
              Confirm Carrier Dispatch
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
