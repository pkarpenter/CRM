"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search, ShoppingCart, Users, Layers, Compass, ArrowRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import api from "@/lib/api";
import { MOCK_SALES_ORDERS, MOCK_CUSTOMERS } from "@/lib/mockData";

interface SearchResultItem {
  id: string;
  type: "order" | "customer" | "drawing" | "material";
  title: string;
  subtitle: string;
  href: string;
}

export function GlobalSearchModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      setResults([]);
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.get(`/search?q=${encodeURIComponent(query)}`);
        if (res.data?.data) {
          const mapped: SearchResultItem[] = [];
          res.data.data.sales_orders?.forEach((so: any) =>
            mapped.push({
              id: so.id,
              type: "order",
              title: `${so.order_number} — ${so.title}`,
              subtitle: `Status: ${so.status} | Customer: ${so.customer_name || ""}`,
              href: `/sales-orders/${so.id}`,
            })
          );
          res.data.data.customers?.forEach((c: any) =>
            mapped.push({
              id: c.id,
              type: "customer",
              title: c.company_name,
              subtitle: `${c.code} — ${c.city || ""}`,
              href: `/customers`,
            })
          );
          setResults(mapped);
          setLoading(false);
          return;
        }
      } catch {
        // Fallback to local mock search
        const q = query.toLowerCase();
        const fallbackResults: SearchResultItem[] = [];

        MOCK_SALES_ORDERS.filter(
          (o) =>
            o.order_number.toLowerCase().includes(q) ||
            o.title.toLowerCase().includes(q)
        ).forEach((o) => {
          fallbackResults.push({
            id: o.id,
            type: "order",
            title: `${o.order_number} — ${o.title}`,
            subtitle: `Status: ${o.status} | Value: $${o.total_amount.toLocaleString()}`,
            href: `/sales-orders/${o.id}`,
          });
        });

        MOCK_CUSTOMERS.filter((c) =>
          c.company_name.toLowerCase().includes(q)
        ).forEach((c) => {
          fallbackResults.push({
            id: c.id,
            type: "customer",
            title: c.company_name,
            subtitle: `${c.code} • ${c.city}, ${c.state}`,
            href: `/customers`,
          });
        });

        setResults(fallbackResults);
      }
      setLoading(false);
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  if (!isOpen) return null;

  const getIcon = (type: string) => {
    switch (type) {
      case "order":
        return <ShoppingCart className="w-4 h-4 text-indigo-400" />;
      case "customer":
        return <Users className="w-4 h-4 text-emerald-400" />;
      case "drawing":
        return <Compass className="w-4 h-4 text-violet-400" />;
      default:
        return <Layers className="w-4 h-4 text-amber-400" />;
    }
  };

  const handleSelect = (href: string) => {
    router.push(href);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Search Input */}
        <div className="flex items-center px-4 py-3.5 border-b border-slate-800 gap-3 bg-slate-950/40">
          <Search className="w-5 h-5 text-indigo-400 flex-shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search orders, drawings, customers, BOMs... (e.g. SO-2026, Apex, Flange)"
            className="flex-1 bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
          />
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results Body */}
        <div className="max-h-96 overflow-y-auto p-2">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-500">Searching records...</div>
          ) : results.length > 0 ? (
            <div className="space-y-1">
              {results.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleSelect(item.href)}
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-800/90 cursor-pointer group transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-slate-800 border border-slate-700/80">
                      {getIcon(item.type)}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-200 group-hover:text-indigo-400 transition-colors">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{item.subtitle}</p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-indigo-400 transition-colors group-hover:translate-x-1" />
                </div>
              ))}
            </div>
          ) : query ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No matching records found for "{query}"
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-slate-500">
              Type keywords to instantly search orders, customer records, drawing blueprints, or inventory batches.
            </div>
          )}
        </div>

        {/* Shortcut Footer */}
        <div className="px-4 py-2 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between text-[11px] text-slate-500">
          <span>Navigation: Use arrow keys or click</span>
          <span className="font-mono bg-slate-800 px-1.5 py-0.5 rounded text-slate-400">ESC to close</span>
        </div>
      </div>
    </div>
  );
}
