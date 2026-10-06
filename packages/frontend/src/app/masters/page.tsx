"use client";

import React, { useState } from "react";
import {
  Database,
  Plus,
  Boxes,
  Scale,
  Truck,
  Layers,
  Search,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";

export default function MastersPage() {
  const [activeTab, setActiveTab] = useState<"MATERIALS" | "UNITS" | "SUPPLIERS">("MATERIALS");

  const [materials, setMaterials] = useState([
    { code: "PL-SA516-25", name: "Steel Plate SA516 Gr 70 (25mm)", unit: "TONS", category: "Raw Plate", minStock: 5.0 },
    { code: "FL-ANSI-150-12", name: "ANSI 150# 12-inch WNRF Flange", unit: "NOS", category: "Forgings", minStock: 4.0 },
    { code: "WLD-E7018-40", name: "E7018 Welding Electrodes 4.0mm", unit: "KG", category: "Consumables", minStock: 100.0 },
    { code: "TB-SS316-19", name: "SS316 Seamless Tube 19.05 x 2.11mm", unit: "MTR", category: "Tubes", minStock: 150.0 },
  ]);

  const [units] = useState([
    { name: "NOS", description: "Numbers / Pieces" },
    { name: "TONS", description: "Metric Tonnes" },
    { name: "KG", description: "Kilograms" },
    { name: "MTR", description: "Meters" },
    { name: "SET", description: "Assembly Sets" },
  ]);

  const [suppliers] = useState([
    { code: "SUP-TATA", name: "Tata Steel Tubes Division", city: "Jamshedpur", rating: "A+" },
    { code: "SUP-JINDAL", name: "Jindal Stainless Plates", city: "Hisar", rating: "A" },
    { code: "SUP-ESAB", name: "ESAB India Welding Systems", city: "Chennai", rating: "A+" },
  ]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-100 flex items-center gap-2">
            <Database className="w-6 h-6 text-indigo-400" />
            Master Data & Catalog Registry
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Global material definitions, engineering units of measurement, and approved supplier catalogs.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
          {(["MATERIALS", "UNITS", "SUPPLIERS"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === tab
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Materials View */}
      {activeTab === "MATERIALS" && (
        <div className="rounded-2xl bg-slate-900/60 border border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/40 text-slate-400 uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Material Code</th>
                  <th className="py-3 px-4">Item Name / Spec</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Unit</th>
                  <th className="py-3 px-4 text-right">Min Stock Threshold</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-200">
                {materials.map((m) => (
                  <tr key={m.code} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-400">
                      {m.code}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-300">
                      {m.name}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">{m.category}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-400">{m.unit}</td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-300">
                      {m.minStock} {m.unit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Units View */}
      {activeTab === "UNITS" && (
        <div className="rounded-2xl bg-slate-900/60 border border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/40 text-slate-400 uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Unit Symbol</th>
                  <th className="py-3 px-4">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-200">
                {units.map((u) => (
                  <tr key={u.name} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-amber-400">
                      {u.name}
                    </td>
                    <td className="py-3.5 px-4 text-slate-300">{u.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Suppliers View */}
      {activeTab === "SUPPLIERS" && (
        <div className="rounded-2xl bg-slate-900/60 border border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/40 text-slate-400 uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Supplier Code</th>
                  <th className="py-3 px-4">Company Name</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4 text-right">Vendor Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-200">
                {suppliers.map((s) => (
                  <tr key={s.code} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                      {s.code}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-300">
                      {s.name}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">{s.city}</td>
                    <td className="py-3.5 px-4 text-right font-bold text-emerald-400">
                      {s.rating}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
