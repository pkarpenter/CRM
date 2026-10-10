"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import Link from "next/link";
import {
  Compass,
  FileText,
  CheckCircle2,
  XCircle,
  Plus,
  ShoppingCart,
  ExternalLink,
  Layers,
  Search,
  Filter,
  Calendar,
  User,
  Clock,
  UploadCloud,
  FileCheck,
  FileCode,
  FileSpreadsheet,
  File,
  Trash2,
  Edit3,
  Eye,
  Download,
  AlertTriangle,
  ChevronRight,
  ChevronDown,
  Sparkles,
  ArrowRight,
  RefreshCw,
  FolderOpen,
  SlidersHorizontal,
  FileBox,
  Table as TableIcon,
  LayoutGrid,
  X,
  Tag,
  ZoomIn,
  ZoomOut,
  Printer,
  Maximize2,
  History,
  Activity,
  MoreVertical,
  Lock,
  AlertCircle,
  Send,
} from "lucide-react";
import { AgGridReact } from "ag-grid-react";
import {
  AllCommunityModule,
  ModuleRegistry,
  ColDef,
  GridReadyEvent,
  themeQuartz,
  colorSchemeDark,
} from "ag-grid-community";
import { StatusBadge, PriorityBadge } from "@/components/ui/Badge";
import { Drawer } from "@/components/ui/Drawer";
import { Modal } from "@/components/ui/Modal";
import { MOCK_DRAWINGS } from "@/lib/mockData";
import {
  Drawing,
  DrawingRevision,
  DesignDocument,
  DrawingStatus,
  DesignDocType,
  DrawingActivityLog,
} from "@/types";
import { useAuth } from "@/context/AuthContext";
import { formatDate, formatDateTime } from "@/lib/utils";
import api from "@/lib/api";

// Register AG Grid Community modules
ModuleRegistry.registerModules([AllCommunityModule]);

// AG Grid Pitch-Black theme configuration
const pitchBlackAgTheme = themeQuartz.withPart(colorSchemeDark).withParams({
  backgroundColor: "#09090b",
  foregroundColor: "#f4f4f5",
  headerBackgroundColor: "#121215",
  headerTextColor: "#a1a1aa",
  borderColor: "#27272a",
  rowBorder: true,
  borderRadius: 12,
  accentColor: "#8b5cf6",
  headerFontSize: 12,
  fontSize: 12,
  rowHeight: 56,
  headerHeight: 44,
});

const DRAWING_STATUSES: DrawingStatus[] = [
  "Pending",
  "Under Preparation",
  "Submitted for Approval",
  "Revision Required",
  "Approved",
];

type DateFilterType = "ALL" | "TODAY" | "THIS_WEEK" | "THIS_MONTH" | "CUSTOM";

// Documentation Categories: ONLY Title & Icon (No descriptions as requested)
const DOC_CATEGORIES: { type: DesignDocType; label: string; icon: any; color: string }[] = [
  {
    type: "GA Drawing",
    label: "GA Drawing",
    icon: Compass,
    color: "text-violet-400 bg-violet-500/10 border-violet-500/30 hover:bg-violet-500/20",
  },
  {
    type: "Fabrication Drawing",
    label: "Fabrication Drawing",
    icon: Layers,
    color: "text-amber-400 bg-amber-500/10 border-amber-500/30 hover:bg-amber-500/20",
  },
  {
    type: "Customer Drawing",
    label: "Customer Drawing",
    icon: ShoppingCart,
    color: "text-blue-400 bg-blue-500/10 border-blue-500/30 hover:bg-blue-500/20",
  },
  {
    type: "Technical Documents",
    label: "Technical Documents",
    icon: FileText,
    color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30 hover:bg-emerald-500/20",
  },
  {
    type: "Revised Drawings",
    label: "Revised Drawings",
    icon: RefreshCw,
    color: "text-rose-400 bg-rose-500/10 border-rose-500/30 hover:bg-rose-500/20",
  },
];

// Calculate elapsed duration string between timestamps
function formatDuration(fromDateStr?: string | null, toDateStr?: string | null): string {
  if (!fromDateStr) return "Just now";
  try {
    const start = new Date(fromDateStr).getTime();
    const end = toDateStr ? new Date(toDateStr).getTime() : Date.now();
    const diffMs = Math.max(0, end - start);

    const minutes = Math.floor(diffMs / (1000 * 60));
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (days > 0) {
      const remainingHours = hours % 24;
      return `${days}d ${remainingHours}h`;
    }
    if (hours > 0) {
      const remainingMins = minutes % 60;
      return `${hours}h ${remainingMins}m`;
    }
    if (minutes > 0) {
      return `${minutes} mins`;
    }
    return "under 1 min";
  } catch {
    return "recent";
  }
}

// Styling helper for status dropdown and badges
function getStatusBadgeStyle(st: string) {
  switch (st) {
    case "Approved":
      return "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:border-emerald-400 shadow-emerald-500/10";
    case "Under Preparation":
      return "bg-violet-500/20 text-violet-300 border-violet-500/40 hover:border-violet-400 shadow-violet-500/10";
    case "Submitted for Approval":
      return "bg-blue-500/20 text-blue-300 border-blue-500/40 hover:border-blue-400 shadow-blue-500/10";
    case "Revision Required":
      return "bg-rose-500/20 text-rose-300 border-rose-500/40 hover:border-rose-400 shadow-rose-500/10";
    default:
      return "bg-amber-500/20 text-amber-300 border-amber-500/40 hover:border-amber-400 shadow-amber-500/10";
  }
}

// Function to generate and trigger real download of a Technical Blueprint PDF/SVG
function downloadTechnicalDocument(doc?: DesignDocument | null, drawing?: Drawing | null) {
  if (!doc) return;
  if (doc.file_url && (doc.file_url.startsWith("blob:") || doc.file_url.startsWith("http") || doc.file_url.startsWith("/"))) {
    const a = document.createElement("a");
    a.href = doc.file_url;
    a.download = doc.file_name || "Technical_Blueprint.pdf";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return;
  }

  // Generate an authentic SVG / HTML printable CAD document blob
  const svgContent = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="1200" height="800" style="background:#09090b; font-family: monospace;">
      <defs>
        <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e1b4b" stroke-width="0.8" opacity="0.4"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="#09090b"/>
      <rect width="100%" height="100%" fill="url(#grid)" />
      
      <!-- Border & Margin -->
      <rect x="20" y="20" width="1160" height="760" fill="none" stroke="#8b5cf6" stroke-width="2"/>
      <rect x="25" y="25" width="1150" height="750" fill="none" stroke="#3b82f6" stroke-width="0.8" opacity="0.6"/>

      <!-- Title Block -->
      <rect x="750" y="620" width="425" height="155" fill="#121215" stroke="#8b5cf6" stroke-width="1.5"/>
      <line x1="750" y1="660" x2="1175" y2="660" stroke="#27272a" stroke-width="1"/>
      <line x1="750" y1="710" x2="1175" y2="710" stroke="#27272a" stroke-width="1"/>
      <line x1="950" y1="620" x2="950" y2="775" stroke="#27272a" stroke-width="1"/>

      <text x="760" y="645" fill="#a1a1aa" font-size="11" font-weight="bold">FORGECRAFT ENGINEERING</text>
      <text x="960" y="645" fill="#8b5cf6" font-size="13" font-weight="bold">${drawing?.drawing_number || "DWG-REF"}</text>

      <text x="760" y="680" fill="#71717a" font-size="9">CLIENT / CUSTOMER:</text>
      <text x="760" y="698" fill="#f4f4f5" font-size="11" font-weight="bold">${drawing?.customer_name || "Apex Engineering Ltd"}</text>

      <text x="960" y="680" fill="#71717a" font-size="9">REVISION / STATUS:</text>
      <text x="960" y="698" fill="#10b981" font-size="12" font-weight="bold">${doc.revision || drawing?.current_revision || "Rev A"} [APPROVED]</text>

      <text x="760" y="730" fill="#71717a" font-size="9">DWG TITLE:</text>
      <text x="760" y="748" fill="#f4f4f5" font-size="11" font-weight="bold">${doc.file_name}</text>

      <text x="960" y="730" fill="#71717a" font-size="9">ENGINEER / DATE:</text>
      <text x="960" y="748" fill="#fbbf24" font-size="10">${drawing?.assigned_to || "Marcus Vance"} • ${new Date().toISOString().split("T")[0]}</text>

      <!-- Technical Orthographic Drawing Schematic -->
      <g stroke="#38bdf8" stroke-width="1.8" fill="none">
        <rect x="120" y="220" width="460" height="200" rx="8" stroke="#38bdf8" stroke-width="2"/>
        <path d="M 120 220 C 60 220, 60 420, 120 420" stroke="#38bdf8" stroke-width="2" fill="#0284c715"/>
        <path d="M 580 220 C 640 220, 640 420, 580 420" stroke="#38bdf8" stroke-width="2" fill="#0284c715"/>
        <line x1="40" y1="320" x2="660" y2="320" stroke="#f43f5e" stroke-dasharray="10,4,2,4" stroke-width="1.2"/>
        <rect x="220" y="160" width="45" height="60" stroke="#a855f7" stroke-width="1.5" fill="#581c8720"/>
        <rect x="210" y="150" width="65" height="10" stroke="#a855f7" stroke-width="1.5"/>
        <text x="215" y="140" fill="#c084fc" font-size="10" stroke="none">N1 (INLET Ø150)</text>

        <rect x="420" y="160" width="45" height="60" stroke="#a855f7" stroke-width="1.5" fill="#581c8720"/>
        <rect x="410" y="150" width="65" height="10" stroke="#a855f7" stroke-width="1.5"/>
        <text x="415" y="140" fill="#c084fc" font-size="10" stroke="none">N2 (OUTLET Ø150)</text>

        <rect x="330" y="420" width="35" height="50" stroke="#a855f7" stroke-width="1.5" fill="#581c8720"/>
        <rect x="320" y="470" width="55" height="10" stroke="#a855f7" stroke-width="1.5"/>
        <text x="310" y="500" fill="#c084fc" font-size="10" stroke="none">N3 (DRAIN Ø50)</text>

        <path d="M 180 420 L 160 520 L 260 520 L 240 420 Z" stroke="#10b981" stroke-width="1.5" fill="#064e3b30"/>
        <path d="M 460 420 L 440 520 L 540 520 L 520 420 Z" stroke="#10b981" stroke-width="1.5" fill="#064e3b30"/>
      </g>

      <g stroke="#fbbf24" stroke-width="1" fill="#fbbf24">
        <line x1="120" y1="560" x2="580" y2="560"/>
        <polyline points="130,556 120,560 130,564"/>
        <polyline points="570,556 580,560 570,564"/>
        <text x="310" y="580" fill="#fbbf24" font-size="12" font-weight="bold" stroke="none">L = 4,200 mm (SHELL LENGTH)</text>
      </g>

      <g stroke="#38bdf8" stroke-width="1.8" fill="none">
        <circle cx="950" cy="320" r="100"/>
        <circle cx="950" cy="320" r="88" stroke-dasharray="4,4" stroke="#a855f7"/>
        <line x1="820" y1="320" x2="1080" y2="320" stroke="#f43f5e" stroke-dasharray="8,4,2,4" stroke-width="1"/>
        <line x1="950" y1="190" x2="950" y2="450" stroke="#f43f5e" stroke-dasharray="8,4,2,4" stroke-width="1"/>
        <text x="890" y="475" fill="#a1a1aa" font-size="11" stroke="none">SECTION A-A (FLANGE BOLT PATTERN)</text>
      </g>

      <text x="50" y="60" fill="#a855f7" font-size="13" font-weight="bold">ENGINEERING SPECIFICATIONS & NOTES:</text>
      <text x="50" y="85" fill="#e4e4e7" font-size="10">1. DESIGN CODE: ASME BOILER & PRESSURE VESSEL CODE SEC VIII DIV 1 (LATEST ED.)</text>
      <text x="50" y="105" fill="#e4e4e7" font-size="10">2. MATERIAL OF CONSTRUCTION: SHELL - SA516 GR 70, TUBES - SA249 TP304L, FLANGES - SA105</text>
      <text x="50" y="125" fill="#e4e4e7" font-size="10">3. DESIGN PRESSURE: SHELL SIDE 24.5 BAR(G) / TUBE SIDE 16.0 BAR(G) @ 250°C</text>
    </svg>
  `;

  const blob = new Blob([svgContent], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = doc.file_name ? doc.file_name.replace(/\.[^/.]+$/, "") + "_Blueprint.svg" : "Engineering_Blueprint.svg";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// Function to open raw document / vector CAD blueprint in a new browser tab
function openDocumentInNewTab(doc?: DesignDocument | null, drawing?: Drawing | null) {
  if (!doc) return;
  if (doc.file_url) {
    window.open(doc.file_url, "_blank");
    return;
  }

  const printWindow = window.open("", "_blank");
  if (!printWindow) return;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>${doc.file_name} — ForgeCraft CAD Vault</title>
        <style>
          body { margin: 0; background: #09090b; color: #f4f4f5; font-family: monospace; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; }
          .header { width: 100%; max-width: 1200px; padding: 16px 24px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #27272a; }
          .btn { background: #8b5cf6; color: white; border: none; padding: 8px 16px; border-radius: 8px; cursor: pointer; font-weight: bold; font-family: sans-serif; }
          .btn:hover { background: #7c3aed; }
          svg { width: 100%; max-width: 1200px; height: auto; margin: 20px auto; border-radius: 12px; box-shadow: 0 0 40px rgba(0,0,0,0.8); }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h2 style="margin: 0; color: #a855f7;">${doc.file_name}</h2>
            <p style="margin: 4px 0 0; color: #a1a1aa; font-size: 12px;">Drawing: ${drawing?.drawing_number || "DWG-REF"} • ${doc.doc_type} • ${doc.revision || "Rev A"} • ForgeCraft Engineering</p>
          </div>
          <button class="btn" onclick="window.print()">🖨️ Print Blueprint</button>
        </div>
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="1200" height="800" style="background:#09090b;">
          <defs>
            <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e1b4b" stroke-width="0.8" opacity="0.4"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="#09090b"/>
          <rect width="100%" height="100%" fill="url(#grid)" />
          <rect x="20" y="20" width="1160" height="760" fill="none" stroke="#8b5cf6" stroke-width="2"/>
          
          <rect x="750" y="620" width="425" height="155" fill="#121215" stroke="#8b5cf6" stroke-width="1.5"/>
          <text x="760" y="645" fill="#a1a1aa" font-size="11" font-weight="bold">FORGECRAFT ENGINEERING CAD VAULT</text>
          <text x="960" y="645" fill="#8b5cf6" font-size="13" font-weight="bold">${drawing?.drawing_number || "DWG-REF"}</text>
          <text x="760" y="680" fill="#71717a" font-size="9">CLIENT / CUSTOMER:</text>
          <text x="760" y="698" fill="#f4f4f5" font-size="11" font-weight="bold">${drawing?.customer_name || "Apex Engineering Ltd"}</text>
          <text x="960" y="680" fill="#71717a" font-size="9">REVISION / STATUS:</text>
          <text x="960" y="698" fill="#10b981" font-size="12" font-weight="bold">${doc.revision || drawing?.current_revision || "Rev A"} [APPROVED]</text>
          <text x="760" y="730" fill="#71717a" font-size="9">DWG TITLE:</text>
          <text x="760" y="748" fill="#f4f4f5" font-size="11" font-weight="bold">${doc.file_name}</text>
          <text x="960" y="730" fill="#71717a" font-size="9">ENGINEER / DATE:</text>
          <text x="960" y="748" fill="#fbbf24" font-size="10">${drawing?.assigned_to || "Marcus Vance"} • ${new Date().toISOString().split("T")[0]}</text>

          <g stroke="#38bdf8" stroke-width="1.8" fill="none">
            <rect x="120" y="220" width="460" height="200" rx="8" stroke="#38bdf8" stroke-width="2"/>
            <path d="M 120 220 C 60 220, 60 420, 120 420" stroke="#38bdf8" stroke-width="2" fill="#0284c715"/>
            <path d="M 580 220 C 640 220, 640 420, 580 420" stroke="#38bdf8" stroke-width="2" fill="#0284c715"/>
            <line x1="40" y1="320" x2="660" y2="320" stroke="#f43f5e" stroke-dasharray="10,4,2,4" stroke-width="1.2"/>
            <rect x="220" y="160" width="45" height="60" stroke="#a855f7" stroke-width="1.5" fill="#581c8720"/>
            <rect x="210" y="150" width="65" height="10" stroke="#a855f7" stroke-width="1.5"/>
            <text x="215" y="140" fill="#c084fc" font-size="10" stroke="none">N1 (INLET Ø150)</text>
            <rect x="420" y="160" width="45" height="60" stroke="#a855f7" stroke-width="1.5" fill="#581c8720"/>
            <rect x="410" y="150" width="65" height="10" stroke="#a855f7" stroke-width="1.5"/>
            <text x="415" y="140" fill="#c084fc" font-size="10" stroke="none">N2 (OUTLET Ø150)</text>
            <rect x="330" y="420" width="35" height="50" stroke="#a855f7" stroke-width="1.5" fill="#581c8720"/>
            <rect x="320" y="470" width="55" height="10" stroke="#a855f7" stroke-width="1.5"/>
            <text x="310" y="500" fill="#c084fc" font-size="10" stroke="none">N3 (DRAIN Ø50)</text>
          </g>

          <g stroke="#fbbf24" stroke-width="1" fill="#fbbf24">
            <line x1="120" y1="560" x2="580" y2="560"/>
            <polyline points="130,556 120,560 130,564"/>
            <polyline points="570,556 580,560 570,564"/>
            <text x="310" y="580" fill="#fbbf24" font-size="12" font-weight="bold" stroke="none">L = 4,200 mm (SHELL LENGTH)</text>
          </g>

          <text x="50" y="60" fill="#a855f7" font-size="13" font-weight="bold">ENGINEERING SPECIFICATIONS & NOTES:</text>
          <text x="50" y="85" fill="#e4e4e7" font-size="10">1. DESIGN CODE: ASME BOILER & PRESSURE VESSEL CODE SEC VIII DIV 1</text>
          <text x="50" y="105" fill="#e4e4e7" font-size="10">2. MATERIAL OF CONSTRUCTION: SHELL - SA516 GR 70, TUBES - SA249 TP304L</text>
        </svg>
      </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
}

// Helper to detect client-side mock IDs vs persisted backend UUIDs
const isMockId = (id?: string | null): boolean => {
  if (!id) return true;
  if (/^(dwg-|doc-|rev-|so-|cust-|mock-|log-)/i.test(id)) return true;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  return !isUuid;
};

export default function DesignPage() {
  const { user } = useAuth();
  const [drawings, setDrawings] = useState<Drawing[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("crm_drawings_cache");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch {}
    }
    return MOCK_DRAWINGS;
  });
  const [selectedDrawing, setSelectedDrawing] = useState<Drawing>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("crm_drawings_cache");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed[0];
        }
      } catch {}
    }
    return MOCK_DRAWINGS[0];
  });
  const [salesOrders, setSalesOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [gridApi, setGridApi] = useState<any>(null);

  // Filters state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [dateFilter, setDateFilter] = useState<DateFilterType>("ALL");
  const [customStartDate, setCustomStartDate] = useState<string>("");
  const [customEndDate, setCustomEndDate] = useState<string>("");

  // Views & Drawers state
  const [viewMode, setViewMode] = useState<"table" | "split">("table");
  const [activeInspectorTab, setActiveInspectorTab] = useState<"overview" | "vault" | "revisions" | "logs">("overview");

  const [createDrawerOpen, setCreateDrawerOpen] = useState(false);
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  const [detailsDrawerOpen, setDetailsDrawerOpen] = useState(false);
  const [previewDocModalOpen, setPreviewDocModalOpen] = useState(false);
  const [selectedDocForPreview, setSelectedDocForPreview] = useState<DesignDocument | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteDocModalOpen, setDeleteDocModalOpen] = useState(false);
  const [docToDelete, setDocToDelete] = useState<DesignDocument | null>(null);
  const [uploadDocModalOpen, setUploadDocModalOpen] = useState(false);
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);
  const [newRevisionModalOpen, setNewRevisionModalOpen] = useState(false);
  const [actionMenu, setActionMenu] = useState<{ drawing: Drawing; x: number; y: number } | null>(null);
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [dateTargetValue, setDateTargetValue] = useState("");
  const [dateActualValue, setDateActualValue] = useState("");
  const [dateChangeReason, setDateChangeReason] = useState("");
  const [logsModalOpen, setLogsModalOpen] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    sales_order_id: "",
    sales_order_number: "",
    drawing_number: "",
    title: "",
    description: "",
    customer_name: "",
    product_description: "",
    quantity: 1,
    assigned_to: "",
    design_start_date: "",
    target_completion_date: "",
    actual_completion_date: "",
    current_revision: "Rev A",
    status: "Pending" as DrawingStatus,
  });

  const [docFormData, setDocFormData] = useState({
    doc_type: "GA Drawing" as DesignDocType,
    file_name: "",
    file_url: "",
    file_size: 2400000,
    revision: "Rev A",
    notes: "",
  });

  const [revFormData, setRevFormData] = useState({
    revision_number: "",
    notes: "",
    file_name: "",
  });

  const [reviewAction, setReviewAction] = useState<"APPROVED" | "REVISION_REQUIRED">("APPROVED");
  const [reviewComments, setReviewComments] = useState("");
  const [approvalDateTime, setApprovalDateTime] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch drawings and sales orders from backend
  const loadData = async () => {
    setLoading(true);
    try {
      // 1. Fetch live sales orders
      const soRes = await api.get("/sales-orders?page=1&page_size=100");
      if (soRes.data?.data) {
        setSalesOrders(soRes.data.data);
      }

      // 2. Fetch live drawings
      const dwgRes = await api.get("/design/drawings?page=1&page_size=100");
      if (dwgRes.data?.data && Array.isArray(dwgRes.data.data) && dwgRes.data.data.length > 0) {
        const fetchedDrawings: Drawing[] = dwgRes.data.data.map((d: any) => ({
          ...d,
          current_revision: d.current_revision || "Rev A",
          status: d.status || "Pending",
          documents: d.documents || [],
          revisions: d.revisions || [],
          activity_logs: d.activity_logs || [],
        }));
        setDrawings(fetchedDrawings);
        if (fetchedDrawings.length > 0) {
          setSelectedDrawing(fetchedDrawings[0]);
        }
      } else {
        if (typeof window !== "undefined") {
          const saved = localStorage.getItem("crm_drawings_cache");
          if (saved) {
            try {
              const parsed = JSON.parse(saved);
              if (Array.isArray(parsed) && parsed.length > 0) {
                setDrawings(parsed);
                setSelectedDrawing(parsed[0]);
              }
            } catch {}
          }
        }
      }
    } catch (err) {
      console.warn("Could not load backend data, using local state & mocks:", err);
    } finally {
      setLoading(false);
    }
  };

  // Synchronize drawings changes to localStorage and dispatch update event
  useEffect(() => {
    if (typeof window !== "undefined" && drawings && drawings.length > 0) {
      localStorage.setItem("crm_drawings_cache", JSON.stringify(drawings));
      window.dispatchEvent(new Event("crm_drawings_updated"));
    }
  }, [drawings]);

  useEffect(() => {
    loadData();
  }, []);

  // Helper to map linked sales order
  const getLinkedOrder = (soId?: string, soNum?: string) => {
    if (!soId && !soNum) return null;
    const found = salesOrders.find(
      (o) =>
        (soId && o.id === soId) ||
        (soNum && o.order_number?.toLowerCase() === soNum?.toLowerCase()) ||
        (soId && o.order_number?.toLowerCase() === soId?.toLowerCase())
    );
    if (found) {
      return {
        id: found.id,
        order_number: found.order_number,
        customer_name: found.customer_name || found.customer?.company_name || "Commercial Client",
        customer_contact: found.customer_contact || found.customer?.phone || "—",
        po_number: found.customer_po_number || found.po_number || "—",
        title: found.title || found.product_description || "Commercial Fabrication Project",
        delivery_date: found.required_delivery_date || found.original_delivery_date,
        priority: found.priority || "MEDIUM",
        stage: found.current_stage || found.status || "DESIGN DEPARTMENT (CAD Drafting)",
        quantity: found.quantity || 1,
      };
    }
    return null;
  };

  // Date filter evaluation
  const checkDateMatch = useCallback(
    (dwg: Drawing) => {
      if (dateFilter === "ALL") return true;

      const dates = [
        dwg.design_start_date,
        dwg.target_completion_date,
        dwg.actual_completion_date,
        dwg.created_at,
      ]
        .filter(Boolean)
        .map((d) => new Date(d!))
        .filter((d) => !isNaN(d.getTime()));

      if (dates.length === 0) return true;

      const now = new Date();

      if (dateFilter === "TODAY") {
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
        const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
        return dates.some((d) => d >= start && d <= end);
      }

      if (dateFilter === "THIS_WEEK") {
        const currentDay = now.getDay();
        const diff = (currentDay === 0 ? -6 : 1) - currentDay;
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff, 0, 0, 0);
        const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000 - 1);
        return dates.some((d) => d >= start && d <= end);
      }

      if (dateFilter === "THIS_MONTH") {
        const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
        const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
        return dates.some((d) => d >= start && d <= end);
      }

      if (dateFilter === "CUSTOM") {
        const start = customStartDate ? new Date(`${customStartDate}T00:00:00`) : new Date(0);
        const end = customEndDate ? new Date(`${customEndDate}T23:59:59`) : new Date(8640000000000000);
        return dates.some((d) => d >= start && d <= end);
      }

      return true;
    },
    [dateFilter, customStartDate, customEndDate]
  );

  // Filtered drawings list (Combined Search, Status, and Date Filter)
  const filteredDrawings = useMemo(() => {
    return drawings.filter((d) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        d.drawing_number?.toLowerCase().includes(q) ||
        d.title?.toLowerCase().includes(q) ||
        d.customer_name?.toLowerCase().includes(q) ||
        d.sales_order_number?.toLowerCase().includes(q) ||
        d.product_description?.toLowerCase().includes(q) ||
        d.assigned_to?.toLowerCase().includes(q) ||
        d.status?.toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === "ALL" ||
        d.status?.toLowerCase() === statusFilter.toLowerCase() ||
        d.status?.toLowerCase()?.replace(/\s+/g, "_") === statusFilter.toLowerCase();

      const matchesDate = checkDateMatch(d);

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [drawings, searchQuery, statusFilter, checkDateMatch]);

  // Keep selected drawing in sync
  useEffect(() => {
    if (drawings.length > 0) {
      const current = drawings.find((d) => d.id === selectedDrawing?.id);
      if (current) {
        setSelectedDrawing(current);
      } else if (filteredDrawings.length > 0) {
        setSelectedDrawing(filteredDrawings[0]);
      }
    }
  }, [drawings, filteredDrawings, selectedDrawing?.id]);

  // Quick Status Change with Automatic Duration & Audit Logging
  const handleQuickStatusChange = async (drawingId: string, newStatus: DrawingStatus) => {
    const targetDrawing = drawings.find((d) => d.id === drawingId);
    if (!targetDrawing || targetDrawing.status === newStatus) return;

    // For Approved or Revision Required, always open the review modal to capture exact date, time, approver & reason
    if (newStatus === "Approved" || newStatus === "Revision Required") {
      setSelectedDrawing(targetDrawing);
      setReviewAction(newStatus === "Approved" ? "APPROVED" : "REVISION_REQUIRED");
      const now = new Date();
      const localISO = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      setApprovalDateTime(localISO);
      setReviewComments("");
      setApprovalModalOpen(true);
      return;
    }

    const prevStatus = targetDrawing.status;
    const lastActivity = targetDrawing.activity_logs?.[0];
    const duration = formatDuration(lastActivity?.created_at || targetDrawing.created_at, new Date().toISOString());

    const newLog: DrawingActivityLog = {
      id: `log-${Date.now()}`,
      drawing_id: drawingId,
      action_type: "STATUS_CHANGE",
      description: `Status changed from "${prevStatus}" ➔ "${newStatus}"`,
      previous_value: String(prevStatus),
      new_value: newStatus,
      changed_by: user?.full_name || "Er. Marcus Vance (CAD Lead)",
      duration_from_previous: duration,
      created_at: new Date().toISOString(),
    };

    const updatedDrawing: Drawing = {
      ...targetDrawing,
      status: newStatus,
      activity_logs: [newLog, ...(targetDrawing.activity_logs || [])],
    };

    const updatedList = drawings.map((d) => (d.id === drawingId ? updatedDrawing : d));
    setDrawings(updatedList);
    if (selectedDrawing?.id === drawingId) {
      setSelectedDrawing(updatedDrawing);
    }

    if (!isMockId(drawingId)) {
      try {
        await api.put(`/design/drawings/${drawingId}`, {
          status: newStatus,
          actual_completion_date: updatedDrawing.actual_completion_date,
        });
      } catch (err) {
        console.warn("API quick status update fallback:", err);
      }
    }
  };

  // Open Date & Schedule Update Modal
  const handleOpenDateModal = (drawing: Drawing) => {
    setSelectedDrawing(drawing);
    setDateTargetValue(drawing.target_completion_date ? drawing.target_completion_date.split("T")[0] : "");
    setDateActualValue(drawing.actual_completion_date ? drawing.actual_completion_date.split("T")[0] : "");
    setDateChangeReason("");
    setDateModalOpen(true);
  };

  // Submit Date & Schedule Update with Mandatory Audit Logging
  const handleUpdateDatesSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDrawing) return;
    if (!dateChangeReason.trim()) {
      alert("Please provide a reason for updating the schedule dates.");
      return;
    }

    const newTarget = dateTargetValue ? new Date(dateTargetValue).toISOString() : selectedDrawing.target_completion_date;
    const newActual = dateActualValue ? new Date(dateActualValue).toISOString() : "";

    const lastActivity = selectedDrawing.activity_logs?.[0];
    const duration = formatDuration(lastActivity?.created_at || selectedDrawing.created_at, new Date().toISOString());

    const targetChanged = newTarget !== selectedDrawing.target_completion_date;
    const actualChanged = newActual !== (selectedDrawing.actual_completion_date || "");

    let changeDesc = "Schedule dates rescheduled:";
    if (targetChanged) {
      changeDesc += ` Target Date: ${formatDate(selectedDrawing.target_completion_date)} ➔ ${formatDate(newTarget)};`;
    }
    if (actualChanged) {
      changeDesc += ` Actual Date: ${formatDate(selectedDrawing.actual_completion_date) || "None"} ➔ ${formatDate(newActual) || "Cleared"};`;
    }

    const dateLog: DrawingActivityLog = {
      id: `log-${Date.now()}`,
      drawing_id: selectedDrawing.id,
      action_type: "DATE_CHANGED",
      description: changeDesc,
      reason: dateChangeReason.trim(),
      changed_by: user?.full_name || "Admin",
      duration_from_previous: duration,
      created_at: new Date().toISOString(),
    };

    if (!isMockId(selectedDrawing.id)) {
      try {
        await api.put(`/design/drawings/${selectedDrawing.id}`, {
          target_completion_date: newTarget,
          actual_completion_date: newActual || null,
        });
      } catch (err) {
        console.warn("API quick date update fallback:", err);
      }
    }

    const updatedSelected: Drawing = {
      ...selectedDrawing,
      target_completion_date: newTarget,
      actual_completion_date: newActual,
      activity_logs: [dateLog, ...(selectedDrawing.activity_logs || [])],
    };

    const updatedList = drawings.map((d) => (d.id === selectedDrawing.id ? updatedSelected : d));
    setDrawings(updatedList);
    setSelectedDrawing(updatedSelected);
    setDateModalOpen(false);
    setDateChangeReason("");
  };

  // Open Create Side Drawer
  const handleOpenCreate = () => {
    setFormData({
      sales_order_id: "",
      sales_order_number: "",
      drawing_number: `DWG-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}-GA`,
      title: "",
      description: "",
      customer_name: "",
      product_description: "",
      quantity: 1,
      assigned_to: user?.full_name || "Marcus Vance (CAD Lead)",
      design_start_date: new Date().toISOString().split("T")[0],
      target_completion_date: new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0],
      actual_completion_date: "",
      current_revision: "Rev A",
      status: "Pending",
    });
    setCreateDrawerOpen(true);
  };

  // When Sales Order is selected in Create/Edit Form, auto-populate details
  const handleSalesOrderSelect = (soId: string) => {
    const selectedSO = salesOrders.find((o) => o.id === soId);
    if (selectedSO) {
      setFormData((prev) => ({
        ...prev,
        sales_order_id: selectedSO.id,
        sales_order_number: selectedSO.order_number,
        customer_name: selectedSO.customer_name || selectedSO.customer?.company_name || prev.customer_name,
        product_description: selectedSO.product_description || selectedSO.title || prev.product_description,
        title: prev.title || `General Arrangement — ${selectedSO.title || selectedSO.order_number}`,
        quantity: selectedSO.quantity || 1,
        target_completion_date: selectedSO.required_delivery_date
          ? selectedSO.required_delivery_date.split("T")[0]
          : prev.target_completion_date,
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        sales_order_id: "",
        sales_order_number: "",
      }));
    }
  };

  // Submit Create Drawing
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newDrawingPayload = {
      ...formData,
      sales_order_id: isMockId(formData.sales_order_id) ? null : formData.sales_order_id,
      design_start_date: formData.design_start_date ? new Date(formData.design_start_date).toISOString() : null,
      target_completion_date: formData.target_completion_date ? new Date(formData.target_completion_date).toISOString() : null,
      actual_completion_date: formData.actual_completion_date ? new Date(formData.actual_completion_date).toISOString() : null,
    };

    const initialLog: DrawingActivityLog = {
      id: `log-${Date.now()}`,
      drawing_id: `dwg-${Date.now()}`,
      action_type: "DATA_CHANGE",
      description: `Drawing record registered: "${formData.drawing_number}" with initial status "${formData.status}"`,
      new_value: formData.status,
      changed_by: user?.full_name || formData.assigned_to || "Marcus Vance",
      duration_from_previous: "Initial creation",
      created_at: new Date().toISOString(),
    };

    try {
      const res = await api.post("/design/drawings", newDrawingPayload);
      if (res.data?.data) {
        const created: Drawing = {
          ...res.data.data,
          documents: res.data.data.documents || [],
          revisions: res.data.data.revisions || [],
          activity_logs: [initialLog],
        };
        setDrawings([created, ...drawings]);
        setSelectedDrawing(created);
        setCreateDrawerOpen(false);
        return;
      }
    } catch (err) {
      console.warn("API creation fallback to local:", err);
    }

    // Local fallback
    const localNew: Drawing = {
      id: `dwg-${Date.now()}`,
      sales_order_id: formData.sales_order_id,
      sales_order_number: formData.sales_order_number,
      drawing_number: formData.drawing_number,
      title: formData.title || `Drawing ${formData.drawing_number}`,
      description: formData.description,
      customer_name: formData.customer_name,
      product_description: formData.product_description,
      quantity: Number(formData.quantity) || 1,
      assigned_to: formData.assigned_to,
      design_start_date: formData.design_start_date,
      target_completion_date: formData.target_completion_date,
      actual_completion_date: formData.actual_completion_date,
      current_revision: formData.current_revision || "Rev A",
      current_revision_number: 1,
      status: formData.status,
      created_at: new Date().toISOString(),
      revisions: [
        {
          id: `rev-${Date.now()}`,
          drawing_id: `dwg-${Date.now()}`,
          revision_number: formData.current_revision || "Rev A",
          status: formData.status,
          comments: "Initial design blueprint registered",
          uploaded_by: formData.assigned_to,
          uploaded_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
        },
      ],
      documents: [],
      activity_logs: [initialLog],
    };
    setDrawings([localNew, ...drawings]);
    setSelectedDrawing(localNew);
    setCreateDrawerOpen(false);
  };

  // Open Edit Side Drawer
  const handleOpenEdit = (dwg: Drawing) => {
    setSelectedDrawing(dwg);
    setFormData({
      sales_order_id: dwg.sales_order_id || "",
      sales_order_number: dwg.sales_order_number || "",
      drawing_number: dwg.drawing_number,
      title: dwg.title,
      description: dwg.description || "",
      customer_name: dwg.customer_name || "",
      product_description: dwg.product_description || "",
      quantity: dwg.quantity || 1,
      assigned_to: dwg.assigned_to || "",
      design_start_date: dwg.design_start_date ? dwg.design_start_date.split("T")[0] : "",
      target_completion_date: dwg.target_completion_date ? dwg.target_completion_date.split("T")[0] : "",
      actual_completion_date: dwg.actual_completion_date ? dwg.actual_completion_date.split("T")[0] : "",
      current_revision: dwg.current_revision || "Rev A",
      status: (dwg.status as DrawingStatus) || "Pending",
    });
    setEditDrawerOpen(true);
  };

  // Submit Edit Drawing with Activity Logging
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const updatePayload = {
      ...formData,
      sales_order_id: isMockId(formData.sales_order_id) ? null : formData.sales_order_id,
      design_start_date: selectedDrawing.design_start_date, // Start date is permanent and cannot be modified
      target_completion_date: formData.target_completion_date ? new Date(formData.target_completion_date).toISOString() : null,
      actual_completion_date: formData.actual_completion_date ? new Date(formData.actual_completion_date).toISOString() : null,
    };

    const lastActivity = selectedDrawing.activity_logs?.[0];
    const duration = formatDuration(lastActivity?.created_at || selectedDrawing.created_at, new Date().toISOString());

    const editLog: DrawingActivityLog = {
      id: `log-${Date.now()}`,
      drawing_id: selectedDrawing.id,
      action_type: "DATA_CHANGE",
      description: `Drawing specifications and completion dates modified`,
      changed_by: user?.full_name || formData.assigned_to || "Marcus Vance",
      duration_from_previous: duration,
      created_at: new Date().toISOString(),
    };

    if (!isMockId(selectedDrawing.id)) {
      try {
        const res = await api.put(`/design/drawings/${selectedDrawing.id}`, updatePayload);
        if (res.data?.data) {
          const updatedDwg: Drawing = {
            ...res.data.data,
            documents: selectedDrawing.documents || [],
            revisions: res.data.data.revisions || selectedDrawing.revisions,
            activity_logs: [editLog, ...(selectedDrawing.activity_logs || [])],
          };
          const updatedList = drawings.map((d) => (d.id === selectedDrawing.id ? updatedDwg : d));
          setDrawings(updatedList);
          setSelectedDrawing(updatedDwg);
          setEditDrawerOpen(false);
          return;
        }
      } catch (err) {
        console.warn("API edit fallback to local:", err);
      }
    }

    // Local fallback
    const updated: Drawing = {
      ...selectedDrawing,
      ...formData,
      quantity: Number(formData.quantity) || 1,
      activity_logs: [editLog, ...(selectedDrawing.activity_logs || [])],
    };
    const updatedList = drawings.map((d) => (d.id === selectedDrawing.id ? updated : d));
    setDrawings(updatedList);
    setSelectedDrawing(updated);
    setEditDrawerOpen(false);
  };

  // Delete Drawing
  const handleDeleteSubmit = async () => {
    if (!isMockId(selectedDrawing.id)) {
      try {
        await api.delete(`/design/drawings/${selectedDrawing.id}`);
      } catch (err) {
        console.warn("API delete fallback to local:", err);
      }
    }
    const filtered = drawings.filter((d) => d.id !== selectedDrawing.id);
    setDrawings(filtered);
    if (filtered.length > 0) {
      setSelectedDrawing(filtered[0]);
    }
    setDeleteModalOpen(false);
    setDetailsDrawerOpen(false);
  };

  // Open Document Upload Modal
  const handleOpenDocUpload = (category?: DesignDocType) => {
    setDocFormData({
      doc_type: category || "GA Drawing",
      file_name: "",
      file_url: "",
      file_size: 2500000,
      revision: selectedDrawing?.current_revision || "Rev A",
      notes: "",
    });
    setUploadDocModalOpen(true);
  };

  // Handle Document Preview
  const handleOpenDocPreview = (doc: DesignDocument) => {
    setSelectedDocForPreview(doc);
    setPreviewDocModalOpen(true);
  };

  // Handle File Input Select in Document Upload Modal
  const handleFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const objectUrl = URL.createObjectURL(file);
      setDocFormData((prev) => ({
        ...prev,
        file_name: file.name,
        file_size: file.size,
        file_url: objectUrl,
      }));
    }
  };

  // Submit Document Upload with Activity Logging
  const handleDocUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docFormData.file_name) {
      return;
    }

    const payload = {
      doc_type: docFormData.doc_type,
      file_name: docFormData.file_name,
      file_size: docFormData.file_size,
      revision: docFormData.revision,
      notes: docFormData.notes,
      uploaded_by: user?.full_name || "Design Department",
    };

    const lastActivity = selectedDrawing.activity_logs?.[0];
    const duration = formatDuration(lastActivity?.created_at || selectedDrawing.created_at, new Date().toISOString());

    const docLog: DrawingActivityLog = {
      id: `log-${Date.now()}`,
      drawing_id: selectedDrawing.id,
      action_type: "DOC_UPLOAD",
      description: `Uploaded ${docFormData.doc_type}: "${docFormData.file_name}" (${docFormData.revision})`,
      changed_by: user?.full_name || "Marcus Vance",
      duration_from_previous: duration,
      created_at: new Date().toISOString(),
    };

    if (!isMockId(selectedDrawing.id)) {
      try {
        const res = await api.post(`/design/drawings/${selectedDrawing.id}/documents`, payload);
        if (res.data?.data) {
          const newDoc: DesignDocument = {
            ...res.data.data,
            file_url: docFormData.file_url || res.data.data.file_url,
          };
          const updatedSelected: Drawing = {
            ...selectedDrawing,
            documents: [newDoc, ...(selectedDrawing.documents || [])],
            activity_logs: [docLog, ...(selectedDrawing.activity_logs || [])],
          };
          const updatedList = drawings.map((d) => (d.id === selectedDrawing.id ? updatedSelected : d));
          setDrawings(updatedList);
          setSelectedDrawing(updatedSelected);
          setUploadDocModalOpen(false);
          return;
        }
      } catch (err) {
        console.warn("API doc upload fallback to local:", err);
      }
    }

    // Local fallback
    const newDoc: DesignDocument = {
      id: `doc-${Date.now()}`,
      drawing_id: selectedDrawing.id,
      doc_type: docFormData.doc_type,
      file_name: docFormData.file_name,
      file_url: docFormData.file_url,
      file_size: docFormData.file_size,
      revision: docFormData.revision,
      notes: docFormData.notes,
      uploaded_by: user?.full_name || "Design Specialist",
      uploaded_at: new Date().toISOString(),
    };
    const updatedSelected: Drawing = {
      ...selectedDrawing,
      documents: [newDoc, ...(selectedDrawing.documents || [])],
      activity_logs: [docLog, ...(selectedDrawing.activity_logs || [])],
    };
    const updatedList = drawings.map((d) => (d.id === selectedDrawing.id ? updatedSelected : d));
    setDrawings(updatedList);
    setSelectedDrawing(updatedSelected);
    setUploadDocModalOpen(false);
  };

  // Open Delete Document Confirmation Modal
  const promptDeleteDoc = (doc: DesignDocument) => {
    setDocToDelete(doc);
    setDeleteDocModalOpen(true);
  };

  // Confirm Delete Uploaded Document from Vault
  const handleConfirmDeleteDoc = async () => {
    if (!docToDelete) return;
    if (!isMockId(selectedDrawing.id) && !isMockId(docToDelete.id)) {
      try {
        await api.delete(`/design/drawings/${selectedDrawing.id}/documents/${docToDelete.id}`);
      } catch (err) {
        console.warn("API delete doc fallback to local:", err);
      }
    }
    const updatedDocs = (selectedDrawing.documents || []).filter((doc) => doc.id !== docToDelete.id);
    const updatedSelected: Drawing = {
      ...selectedDrawing,
      documents: updatedDocs,
    };
    const updatedList = drawings.map((d) => (d.id === selectedDrawing.id ? updatedSelected : d));
    setDrawings(updatedList);
    setSelectedDrawing(updatedSelected);
    setDeleteDocModalOpen(false);
    setDocToDelete(null);
  };

  // Handle Create Revision with Activity Logging
  const handleCreateRevisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextRev =
      revFormData.revision_number ||
      `Rev ${String.fromCharCode(
        (selectedDrawing.current_revision?.replace(/[^A-Z]/g, "") || "A").charCodeAt(0) + 1
      )}`;

    const payload = {
      revision_number: nextRev,
      notes: revFormData.notes || "New revised drafting clearance",
      file_name: revFormData.file_name || `${selectedDrawing.drawing_number}_${nextRev.replace(/\s+/g, "")}.pdf`,
    };

    const lastActivity = selectedDrawing.activity_logs?.[0];
    const duration = formatDuration(lastActivity?.created_at || selectedDrawing.created_at, new Date().toISOString());

    const revLog: DrawingActivityLog = {
      id: `log-${Date.now()}`,
      drawing_id: selectedDrawing.id,
      action_type: "REVISION_CREATED",
      description: `New revision committed: ${nextRev} ("${revFormData.notes || "Drafting verified"}")`,
      previous_value: selectedDrawing.current_revision,
      new_value: nextRev,
      changed_by: user?.full_name || "Marcus Vance",
      duration_from_previous: duration,
      created_at: new Date().toISOString(),
    };

    if (!isMockId(selectedDrawing.id)) {
      try {
        const res = await api.post(`/design/drawings/${selectedDrawing.id}/revisions`, payload);
        if (res.data?.data) {
          const newRev: DrawingRevision = res.data.data;
          const updatedSelected: Drawing = {
            ...selectedDrawing,
            current_revision: nextRev,
            status: "Under Preparation",
            revisions: [newRev, ...selectedDrawing.revisions],
            activity_logs: [revLog, ...(selectedDrawing.activity_logs || [])],
          };
          const updatedList = drawings.map((d) => (d.id === selectedDrawing.id ? updatedSelected : d));
          setDrawings(updatedList);
          setSelectedDrawing(updatedSelected);
          setNewRevisionModalOpen(false);
          return;
        }
      } catch (err) {
        console.warn("API add revision fallback:", err);
      }
    }

    // Local fallback
    const newRev: DrawingRevision = {
      id: `rev-${Date.now()}`,
      drawing_id: selectedDrawing.id,
      revision_number: nextRev,
      status: "Under Preparation",
      comments: revFormData.notes || "New revision drafted",
      file_name: revFormData.file_name,
      uploaded_by: user?.full_name || "Design Department",
      uploaded_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };
    const updatedSelected: Drawing = {
      ...selectedDrawing,
      current_revision: nextRev,
      status: "Under Preparation",
      revisions: [newRev, ...selectedDrawing.revisions],
      activity_logs: [revLog, ...(selectedDrawing.activity_logs || [])],
    };
    const updatedList = drawings.map((d) => (d.id === selectedDrawing.id ? updatedSelected : d));
    setDrawings(updatedList);
    setSelectedDrawing(updatedSelected);
    setNewRevisionModalOpen(false);
  };

  // Review & Sign-Off Submit with Activity Logging
  const handleReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalStatus: DrawingStatus = reviewAction === "APPROVED" ? "Approved" : "Revision Required";
    const approverName = user?.full_name || "Alexander Wright (Executive Admin)";
    const decisionTime = approvalDateTime ? new Date(approvalDateTime).toISOString() : new Date().toISOString();
    const commentReason = reviewComments.trim() || (reviewAction === "APPROVED" ? "Cleared for fabrication" : "Revision requested by engineering reviewer");

    const lastActivity = selectedDrawing.activity_logs?.[0];
    const duration = formatDuration(lastActivity?.created_at || selectedDrawing.created_at, decisionTime);

    const signoffLog: DrawingActivityLog = {
      id: `log-${Date.now()}`,
      drawing_id: selectedDrawing.id,
      action_type: "SIGN_OFF",
      description: `Formal review decision: ${finalStatus} by ${approverName}`,
      reason: commentReason,
      previous_value: selectedDrawing.status,
      new_value: finalStatus,
      changed_by: approverName,
      duration_from_previous: duration,
      created_at: decisionTime,
    };

    if (selectedDrawing.revisions && selectedDrawing.revisions.length > 0) {
      const latestRevId = selectedDrawing.revisions[0].id;
      if (!isMockId(latestRevId)) {
        try {
          await api.post(`/design/revisions/${latestRevId}/approval`, {
            action: reviewAction,
            comments: commentReason,
          });
        } catch (err) {
          console.warn("API approval error fallback:", err);
        }
      }
    }

    const updatedSelected: Drawing = {
      ...selectedDrawing,
      status: finalStatus,
      approved_by: approverName,
      approved_at: decisionTime,
      approval_reason: commentReason,
      actual_completion_date: finalStatus === "Approved" ? decisionTime : selectedDrawing.actual_completion_date,
      revisions: selectedDrawing.revisions.map((r, idx) =>
        idx === 0
          ? {
              ...r,
              status: finalStatus,
              comments: commentReason || r.comments,
            }
          : r
      ),
      activity_logs: [signoffLog, ...(selectedDrawing.activity_logs || [])],
    };
    const updatedList = drawings.map((d) => (d.id === selectedDrawing.id ? updatedSelected : d));
    setDrawings(updatedList);
    setSelectedDrawing(updatedSelected);
    setApprovalModalOpen(false);
    setReviewComments("");
  };

  // Format file size
  const formatBytes = (bytes?: number) => {
    if (!bytes) return "—";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Active Linked Sales Order calculation
  const activeLinkedOrder = useMemo(
    () =>
      getLinkedOrder(selectedDrawing?.sales_order_id, selectedDrawing?.sales_order_number) || {
        id: selectedDrawing?.sales_order_id || "so-ref",
        order_number: selectedDrawing?.sales_order_number || selectedDrawing?.sales_order_id || "SO-2026-0042",
        customer_name: selectedDrawing?.customer_name || "Apex Engineering & Heavy Machinery Ltd",
        customer_contact: "—",
        po_number: "PO-APEX-9821",
        title: selectedDrawing?.product_description || selectedDrawing?.title || "Industrial Fabrication",
        delivery_date: selectedDrawing?.target_completion_date || "2026-10-30",
        priority: "HIGH",
        stage: "Design Drafting & Approval",
        quantity: selectedDrawing?.quantity || 1,
      },
    [selectedDrawing, salesOrders]
  );

  // AG-GRID Column Definitions with Interactive Status Dropdown
  const columnDefs = useMemo<ColDef<Drawing>[]>(
    () => [
      {
        headerName: "Drawing # & Revision",
        field: "drawing_number",
        pinned: "left",
        width: 210,
        cellRenderer: (params: any) => {
          const row = params.data as Drawing;
          if (!row) return null;
          return (
            <div className="flex items-center gap-2 h-full py-1">
              <span className="font-mono text-xs font-extrabold text-violet-400">
                {row.drawing_number}
              </span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-violet-950/60 text-violet-300 border border-violet-800/40">
                {row.current_revision || "Rev A"}
              </span>
            </div>
          );
        },
      },
      {
        headerName: "Status",
        field: "status",
        width: 160,
        cellRenderer: (params: any) => {
          const row = params.data as Drawing;
          if (!row) return null;
          const currentStatus = (row.status as DrawingStatus) || "Pending";

          return (
            <div className="flex items-center h-full py-1" onClick={(e) => e.stopPropagation()}>
              <div className="relative w-full">
                <select
                  value={currentStatus}
                  onChange={(e) => handleQuickStatusChange(row.id, e.target.value as DrawingStatus)}
                  className={`w-full appearance-none pl-3 pr-7 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-violet-400 ${getStatusBadgeStyle(
                    currentStatus
                  )}`}
                >
                  {DRAWING_STATUSES.map((st) => (
                    <option key={st} value={st} className="bg-slate-900 text-slate-100 font-medium text-xs">
                      {st}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none opacity-80" />
              </div>
            </div>
          );
        },
      },
      {
        headerName: "Drawing Title & Scope",
        field: "title",
        width: 250,
        cellRenderer: (params: any) => {
          const row = params.data as Drawing;
          if (!row) return null;
          return (
            <div className="flex flex-col justify-center h-full py-1 leading-snug">
              <span className="font-bold text-zinc-100 truncate">{row.title}</span>
              <span className="text-[11px] text-zinc-400 truncate">
                {row.product_description || row.description || "CAD Drawing & Specifications"}
              </span>
            </div>
          );
        },
      },
      {
        headerName: "Sales Order No.",
        field: "sales_order_number",
        width: 150,
        cellRenderer: (params: any) => {
          const row = params.data as Drawing;
          const val = row?.sales_order_number || row?.sales_order_id || "—";
          return (
            <div className="flex items-center gap-1.5 h-full text-blue-400 font-mono font-bold text-xs">
              <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{val}</span>
            </div>
          );
        },
      },
      {
        headerName: "Customer",
        field: "customer_name",
        width: 190,
        cellRenderer: (params: any) => (
          <span className="text-zinc-200 font-medium truncate block py-2">
            {params.value || "Apex Engineering Ltd"}
          </span>
        ),
      },
      {
        headerName: "Qty",
        field: "quantity",
        width: 80,
        cellRenderer: (params: any) => (
          <span className="font-bold text-zinc-100 text-xs py-2 block">
            {params.value || 1}
          </span>
        ),
      },
      {
        headerName: "Assigned Designer",
        field: "assigned_to",
        width: 180,
        cellRenderer: (params: any) => (
          <div className="flex items-center gap-1.5 text-amber-300 text-xs h-full py-1">
            <User className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="truncate">{params.value || "Marcus Vance (CAD Lead)"}</span>
          </div>
        ),
      },
      {
        headerName: "Start Date",
        field: "design_start_date",
        width: 125,
        cellRenderer: (params: any) => (
          <div className="flex items-center gap-1.5 font-mono text-zinc-300 text-xs py-2" title="Start date is locked on creation and cannot be changed">
            <Lock className="w-3 h-3 text-zinc-500 shrink-0" />
            <span>{formatDate(params.value)}</span>
          </div>
        ),
      },
      {
        headerName: "Target Date",
        field: "target_completion_date",
        width: 140,
        cellRenderer: (params: any) => {
          const row = params.data as Drawing;
          return (
            <div
              onClick={(e) => {
                e.stopPropagation();
                if (row) handleOpenDateModal(row);
              }}
              className="group flex items-center gap-1.5 font-mono text-amber-400 font-semibold text-xs py-1 px-2 rounded-lg hover:bg-amber-500/10 border border-transparent hover:border-amber-500/30 cursor-pointer transition-all my-1.5"
              title="Click to reschedule Target Completion Date (Requires reason)"
            >
              <Calendar className="w-3.5 h-3.5 text-amber-500/80 group-hover:text-amber-400 shrink-0" />
              <span>{formatDate(params.value)}</span>
              <Edit3 className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 text-amber-400 ml-auto" />
            </div>
          );
        },
      },
      {
        headerName: "Actual Date",
        field: "actual_completion_date",
        width: 140,
        cellRenderer: (params: any) => {
          const row = params.data as Drawing;
          return (
            <div
              onClick={(e) => {
                e.stopPropagation();
                if (row) handleOpenDateModal(row);
              }}
              className="group flex items-center gap-1.5 font-mono text-emerald-400 font-semibold text-xs py-1 px-2 rounded-lg hover:bg-emerald-500/10 border border-transparent hover:border-emerald-500/30 cursor-pointer transition-all my-1.5"
              title="Click to update Actual Completion Date (Requires reason)"
            >
              <Clock className="w-3.5 h-3.5 text-emerald-500/80 group-hover:text-emerald-400 shrink-0" />
              <span>{formatDate(params.value) || "In Progress"}</span>
              <Edit3 className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 text-emerald-400 ml-auto" />
            </div>
          );
        },
      },
      {
        headerName: "Approved Date & Time",
        field: "approved_at",
        width: 200,
        cellRenderer: (params: any) => {
          const row = params.data as Drawing;
          if (!row) return null;

          if (row.status === "Approved") {
            const dateStr = formatDateTime(row.approved_at || row.actual_completion_date);
            return (
              <div
                className="group flex flex-col justify-center h-full py-1 leading-tight cursor-pointer"
                title={`Approved by ${row.approved_by || "Executive Admin"} on ${dateStr}\nReason: "${row.approval_reason || "Cleared for fabrication"}"\n(Click to view complete change logs)`}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedDrawing(row);
                  setLogsModalOpen(true);
                }}
              >
                <div className="flex items-center gap-1.5 text-emerald-400 font-mono text-[11px] font-bold group-hover:underline">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{dateStr}</span>
                </div>
                <div className="text-[10px] text-zinc-400 truncate pl-5">
                  by {row.approved_by?.split("(")[0]?.trim() || "Admin"}
                </div>
              </div>
            );
          }

          if (row.status === "Revision Required") {
            const dateStr = formatDateTime(row.approved_at || row.created_at);
            return (
              <div
                className="group flex flex-col justify-center h-full py-1 leading-tight cursor-pointer"
                title={`Revision Requested • Reason: "${row.approval_reason || "Revision needed"}"\n(Click to view complete change logs)`}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedDrawing(row);
                  setLogsModalOpen(true);
                }}
              >
                <div className="flex items-center gap-1.5 text-rose-400 font-mono text-[11px] font-bold group-hover:underline">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span>{dateStr}</span>
                </div>
                <div className="text-[10px] text-rose-300/80 truncate pl-5">
                  {row.approval_reason ? `Rejected: ${row.approval_reason}` : "Revision required"}
                </div>
              </div>
            );
          }

          return (
            <div className="flex items-center gap-1.5 text-zinc-500 text-xs italic h-full py-1">
              <Clock className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
              <span>Pending Review</span>
            </div>
          );
        },
      },
      {
        headerName: "Vault Files",
        width: 110,
        cellRenderer: (params: any) => {
          const row = params.data as Drawing;
          const count = (row?.documents || []).length;
          return (
            <div className="flex items-center gap-1.5 text-xs text-zinc-300 h-full py-1">
              <FolderOpen className="w-3.5 h-3.5 text-violet-400 shrink-0" />
              <span className="font-mono font-semibold">{count} files</span>
            </div>
          );
        },
      },
      {
        headerName: "Actions",
        pinned: "right",
        width: 85,
        cellRenderer: (params: any) => {
          const row = params.data as Drawing;
          if (!row) return null;
          return (
            <div className="flex items-center justify-center h-full py-1">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  const rect = e.currentTarget.getBoundingClientRect();
                  setActionMenu({
                    drawing: row,
                    x: rect.right,
                    y: rect.bottom,
                  });
                }}
                className="p-1.5 rounded-xl bg-zinc-900 hover:bg-violet-950/70 text-zinc-300 hover:text-violet-300 border border-zinc-800 hover:border-violet-500/50 transition-all shadow-sm flex items-center justify-center cursor-pointer"
                title="Drawing Options (View, Edit, Dates, Upload, Logs, Delete)"
              >
                <MoreVertical className="w-4 h-4 text-violet-400" />
              </button>
            </div>
          );
        },
      },
    ],
    [drawings]
  );

  const defaultColDef = useMemo<ColDef>(
    () => ({
      sortable: true,
      filter: true,
      resizable: true,
    }),
    []
  );

  const onGridReady = (params: GridReadyEvent) => {
    setGridApi(params.api);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-12">
      {/* ─── Top Header & Primary Action ──────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-900/60 p-6 rounded-2xl border border-slate-800/80 backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-violet-600/20 border border-violet-500/40 text-violet-400 shadow-inner">
              <Compass className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-white flex items-center gap-2">
                Engineering CAD & Technical Drawings
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Complete design tracking: Sales Order link, Customer specifications, Drawing revisions & multi-category technical vault.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setViewMode(viewMode === "table" ? "split" : "table")}
            className="px-3.5 py-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold border border-slate-700/80 flex items-center gap-1.5 transition-all shadow-sm"
          >
            {viewMode === "table" ? (
              <>
                <LayoutGrid className="w-4 h-4 text-violet-400" />
                <span>Switch to Split View</span>
              </>
            ) : (
              <>
                <TableIcon className="w-4 h-4 text-violet-400" />
                <span>Switch to AG-Grid Table</span>
              </>
            )}
          </button>

          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-violet-600/30 transition-all transform hover:-translate-y-0.5 active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            New Design / Drawing
          </button>
        </div>
      </div>

      {/* ─── Search, Date Filters & Status Filters Bar ────────────────────── */}
      <div className="space-y-3 bg-slate-900/50 p-4 rounded-2xl border border-slate-800/80 shadow-md">
        {/* Row 1: Search & Date Range Filters */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Quick Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Drawing #, SO #, Customer, Designer..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Date Filter Buttons: Today, This Week, This Month, Range */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-violet-400" />
              Date Filter:
            </span>

            {(
              [
                { key: "ALL", label: "All Dates" },
                { key: "TODAY", label: "Today" },
                { key: "THIS_WEEK", label: "This Week" },
                { key: "THIS_MONTH", label: "This Month" },
                { key: "CUSTOM", label: "Custom Range" },
              ] as const
            ).map((df) => (
              <button
                key={df.key}
                type="button"
                onClick={() => setDateFilter(df.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  dateFilter === df.key
                    ? "bg-violet-600 text-white shadow-md shadow-violet-600/30"
                    : "bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800"
                }`}
              >
                {df.label}
              </button>
            ))}
          </div>
        </div>

        {/* Row 2: Custom Date Range Pickers (Visible only when 'CUSTOM' selected) */}
        {dateFilter === "CUSTOM" && (
          <div className="flex flex-wrap items-center gap-3 p-3 bg-slate-950/80 rounded-xl border border-violet-500/30 animate-in fade-in duration-200">
            <span className="text-xs font-semibold text-violet-300">Select Date Range:</span>
            <div className="flex items-center gap-2">
              <label className="text-[11px] text-slate-400">From:</label>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-[11px] text-slate-400">To:</label>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
              />
            </div>
            {(customStartDate || customEndDate) && (
              <button
                type="button"
                onClick={() => {
                  setCustomStartDate("");
                  setCustomEndDate("");
                }}
                className="text-[11px] text-rose-400 hover:text-rose-300 underline ml-2"
              >
                Clear Range
              </button>
            )}
          </div>
        )}

        {/* Row 3: Status Quick Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800/60">
          <button
            onClick={() => setStatusFilter("ALL")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              statusFilter === "ALL"
                ? "bg-violet-600 text-white shadow-md shadow-violet-600/20"
                : "bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800"
            }`}
          >
            All Drawings ({drawings.length})
          </button>
          {DRAWING_STATUSES.map((st) => {
            const count = drawings.filter(
              (d) =>
                d.status?.toLowerCase() === st.toLowerCase() ||
                d.status?.toLowerCase()?.replace(/\s+/g, "_") === st.toLowerCase()
            ).length;
            const isSelected = statusFilter.toLowerCase() === st.toLowerCase();
            return (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  isSelected
                    ? "bg-violet-600 text-white shadow-md shadow-violet-600/20"
                    : "bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800"
                }`}
              >
                <span>{st}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    isSelected ? "bg-white/20 text-white" : "bg-slate-800 text-slate-400"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── Main Content View: AG-Grid Table View or Split Canvas View ───── */}
      {viewMode === "table" ? (
        /* AG-Grid Enterprise Data Table */
        <div className="rounded-2xl bg-zinc-950 border border-zinc-800/90 overflow-hidden shadow-2xl p-4">
          <div className="h-[580px] w-full">
            <AgGridReact
              theme={pitchBlackAgTheme}
              rowData={filteredDrawings}
              columnDefs={columnDefs}
              defaultColDef={defaultColDef}
              pagination={true}
              paginationPageSize={10}
              paginationPageSizeSelector={[10, 20, 50]}
              onGridReady={onGridReady}
              onRowClicked={(event) => {
                if (event.data) {
                  setSelectedDrawing(event.data);
                  setDetailsDrawerOpen(true);
                }
              }}
              rowSelection="single"
              animateRows={true}
            />
          </div>
        </div>
      ) : (
        /* Interactive Split Canvas View */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Drawings List */}
          <div className="lg:col-span-4 space-y-3">
            <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300 flex items-center gap-2">
                <Compass className="w-4 h-4 text-violet-400" />
                <span>Drawings</span>
                <span className="px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-300 border border-violet-500/30 text-[10px] font-mono">
                  {filteredDrawings.length}
                </span>
              </span>
              <button
                onClick={handleOpenCreate}
                className="p-1.5 rounded-lg bg-violet-600/20 hover:bg-violet-600/30 text-violet-400 border border-violet-500/30"
                title="Add Drawing"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 max-h-[calc(100vh-280px)] overflow-y-auto pr-1 custom-scrollbar">
              {filteredDrawings.length === 0 ? (
                <div className="p-8 text-center rounded-xl bg-slate-900/40 border border-slate-800 text-slate-400 text-xs">
                  <Compass className="w-8 h-8 mx-auto text-slate-600 mb-2" />
                  No drawings found matching the selected filter.
                </div>
              ) : (
                filteredDrawings.map((dwg) => {
                  const linked = getLinkedOrder(dwg.sales_order_id, dwg.sales_order_number);
                  const isSelected = selectedDrawing?.id === dwg.id;
                  return (
                    <div
                      key={dwg.id}
                      onClick={() => setSelectedDrawing(dwg)}
                      className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                        isSelected
                          ? "bg-gradient-to-br from-violet-950/40 via-indigo-950/20 to-slate-900/80 border-violet-500/60 shadow-[0_0_20px_rgba(139,92,246,0.15)] ring-1 ring-violet-500/40"
                          : "bg-slate-900/40 border-slate-800/80 hover:bg-slate-800/40 hover:border-slate-700"
                      }`}
                    >
                      {/* Top Header */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-extrabold text-violet-400">
                            {dwg.drawing_number}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-violet-500/20 text-violet-300 border border-violet-500/30">
                            {dwg.current_revision || "Rev A"}
                          </span>
                        </div>
                        <StatusBadge status={dwg.status} />
                      </div>

                      {/* Drawing Title */}
                      <h4 className="text-xs font-bold text-slate-100 mt-2 line-clamp-1">
                        {dwg.title}
                      </h4>

                      {/* Linked Commercial Order Details */}
                      <div className="mt-3 pt-2.5 border-t border-slate-800/80 space-y-1.5 text-[11px]">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 text-blue-400 font-semibold font-mono">
                            <ShoppingCart className="w-3.5 h-3.5" />
                            <span>
                              {dwg.sales_order_number || linked?.order_number || dwg.sales_order_id || "Unlinked SO"}
                            </span>
                          </div>
                          <span className="text-slate-300 font-medium truncate max-w-[140px] text-right">
                            {dwg.customer_name || linked?.customer_name || "Commercial Customer"}
                          </span>
                        </div>

                        {/* Product Desc & Assigned Engineer */}
                        <div className="flex items-center justify-between text-[10px] text-slate-400">
                          <span className="truncate max-w-[140px]">
                            Qty: <strong className="text-slate-200">{dwg.quantity || 1}</strong> • {dwg.product_description || "Fabrication"}
                          </span>
                          <span className="text-slate-400 truncate max-w-[120px] text-right">
                            {dwg.assigned_to ? `Eng: ${dwg.assigned_to.split(" ")[0]}` : "Unassigned"}
                          </span>
                        </div>

                        {/* Target Date */}
                        <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                          <span className="flex items-center gap-1 text-slate-400">
                            <Calendar className="w-3 h-3 text-violet-400" />
                            Target: {formatDate(dwg.target_completion_date || linked?.delivery_date)}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">
                            {(dwg.documents || []).length} Files Attached
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Selected Drawing Full Workspace */}
          <div className="lg:col-span-8 space-y-6">
            {selectedDrawing ? (
              <div className="space-y-6">
                {/* Main Drawing Showcase Card */}
                <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800/90 backdrop-blur-md space-y-6 shadow-xl">
                  {/* Header: Actions, Drawing No, Revision, Status Dropdown */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-extrabold text-violet-400">
                          {selectedDrawing.drawing_number}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-violet-600/20 text-violet-300 border border-violet-500/40">
                          {selectedDrawing.current_revision || "Rev A"}
                        </span>
                        {/* Interactive Status Dropdown */}
                        <div className="relative">
                          <select
                            value={selectedDrawing.status}
                            onChange={(e) => handleQuickStatusChange(selectedDrawing.id, e.target.value as DrawingStatus)}
                            className={`appearance-none pl-3 pr-7 py-1 rounded-xl text-xs font-bold border transition-all cursor-pointer focus:outline-none ${getStatusBadgeStyle(
                              selectedDrawing.status
                            )}`}
                          >
                            {DRAWING_STATUSES.map((st) => (
                              <option key={st} value={st} className="bg-slate-900 text-slate-100 font-semibold">
                                {st}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-80" />
                        </div>
                      </div>
                      <h2 className="text-xl font-bold text-white mt-1.5">
                        {selectedDrawing.title}
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => handleOpenEdit(selectedDrawing)}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-all"
                        title="Edit Drawing Fields"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                        <span>Edit</span>
                      </button>

                      <button
                        onClick={() => setDeleteModalOpen(true)}
                        className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition-all"
                        title="Delete Drawing Record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>

                      {(selectedDrawing.status === "Pending" || selectedDrawing.status === "Under Preparation") && (
                        <button
                          onClick={() => handleQuickStatusChange(selectedDrawing.id, "Submitted for Approval")}
                          className="px-3.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shadow-amber-500/10"
                        >
                          <Send className="w-3.5 h-3.5 text-amber-400" />
                          <span>Submit for Approval</span>
                        </button>
                      )}

                      <button
                        onClick={() => setNewRevisionModalOpen(true)}
                        className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all ${
                          selectedDrawing.status === "Revision Required"
                            ? "bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border-rose-500/50 shadow-md shadow-rose-500/10"
                            : "bg-violet-600/30 hover:bg-violet-600/40 text-violet-200 border border-violet-500/50"
                        }`}
                      >
                        {selectedDrawing.status === "Revision Required" ? (
                          <RefreshCw className="w-3.5 h-3.5 text-rose-400" />
                        ) : (
                          <Plus className="w-3.5 h-3.5 text-violet-400" />
                        )}
                        <span>{selectedDrawing.status === "Revision Required" ? "Revise Drawing" : "New Rev"}</span>
                      </button>

                      <button
                        onClick={() => {
                          setReviewAction("APPROVED");
                          const now = new Date();
                          const localISO = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
                          setApprovalDateTime(localISO);
                          setReviewComments("");
                          setApprovalModalOpen(true);
                        }}
                        className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 flex items-center gap-1.5 transition-all"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Review & Sign-off</span>
                      </button>
                    </div>
                  </div>

                  {/* Complete Order & Drawing Specifications Matrix */}
                  <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900/90 to-blue-950/20 border border-slate-800 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/30">
                          <ShoppingCart className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-bold uppercase tracking-wider text-blue-400">
                          Commercial Order Reference
                        </span>
                      </div>
                      {activeLinkedOrder?.id && (
                        <Link
                          href={`/sales-orders/${activeLinkedOrder.id}`}
                          className="inline-flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 font-semibold transition-colors"
                        >
                          <span>Open Full Sales Order</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs pt-1">
                      <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                          Sales Order No.
                        </span>
                        <span className="font-mono font-bold text-sm text-blue-300">
                          {selectedDrawing.sales_order_number || activeLinkedOrder?.order_number || "—"}
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                          Customer
                        </span>
                        <span className="font-semibold text-slate-100 line-clamp-1">
                          {selectedDrawing.customer_name || activeLinkedOrder?.customer_name || "—"}
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                          Quantity & Unit
                        </span>
                        <span className="font-bold text-slate-100">
                          {selectedDrawing.quantity || 1} Units
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                          Design Assigned To
                        </span>
                        <span className="font-medium text-amber-300 line-clamp-1 flex items-center gap-1">
                          <User className="w-3 h-3" />
                          {selectedDrawing.assigned_to || "Unassigned"}
                        </span>
                      </div>
                    </div>

                    {/* Product Description */}
                    <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 text-xs">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                        Product Description & Scope
                      </span>
                      <p className="text-slate-200 font-medium">
                        {selectedDrawing.product_description || selectedDrawing.description || activeLinkedOrder?.title || "Standard fabrication project specifications."}
                      </p>
                    </div>

                    {/* Dates Timeline Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs pt-1">
                      <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/60">
                        <span className="text-[10px] text-slate-400 block mb-0.5 flex items-center gap-1 font-semibold">
                          <Lock className="w-3 h-3 text-zinc-500" />
                          Start Date
                        </span>
                        <span className="font-semibold text-slate-200 font-mono text-xs">
                          {formatDate(selectedDrawing.design_start_date) || "Not Started"}
                        </span>
                        <span className="text-[9px] text-zinc-500 block">Permanent (Locked)</span>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/60">
                        <span className="text-[10px] text-slate-400 block mb-0.5 flex items-center gap-1 font-semibold">
                          <Calendar className="w-3 h-3 text-amber-400" />
                          Target Completion Date
                        </span>
                        <span className="font-semibold text-amber-400 font-mono text-xs">
                          {formatDate(selectedDrawing.target_completion_date || activeLinkedOrder?.delivery_date)}
                        </span>
                        <span className="text-[9px] text-slate-500 block">Estimated Target</span>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/60">
                        <span className="text-[10px] text-slate-400 block mb-0.5 flex items-center gap-1 font-semibold">
                          <Clock className="w-3 h-3 text-emerald-400" />
                          Actual Completion Date
                        </span>
                        <span className="font-semibold text-emerald-400 font-mono text-xs">
                          {formatDate(selectedDrawing.actual_completion_date) || "In Progress"}
                        </span>
                        <span className="text-[9px] text-slate-500 block">Drafting Finish</span>
                      </div>

                      <div className={`p-3 rounded-xl border ${
                        selectedDrawing.status === "Approved"
                          ? "bg-emerald-950/20 border-emerald-500/40 text-emerald-300"
                          : selectedDrawing.status === "Revision Required"
                          ? "bg-rose-950/20 border-rose-500/40 text-rose-300"
                          : "bg-slate-900/40 border-slate-800/60 text-slate-400"
                      }`}>
                        <span className="text-[10px] text-slate-400 block mb-0.5 flex items-center gap-1 font-semibold">
                          {selectedDrawing.status === "Approved" ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          ) : selectedDrawing.status === "Revision Required" ? (
                            <AlertCircle className="w-3 h-3 text-rose-400" />
                          ) : (
                            <Clock className="w-3 h-3 text-slate-500" />
                          )}
                          Approved Date & Time
                        </span>
                        {selectedDrawing.status === "Approved" ? (
                          <>
                            <span className="font-semibold text-emerald-300 font-mono text-[11px] block">
                              {formatDateTime(selectedDrawing.approved_at || selectedDrawing.actual_completion_date)}
                            </span>
                            <span className="text-[10px] text-slate-400 block truncate">
                              by {selectedDrawing.approved_by?.split("(")[0]?.trim() || "Admin"}
                            </span>
                          </>
                        ) : selectedDrawing.status === "Revision Required" ? (
                          <>
                            <span className="font-semibold text-rose-300 font-mono text-[11px] block">
                              {formatDateTime(selectedDrawing.approved_at || selectedDrawing.created_at)}
                            </span>
                            <span className="text-[10px] text-rose-400 block truncate">
                              Revision Required
                            </span>
                          </>
                        ) : (
                          <span className="text-zinc-500 italic text-[11px] block pt-1">Pending Sign-off</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* ─── Category Upload Bar: Clean Tiles with ONLY Titles (No descriptions) ─── */}
                  <div className="space-y-4 pt-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-800">
                      <div>
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                          <FolderOpen className="w-4 h-4 text-violet-400" />
                          Design Department Technical Documents & Drawings Vault
                        </h3>
                      </div>

                      <button
                        onClick={() => handleOpenDocUpload()}
                        className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-xs transition-all shadow-md shadow-violet-600/20"
                      >
                        <UploadCloud className="w-4 h-4" />
                        Upload Document
                      </button>
                    </div>

                    {/* Quick Category Upload Bar: ONLY Title & Count */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                      {DOC_CATEGORIES.map((cat) => {
                        const Icon = cat.icon;
                        const catDocs = (selectedDrawing.documents || []).filter(
                          (d) => d.doc_type?.toLowerCase() === cat.type.toLowerCase()
                        );
                        return (
                          <div
                            key={cat.type}
                            onClick={() => handleOpenDocUpload(cat.type)}
                            className={`p-3 rounded-xl border cursor-pointer transition-all hover:scale-[1.02] flex items-center justify-between ${cat.color}`}
                          >
                            <div className="flex items-center gap-2">
                              <Icon className="w-4 h-4 shrink-0" />
                              <span className="text-xs font-bold">{cat.label}</span>
                            </div>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-900/80">
                              {catDocs.length}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Uploaded Documents List */}
                    <div className="space-y-2.5">
                      {(selectedDrawing.documents || []).length === 0 ? (
                        <div className="p-8 rounded-xl bg-slate-950/40 border border-dashed border-slate-800 text-center space-y-2">
                          <FileBox className="w-8 h-8 mx-auto text-slate-600" />
                          <p className="text-xs text-slate-400">
                            No technical drawings or documents uploaded for this item yet.
                          </p>
                          <button
                            onClick={() => handleOpenDocUpload()}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 text-violet-300 text-xs font-semibold hover:bg-slate-700"
                          >
                            Upload First CAD / Technical File
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {selectedDrawing.documents.map((doc) => {
                            const catConfig =
                              DOC_CATEGORIES.find(
                                (c) => c.type.toLowerCase() === doc.doc_type?.toLowerCase()
                              ) || DOC_CATEGORIES[0];
                            const Icon = catConfig.icon;

                            return (
                              <div
                                key={doc.id}
                                className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-slate-700 transition-all flex flex-col justify-between gap-3 text-xs group"
                              >
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between">
                                    <span
                                      className={`px-2 py-0.5 rounded text-[10px] font-bold border ${catConfig.color}`}
                                    >
                                      {doc.doc_type}
                                    </span>
                                    <span className="font-mono text-[10px] text-violet-300 bg-violet-950/40 border border-violet-800/40 px-1.5 py-0.5 rounded">
                                      {doc.revision || "Rev A"}
                                    </span>
                                  </div>

                                  <div className="flex items-start gap-2 pt-1">
                                    <Icon className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
                                    <div className="overflow-hidden">
                                      <p className="font-semibold text-slate-200 truncate" title={doc.file_name}>
                                        {doc.file_name}
                                      </p>
                                      {doc.notes && (
                                        <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                                          {doc.notes}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-[10px] text-slate-500">
                                  <span>
                                    {formatBytes(doc.file_size)} • {formatDate(doc.uploaded_at)}
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleOpenDocPreview(doc)}
                                      className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                                      title="Preview Document"
                                    >
                                      <Eye className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => promptDeleteDoc(doc)}
                                      className="p-1 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-400"
                                      title="Delete Document"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* ─── Status & Data Change Audit Logs Section ─────────────── */}
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <History className="w-4 h-4 text-violet-400" />
                        Status & Data Change Audit Logs
                      </h3>
                      <span className="text-[11px] text-slate-500">
                        Tracks timeline & elapsed duration per status change
                      </span>
                    </div>

                    <div className="space-y-2">
                      {(selectedDrawing.activity_logs || []).length === 0 ? (
                        <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800 text-center text-xs text-slate-500">
                          No audit entries recorded yet.
                        </div>
                      ) : (
                        selectedDrawing.activity_logs?.map((log) => (
                          <div
                            key={log.id}
                            className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                                    log.action_type === "STATUS_CHANGE"
                                      ? "bg-violet-500/20 text-violet-300 border-violet-500/40"
                                      : log.action_type === "SIGN_OFF"
                                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                                      : "bg-slate-900 text-slate-300 border-slate-700"
                                  }`}
                                >
                                  {log.action_type}
                                </span>
                                <span className="font-semibold text-slate-200">
                                  {log.description}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-400 flex items-center gap-2">
                                <span>by <strong className="text-slate-300">{log.changed_by}</strong></span>
                                {log.duration_from_previous && (
                                  <span className="px-2 py-0.5 rounded-full bg-violet-950/50 border border-violet-800/40 text-violet-300 font-mono text-[10px] flex items-center gap-1">
                                    <Clock className="w-3 h-3 text-violet-400" />
                                    {log.duration_from_previous}
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="text-[11px] text-slate-500 whitespace-nowrap font-mono">
                              {formatDateTime(log.created_at)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-12 text-center rounded-2xl bg-slate-900/40 border border-slate-800 text-slate-400 text-xs">
                <Compass className="w-10 h-10 mx-auto text-slate-600 mb-3" />
                Select a drawing from the left panel to inspect full CAD specifications, documents, and revisions.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── SIDE DRAWER 1: Create New Design / Drawing Form (Slide-in with Cross Button) ─── */}
      <Drawer
        isOpen={createDrawerOpen}
        onClose={() => setCreateDrawerOpen(false)}
        title="Create New Engineering Drawing"
        description="Register a new CAD drawing linked to a sales order with engineer assignment and deadlines."
        icon={Compass}
        maxWidth="2xl"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-5">
          {/* Sales Order Selection */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <label className="text-xs font-bold text-blue-400 block uppercase tracking-wider flex items-center gap-1.5">
              <ShoppingCart className="w-3.5 h-3.5" />
              Link to Commercial Sales Order
            </label>
            <select
              value={formData.sales_order_id}
              onChange={(e) => handleSalesOrderSelect(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
            >
              <option value="">-- Standalone Drawing (No Sales Order Linked) --</option>
              {salesOrders.map((so) => (
                <option key={so.id} value={so.id}>
                  {so.order_number} — {so.customer_name || so.customer?.company_name || "Customer"} ({so.title || so.product_description})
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
                placeholder="e.g. DWG-2026-0045-GA"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Revision Tag *
              </label>
              <input
                type="text"
                required
                value={formData.current_revision}
                onChange={(e) => setFormData({ ...formData, current_revision: e.target.value })}
                placeholder="e.g. Rev A or Rev 0"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Drawing Title / Nomenclature *
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g. General Arrangement — Dual Pressure Vessel 5000L"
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
                placeholder="e.g. Apex Engineering Ltd"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Quantity (Units)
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
              Product Scope & Engineering Description
            </label>
            <textarea
              rows={2}
              value={formData.product_description}
              onChange={(e) => setFormData({ ...formData, product_description: e.target.value })}
              placeholder="ASME codes, material grades, nozzle schedule details..."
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
                placeholder="e.g. Marcus Vance (CAD Lead)"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Initial Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as DrawingStatus })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
              >
                {DRAWING_STATUSES.map((st) => (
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
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Design Start Date
              </label>
              <input
                type="date"
                value={formData.design_start_date}
                onChange={(e) => setFormData({ ...formData, design_start_date: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
              />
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

          {/* Form Actions */}
          <div className="pt-6 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setCreateDrawerOpen(false)}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-violet-600/30 transition-all"
            >
              Create Drawing Record
            </button>
          </div>
        </form>
      </Drawer>

      {/* ─── SIDE DRAWER 2: Edit Design / Drawing Form (Slide-in with Cross Button) ─── */}
      <Drawer
        isOpen={editDrawerOpen}
        onClose={() => setEditDrawerOpen(false)}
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
              {salesOrders.map((so) => (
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
                {DRAWING_STATUSES.map((st) => (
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
              onClick={() => setEditDrawerOpen(false)}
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

      {/* ─── SIDE DRAWER 3: Quick Inspector, Documents Vault & Audit Logs ─── */}
      <Drawer
        isOpen={detailsDrawerOpen}
        onClose={() => setDetailsDrawerOpen(false)}
        title={selectedDrawing?.title || "Drawing Details"}
        description={`${selectedDrawing?.drawing_number || ""} • ${selectedDrawing?.current_revision || "Rev A"} • ${selectedDrawing?.customer_name || ""}`}
        icon={FileText}
        maxWidth="2xl"
      >
        {selectedDrawing && (
          <div className="space-y-6">
            {/* Quick Status Bar with Interactive Dropdown */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-950 border border-slate-800">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs text-violet-400 font-extrabold">
                  {selectedDrawing.drawing_number}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-violet-950/60 text-violet-300 border border-violet-800/40">
                  {selectedDrawing.current_revision || "Rev A"}
                </span>
                {/* Live Status Dropdown */}
                <div className="relative">
                  <select
                    value={selectedDrawing.status}
                    onChange={(e) => handleQuickStatusChange(selectedDrawing.id, e.target.value as DrawingStatus)}
                    className={`appearance-none pl-3 pr-7 py-1 rounded-xl text-xs font-bold border transition-all cursor-pointer focus:outline-none ${getStatusBadgeStyle(
                      selectedDrawing.status
                    )}`}
                  >
                    {DRAWING_STATUSES.map((st) => (
                      <option key={st} value={st} className="bg-slate-900 text-slate-100 font-medium">
                        {st}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-80" />
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    handleOpenEdit(selectedDrawing);
                    setDetailsDrawerOpen(false);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1 border border-slate-700"
                >
                  <Edit3 className="w-3 h-3 text-amber-400" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDetailsDrawerOpen(false);
                    setReviewAction("APPROVED");
                    const now = new Date();
                    const localISO = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
                    setApprovalDateTime(localISO);
                    setReviewComments("");
                    setApprovalModalOpen(true);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 shadow-sm"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  Sign-off
                </button>
              </div>
            </div>

            {/* Specifications Matrix */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
                  Sales Order No.
                </span>
                <span className="font-mono font-bold text-blue-400">
                  {selectedDrawing.sales_order_number || activeLinkedOrder?.order_number || "—"}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
                  Customer
                </span>
                <span className="font-semibold text-slate-200 truncate block">
                  {selectedDrawing.customer_name || "Apex Engineering Ltd"}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
                  Assigned Engineer
                </span>
                <span className="font-medium text-amber-300">
                  {selectedDrawing.assigned_to || "Unassigned"}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
                  Quantity
                </span>
                <span className="font-bold text-white">
                  {selectedDrawing.quantity || 1} Units
                </span>
              </div>
            </div>

            {/* Engineering Review & Decision Sign-Off Banner */}
            <div className={`p-4 rounded-xl border text-xs space-y-2.5 ${
              selectedDrawing.status === "Approved"
                ? "bg-emerald-950/20 border-emerald-500/30 text-emerald-300"
                : selectedDrawing.status === "Revision Required"
                ? "bg-rose-950/20 border-rose-500/30 text-rose-300"
                : "bg-slate-950 border-slate-800 text-slate-400"
            }`}>
              <div className="flex items-center justify-between">
                <span className="font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                  {selectedDrawing.status === "Approved" ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      Approved for Fabrication
                    </>
                  ) : selectedDrawing.status === "Revision Required" ? (
                    <>
                      <XCircle className="w-4 h-4 text-rose-400" />
                      Revision Required / Rejected
                    </>
                  ) : (
                    <>
                      <Clock className="w-4 h-4 text-amber-400" />
                      Engineering Review Pending
                    </>
                  )}
                </span>
                {(selectedDrawing.approved_at || selectedDrawing.actual_completion_date) && (
                  <span className="font-mono text-[10px] text-slate-400">
                    {formatDateTime(selectedDrawing.approved_at || selectedDrawing.actual_completion_date)}
                  </span>
                )}
              </div>

              {selectedDrawing.approved_by && (
                <div className="text-[11px] text-slate-300">
                  <span className="text-slate-400 font-medium">Decided by:</span>{" "}
                  <strong className="text-white font-semibold">{selectedDrawing.approved_by}</strong>
                </div>
              )}

              {selectedDrawing.approval_reason && (
                <div className="p-2.5 rounded-lg bg-black/40 border border-slate-800/80 text-[11px] text-slate-200">
                  <span className="text-slate-400 font-semibold block text-[10px] uppercase mb-0.5">Decision Reason / Remarks:</span>
                  <p className="italic">"{selectedDrawing.approval_reason}"</p>
                </div>
              )}
            </div>

            {/* Dates Row with Quick Update Button */}
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
                <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-amber-400" />
                  Drawing Schedule & Timeline
                </span>
                <button
                  type="button"
                  onClick={() => handleOpenDateModal(selectedDrawing)}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[11px] font-semibold flex items-center gap-1 transition-all"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Update Dates</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] pt-1">
                <div>
                  <span className="text-slate-500 flex items-center gap-1 mb-0.5">
                    <Lock className="w-2.5 h-2.5 text-zinc-500" />
                    Start Date:
                  </span>
                  <span className="font-mono text-slate-300">{formatDate(selectedDrawing.design_start_date)}</span>
                  <span className="text-[9px] text-zinc-500 block">Permanent</span>
                </div>
                <div>
                  <span className="text-slate-500 block mb-0.5">Target Date:</span>
                  <span className="font-mono text-amber-400 font-bold">{formatDate(selectedDrawing.target_completion_date)}</span>
                </div>
                <div>
                  <span className="text-slate-500 block mb-0.5">Actual Date:</span>
                  <span className="font-mono text-emerald-400 font-bold">{formatDate(selectedDrawing.actual_completion_date) || "In Progress"}</span>
                </div>
                <div>
                  <span className="text-slate-500 block mb-0.5 flex items-center gap-1">
                    <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" />
                    Approved:
                  </span>
                  {selectedDrawing.status === "Approved" ? (
                    <span className="font-mono text-emerald-400 font-bold text-[10px] block">
                      {formatDateTime(selectedDrawing.approved_at || selectedDrawing.actual_completion_date)}
                    </span>
                  ) : (
                    <span className="text-zinc-500 italic text-[10px] block">Pending</span>
                  )}
                </div>
              </div>
            </div>

            {/* Documents Vault */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <FolderOpen className="w-4 h-4 text-violet-400" />
                  Attached Technical Vault Files ({(selectedDrawing.documents || []).length})
                </h4>
                <button
                  type="button"
                  onClick={() => handleOpenDocUpload()}
                  className="text-xs text-violet-400 hover:text-violet-300 font-semibold flex items-center gap-1"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  Upload
                </button>
              </div>

              {(selectedDrawing.documents || []).length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-950 border border-dashed border-slate-800 text-center text-xs text-slate-500">
                  No blueprints uploaded yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {selectedDrawing.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-violet-950 text-violet-300 border border-violet-800">
                            {doc.doc_type}
                          </span>
                          <span className="font-semibold text-slate-200 truncate">{doc.file_name}</span>
                        </div>
                        <span className="text-[10px] text-slate-500 block mt-0.5">
                          {formatBytes(doc.file_size)} • {formatDate(doc.uploaded_at)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenDocPreview(doc)}
                          className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                          title="Preview Technical Document"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => promptDeleteDoc(doc)}
                          className="p-1.5 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-400"
                          title="Delete Technical Document"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* ─── Status & Data Change Audit Trail (With elapsed durations) ─── */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between pb-1 border-b border-slate-800">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <History className="w-4 h-4 text-violet-400" />
                  Status & Data Change Audit Trail
                </h4>
                <span className="text-[10px] text-slate-500 font-mono">
                  {(selectedDrawing.activity_logs || []).length} events
                </span>
              </div>

              <div className="space-y-2">
                {(selectedDrawing.activity_logs || []).length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800 text-center text-xs text-slate-500">
                    No change records logged yet.
                  </div>
                ) : (
                  selectedDrawing.activity_logs?.map((log) => (
                    <div
                      key={log.id}
                      className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-200 flex items-center gap-1.5">
                          <Activity className="w-3.5 h-3.5 text-violet-400" />
                          {log.description}
                        </span>
                        {log.duration_from_previous && (
                          <span className="px-2 py-0.5 rounded-full bg-violet-950/60 border border-violet-800/40 text-violet-300 font-mono text-[10px] font-bold">
                            ⏱️ {log.duration_from_previous}
                          </span>
                        )}
                      </div>
                      {log.reason && (
                        <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-300 italic">
                          <strong className="not-italic text-slate-400 font-semibold block text-[10px] uppercase mb-0.5">Reason / Remarks:</strong>
                          "{log.reason}"
                        </div>
                      )}
                      <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5">
                        <span>by {log.changed_by}</span>
                        <span className="font-mono">{formatDateTime(log.created_at)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Revisions History */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Revision Change History
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setDetailsDrawerOpen(false);
                    setNewRevisionModalOpen(true);
                  }}
                  className="text-xs text-violet-400 hover:text-violet-300 font-semibold flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  New Revision
                </button>
              </div>
              <div className="space-y-2">
                {(selectedDrawing.revisions || []).map((rev) => (
                  <div
                    key={rev.id}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-violet-300">
                        {rev.revision_number || "Rev A"}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">
                        {formatDate(rev.created_at || rev.uploaded_at)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      {rev.comments || rev.notes || "Drafting verified"}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* ─── Delete Drawing Confirmation Modal ────────────────────────────── */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete Drawing Record"
        description="Are you sure you want to delete this engineering drawing? This action cannot be undone."
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
            <div>
              <span className="font-bold block">Permanent Deletion Warning</span>
              Drawing #{selectedDrawing?.drawing_number} ({selectedDrawing?.title}) and all linked revisions & documents will be removed.
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setDeleteModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeleteSubmit}
              className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-600/30 transition-all"
            >
              Confirm Delete
            </button>
          </div>
        </div>
      </Modal>

      {/* ─── Delete Vault Document Confirmation Modal ───────────────────────── */}
      <Modal
        isOpen={deleteDocModalOpen}
        onClose={() => {
          setDeleteDocModalOpen(false);
          setDocToDelete(null);
        }}
        title="Remove Document from Vault"
        description="Are you sure you want to delete this technical drawing asset from the engineering vault?"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
            <div>
              <span className="font-bold block text-slate-100">
                {docToDelete?.file_name}
              </span>
              <span className="text-[11px] text-slate-400">
                Category: <strong className="text-violet-300">{docToDelete?.doc_type}</strong> • Revision: <strong className="text-emerald-300">{docToDelete?.revision || "Rev A"}</strong>
              </span>
              <p className="mt-1 text-[11px] text-rose-300/80">
                This document will be permanently removed from Drawing #{selectedDrawing?.drawing_number}.
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setDeleteDocModalOpen(false);
                setDocToDelete(null);
              }}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDeleteDoc}
              className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-600/30 transition-all"
            >
              Confirm Remove Document
            </button>
          </div>
        </div>
      </Modal>

      {/* ─── Document Upload Modal (Clean Category Buttons: ONLY Titles) ──── */}
      <Modal
        isOpen={uploadDocModalOpen}
        onClose={() => setUploadDocModalOpen(false)}
        title="Upload Design & Engineering Document"
        description="Select category and choose your technical CAD / PDF files."
      >
        <form onSubmit={handleDocUploadSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-300 block mb-2">
              Document Category *
            </label>
            {/* Clean Category Selection: ONLY Title & Icon (No descriptions) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {DOC_CATEGORIES.map((cat) => (
                <button
                  key={cat.type}
                  type="button"
                  onClick={() => setDocFormData({ ...docFormData, doc_type: cat.type })}
                  className={`px-3 py-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-all font-semibold text-xs ${
                    docFormData.doc_type === cat.type
                      ? "bg-violet-600/25 border-violet-500 text-white shadow-[0_0_12px_rgba(139,92,246,0.25)] ring-1 ring-violet-500/50"
                      : "bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-900 hover:text-white"
                  }`}
                >
                  <cat.icon className="w-4 h-4 text-violet-400 shrink-0" />
                  <span className="truncate">{cat.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Select File to Upload
            </label>
            <div
              onClick={() => fileInputRef.current?.click()}
              className="p-6 rounded-xl border-2 border-dashed border-slate-700 hover:border-violet-500 bg-slate-950/60 cursor-pointer text-center space-y-2 transition-all"
            >
              <UploadCloud className="w-8 h-8 mx-auto text-violet-400 animate-bounce" />
              <div>
                <span className="text-xs font-bold text-slate-200">
                  {docFormData.file_name || "Click to browse or drag & drop CAD / PDF files"}
                </span>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Supported formats: DWG, DXF, STEP, PDF, DOCX, XLSX up to 50MB
                </p>
              </div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFilePicked}
              className="hidden"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                File / Document Name *
              </label>
              <input
                type="text"
                required
                value={docFormData.file_name}
                onChange={(e) => setDocFormData({ ...docFormData, file_name: e.target.value })}
                placeholder="e.g. DWG_SO42_Fabrication_Layout.pdf"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Revision Tag
              </label>
              <input
                type="text"
                value={docFormData.revision}
                onChange={(e) => setDocFormData({ ...docFormData, revision: e.target.value })}
                placeholder="e.g. Rev A"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Engineering Notes / Comments
            </label>
            <textarea
              rows={2}
              value={docFormData.notes}
              onChange={(e) => setDocFormData({ ...docFormData, notes: e.target.value })}
              placeholder="e.g. Client verified nozzle schedule. Cleared for fabrication."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
            />
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setUploadDocModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs shadow-lg shadow-violet-600/30"
            >
              Upload Document
            </button>
          </div>
        </form>
      </Modal>

      {/* ─── Add New Revision Modal ───────────────────────────────────────── */}
      <Modal
        isOpen={newRevisionModalOpen}
        onClose={() => setNewRevisionModalOpen(false)}
        title={`Create New Revision for ${selectedDrawing?.drawing_number}`}
        description="Increments the revision letter/number and preserves historical revisions in the change ledger."
      >
        <form onSubmit={handleCreateRevisionSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                New Revision Number *
              </label>
              <input
                type="text"
                required
                value={revFormData.revision_number}
                onChange={(e) => setRevFormData({ ...revFormData, revision_number: e.target.value })}
                placeholder="e.g. Rev B"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Blueprint / CAD File Name
              </label>
              <input
                type="text"
                value={revFormData.file_name}
                onChange={(e) => setRevFormData({ ...revFormData, file_name: e.target.value })}
                placeholder="e.g. DWG_SO42_RevB_Draft.pdf"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Revision Reason / Change Summary *
            </label>
            <textarea
              rows={3}
              required
              value={revFormData.notes}
              onChange={(e) => setRevFormData({ ...revFormData, notes: e.target.value })}
              placeholder="e.g. Revised nozzle orientation by 45 degrees as per client markup on 08/10/2026."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
            />
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setNewRevisionModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs shadow-lg shadow-violet-600/30"
            >
              Commit New Revision
            </button>
          </div>
        </form>
      </Modal>

      {/* ─── Sign-off Review Modal ────────────────────────────────────────── */}
      <Modal
        isOpen={approvalModalOpen}
        onClose={() => setApprovalModalOpen(false)}
        title={`Engineering Review & Sign-Off: ${selectedDrawing?.drawing_number} (${selectedDrawing?.current_revision})`}
        description="Approving clears the drawing for BOM locking, procurement allocation, and shopfloor fabrication."
      >
        <form onSubmit={handleReview} className="space-y-4">
          {/* Reviewer & Timestamp info banner */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Reviewing Official</span>
              <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-violet-400" />
                {user?.full_name || "Alexander Wright (Executive Admin)"}
              </span>
            </div>
            <div className="text-right">
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Decision Timestamp</span>
              <span className="font-mono text-slate-300 text-[11px]">
                {formatDateTime(new Date().toISOString())}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setReviewAction("APPROVED")}
              className={`p-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition-all ${
                reviewAction === "APPROVED"
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.2)]"
                  : "bg-slate-950 border-slate-800 text-slate-400"
              }`}
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Approve for Fabrication
            </button>
            <button
              type="button"
              onClick={() => setReviewAction("REVISION_REQUIRED")}
              className={`p-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition-all ${
                reviewAction === "REVISION_REQUIRED"
                  ? "bg-rose-500/20 text-rose-300 border-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.2)]"
                  : "bg-slate-950 border-slate-800 text-slate-400"
              }`}
            >
              <XCircle className="w-4 h-4 text-rose-400" />
              Revision Required / Reject
            </button>
          </div>

          {/* Decision Date & Time Picker */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-violet-400" />
                {reviewAction === "APPROVED" ? "Approval Date & Time *" : "Rejection Date & Time *"}
              </label>
              <span className="text-[10px] text-slate-500 font-normal">Defaults to current date & time</span>
            </div>
            <input
              type="datetime-local"
              required
              value={approvalDateTime}
              onChange={(e) => setApprovalDateTime(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-300">
                {reviewAction === "APPROVED"
                  ? "Reason for Approval / Sign-Off Remarks *"
                  : "Reason for Rejection / Changes Required *"}
              </label>
              <span className="text-[10px] text-amber-400 font-medium">Logged in Audit History</span>
            </div>
            <textarea
              rows={3}
              required
              value={reviewComments}
              onChange={(e) => setReviewComments(e.target.value)}
              placeholder={
                reviewAction === "APPROVED"
                  ? "e.g. Dimensions and nozzle orientations verified against client data sheet. Cleared for fabrication."
                  : "e.g. Nozzle N2 orientation overlaps with lifting trunnion. Revise drawing by 45 degrees."
              }
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-violet-500"
            />
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setApprovalModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-5 py-2 rounded-xl font-bold text-xs shadow-lg ${
                reviewAction === "APPROVED"
                  ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30"
                  : "bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/30"
              }`}
            >
              {reviewAction === "APPROVED" ? "Approve & Sign-Off" : "Reject & Require Revision"}
            </button>
          </div>
        </form>
      </Modal>

      {/* ─── CAD / Blueprint Document In-App Preview Modal ──────────────── */}
      <Modal
        isOpen={previewDocModalOpen}
        onClose={() => setPreviewDocModalOpen(false)}
        maxWidth="5xl"
        title={selectedDocForPreview?.file_name || "Technical Blueprint Preview"}
        description={`${selectedDocForPreview?.doc_type || "Drawing Asset"} • ${formatBytes(selectedDocForPreview?.file_size)} • ${selectedDocForPreview?.revision || "Rev A"}`}
      >
        <div className="space-y-4">
          {/* If the document has an uploaded PDF/CAD file_url, render in high-res frame */}
          {selectedDocForPreview?.file_url ? (
            <div className="w-full h-[620px] rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-2xl relative">
              <object
                data={selectedDocForPreview.file_url}
                type="application/pdf"
                className="w-full h-full"
              >
                <iframe
                  src={`${selectedDocForPreview.file_url}#toolbar=1`}
                  className="w-full h-full border-none"
                  title={selectedDocForPreview.file_name}
                />
              </object>
            </div>
          ) : (
            /* High-Fidelity Interactive Vector CAD Blueprint Schematic Viewport */
            <div className="relative rounded-2xl bg-[#09090b] border border-slate-800 overflow-hidden shadow-2xl">
              {/* CAD Schematic Grid & Vector Graphics Viewport */}
              <div className="w-full h-[520px] overflow-auto flex items-center justify-center p-2 bg-[#09090b]">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 1200 800"
                  className="w-full h-auto max-h-[500px] select-none rounded-lg"
                  style={{ background: "#09090b", fontFamily: "monospace" }}
                >
                  <defs>
                    <pattern id="cad_grid" width="20" height="20" patternUnits="userSpaceOnUse">
                      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e1b4b" strokeWidth="0.8" opacity="0.5"/>
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="#09090b"/>
                  <rect width="100%" height="100%" fill="url(#cad_grid)" />
                  
                  {/* Outer Border & Margin */}
                  <rect x="20" y="20" width="1160" height="760" fill="none" stroke="#8b5cf6" strokeWidth="2"/>
                  <rect x="25" y="25" width="1150" height="750" fill="none" stroke="#3b82f6" strokeWidth="0.8" opacity="0.6"/>

                  {/* Title Block */}
                  <rect x="750" y="620" width="425" height="155" fill="#121215" stroke="#8b5cf6" strokeWidth="1.5"/>
                  <line x1="750" y1="660" x2="1175" y2="660" stroke="#27272a" strokeWidth="1"/>
                  <line x1="750" y1="710" x2="1175" y2="710" stroke="#27272a" strokeWidth="1"/>
                  <line x1="950" y1="620" x2="950" y2="775" stroke="#27272a" strokeWidth="1"/>

                  <text x="760" y="645" fill="#a1a1aa" fontSize="11" fontWeight="bold">FORGECRAFT ENGINEERING CAD VAULT</text>
                  <text x="960" y="645" fill="#8b5cf6" fontSize="13" fontWeight="bold">{selectedDrawing?.drawing_number || "DWG-REF"}</text>

                  <text x="760" y="680" fill="#71717a" fontSize="9">CLIENT / CUSTOMER:</text>
                  <text x="760" y="698" fill="#f4f4f5" fontSize="11" fontWeight="bold">{selectedDrawing?.customer_name || "Apex Engineering Ltd"}</text>

                  <text x="960" y="680" fill="#71717a" fontSize="9">REVISION / STATUS:</text>
                  <text x="960" y="698" fill="#10b981" fontSize="12" fontWeight="bold">{selectedDocForPreview?.revision || selectedDrawing?.current_revision || "Rev A"} [CERTIFIED]</text>

                  <text x="760" y="730" fill="#71717a" fontSize="9">DOCUMENT TITLE:</text>
                  <text x="760" y="748" fill="#f4f4f5" fontSize="11" fontWeight="bold">{selectedDocForPreview?.file_name}</text>

                  <text x="960" y="730" fill="#71717a" fontSize="9">ENGINEER / DATE:</text>
                  <text x="960" y="748" fill="#fbbf24" fontSize="10">{selectedDrawing?.assigned_to || "Marcus Vance"} • {new Date().toISOString().split("T")[0]}</text>

                  {/* Technical Orthographic Schematic */}
                  <g stroke="#38bdf8" strokeWidth="1.8" fill="none">
                    <rect x="120" y="220" width="460" height="200" rx="8" stroke="#38bdf8" strokeWidth="2"/>
                    <path d="M 120 220 C 60 220, 60 420, 120 420" stroke="#38bdf8" strokeWidth="2" fill="#0284c715"/>
                    <path d="M 580 220 C 640 220, 640 420, 580 420" stroke="#38bdf8" strokeWidth="2" fill="#0284c715"/>
                    <line x1="40" y1="320" x2="660" y2="320" stroke="#f43f5e" strokeDasharray="10,4,2,4" strokeWidth="1.2"/>
                    
                    {/* Nozzles */}
                    <rect x="220" y="160" width="45" height="60" stroke="#a855f7" strokeWidth="1.5" fill="#581c8720"/>
                    <rect x="210" y="150" width="65" height="10" stroke="#a855f7" strokeWidth="1.5"/>
                    <text x="215" y="140" fill="#c084fc" fontSize="10" stroke="none">N1 (INLET Ø150)</text>

                    <rect x="420" y="160" width="45" height="60" stroke="#a855f7" strokeWidth="1.5" fill="#581c8720"/>
                    <rect x="410" y="150" width="65" height="10" stroke="#a855f7" strokeWidth="1.5"/>
                    <text x="415" y="140" fill="#c084fc" fontSize="10" stroke="none">N2 (OUTLET Ø150)</text>

                    <rect x="330" y="420" width="35" height="50" stroke="#a855f7" strokeWidth="1.5" fill="#581c8720"/>
                    <rect x="320" y="470" width="55" height="10" stroke="#a855f7" strokeWidth="1.5"/>
                    <text x="310" y="500" fill="#c084fc" fontSize="10" stroke="none">N3 (DRAIN Ø50)</text>
                  </g>

                  {/* Dimension Lines */}
                  <g stroke="#fbbf24" strokeWidth="1" fill="#fbbf24">
                    <line x1="120" y1="560" x2="580" y2="560"/>
                    <polyline points="130,556 120,560 130,564"/>
                    <polyline points="570,556 580,560 570,564"/>
                    <text x="310" y="580" fill="#fbbf24" fontSize="12" fontWeight="bold" stroke="none">L = 4,200 mm (SHELL LENGTH)</text>
                  </g>

                  {/* Section View */}
                  <g stroke="#38bdf8" strokeWidth="1.5" fill="none">
                    <circle cx="950" cy="320" r="130" stroke="#38bdf8" strokeWidth="2" fill="#0284c710"/>
                    <circle cx="950" cy="320" r="100" stroke="#8b5cf6" strokeWidth="1.2" strokeDasharray="6,3"/>
                    <line x1="820" y1="320" x2="1080" y2="320" stroke="#f43f5e" strokeDasharray="8,4,2,4" strokeWidth="1"/>
                    <line x1="950" y1="190" x2="950" y2="450" stroke="#f43f5e" strokeDasharray="8,4,2,4" strokeWidth="1"/>
                    <text x="890" y="475" fill="#a1a1aa" fontSize="11" stroke="none">SECTION A-A (CROSS PROFILE)</text>
                  </g>

                  <text x="50" y="60" fill="#a855f7" fontSize="13" fontWeight="bold">ENGINEERING SPECIFICATIONS & NOTES:</text>
                  <text x="50" y="85" fill="#e4e4e7" fontSize="10">1. DESIGN CODE: ASME BOILER & PRESSURE VESSEL CODE SEC VIII DIV 1</text>
                  <text x="50" y="105" fill="#e4e4e7" fontSize="10">2. MATERIAL OF CONSTRUCTION: SHELL - SA516 GR 70, TUBES - SA249 TP304L</text>
                  <text x="50" y="125" fill="#e4e4e7" fontSize="10">3. DESIGN PRESSURE: 24.5 BAR(G) @ 250°C • RADIOGRAPHY: 100% RT</text>
                </svg>
              </div>
            </div>
          )}

          {/* Action Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
            <span className="text-[11px] text-slate-500 font-mono">
              Size: {formatBytes(selectedDocForPreview?.file_size)}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewDocModalOpen(false)}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Close Preview
              </button>
              <button
                type="button"
                onClick={() => openDocumentInNewTab(selectedDocForPreview, selectedDrawing)}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 border border-slate-700"
              >
                <ExternalLink className="w-3.5 h-3.5 text-blue-400" />
                <span>Open in New Tab</span>
              </button>
              <button
                type="button"
                onClick={() => downloadTechnicalDocument(selectedDocForPreview, selectedDrawing)}
                className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-violet-600/30"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download CAD / PDF</span>
              </button>
            </div>
          </div>
        </div>
      </Modal>

      {/* ─── Floating 3-Dots Action Popover Menu ────────────────────────── */}
      {actionMenu && (
        <>
          <div
            className="fixed inset-0 z-40 bg-transparent"
            onClick={() => setActionMenu(null)}
          />
          <div
            style={{
              position: "fixed",
              top: Math.min(actionMenu.y + 4, typeof window !== "undefined" ? window.innerHeight - 340 : 300),
              left: Math.max(16, actionMenu.x - 220),
              zIndex: 50,
            }}
            className="w-56 rounded-2xl bg-zinc-950/95 backdrop-blur-xl border border-zinc-800 shadow-[0_10px_40px_rgba(0,0,0,0.8)] p-1.5 text-xs text-zinc-200 animate-in fade-in zoom-in-95 duration-150 space-y-0.5"
          >
            <div className="px-3 py-2 border-b border-zinc-800/80 mb-1">
              <p className="font-mono font-bold text-violet-400 truncate text-[11px]">
                {actionMenu.drawing.drawing_number}
              </p>
              <p className="text-[10px] text-zinc-400 truncate">
                {actionMenu.drawing.title}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedDrawing(actionMenu.drawing);
                setDetailsDrawerOpen(true);
                setActionMenu(null);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-violet-950/40 hover:text-violet-200 transition-colors text-left"
            >
              <Eye className="w-4 h-4 text-violet-400" />
              <span>View Details</span>
            </button>

            <button
              type="button"
              onClick={() => {
                handleOpenDateModal(actionMenu.drawing);
                setActionMenu(null);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-amber-950/40 hover:text-amber-200 transition-colors text-left"
            >
              <Calendar className="w-4 h-4 text-amber-400" />
              <span>Update Dates & Schedule</span>
            </button>

            <button
              type="button"
              onClick={() => {
                handleOpenEdit(actionMenu.drawing);
                setActionMenu(null);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-zinc-800 hover:text-zinc-100 transition-colors text-left"
            >
              <Edit3 className="w-4 h-4 text-sky-400" />
              <span>Edit Drawing Details</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedDrawing(actionMenu.drawing);
                handleOpenDocUpload();
                setActionMenu(null);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-emerald-950/40 hover:text-emerald-200 transition-colors text-left"
            >
              <UploadCloud className="w-4 h-4 text-emerald-400" />
              <span>Upload Document</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedDrawing(actionMenu.drawing);
                setLogsModalOpen(true);
                setActionMenu(null);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-blue-950/40 hover:text-blue-200 transition-colors text-left"
            >
              <History className="w-4 h-4 text-blue-400" />
              <span>Audit & Change Logs</span>
            </button>

            {(actionMenu.drawing.status === "Pending" || actionMenu.drawing.status === "Under Preparation") && (
              <button
                type="button"
                onClick={() => {
                  handleQuickStatusChange(actionMenu.drawing.id, "Submitted for Approval");
                  setActionMenu(null);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-amber-950/40 hover:text-amber-200 transition-colors text-left font-medium"
              >
                <Send className="w-4 h-4 text-amber-400" />
                <span>Submit for Approval</span>
              </button>
            )}

            {actionMenu.drawing.status === "Revision Required" && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDrawing(actionMenu.drawing);
                  setNewRevisionModalOpen(true);
                  setActionMenu(null);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-rose-950/40 hover:text-rose-200 transition-colors text-left font-medium text-rose-300"
              >
                <RefreshCw className="w-4 h-4 text-rose-400" />
                <span>Create New Revision</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setSelectedDrawing(actionMenu.drawing);
                setReviewAction("APPROVED");
                const now = new Date();
                const localISO = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
                setApprovalDateTime(localISO);
                setReviewComments("");
                setApprovalModalOpen(true);
                setActionMenu(null);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-emerald-950/40 hover:text-emerald-200 transition-colors text-left"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Review / Sign-Off</span>
            </button>

            <div className="pt-1 mt-1 border-t border-zinc-800/80">
              <button
                type="button"
                onClick={() => {
                  setSelectedDrawing(actionMenu.drawing);
                  setDeleteModalOpen(true);
                  setActionMenu(null);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-rose-950/50 text-rose-400 hover:text-rose-300 transition-colors text-left"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Record</span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* ─── Update Dates & Schedule Modal ───────────────────────────────── */}
      <Modal
        isOpen={dateModalOpen}
        onClose={() => setDateModalOpen(false)}
        maxWidth="lg"
        title={`Update Schedule: ${selectedDrawing?.drawing_number || ""}`}
        description="Target completion and actual completion dates can be rescheduled. Start date is permanently fixed on creation."
      >
        <form onSubmit={handleUpdateDatesSubmit} className="space-y-4">
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Drawing Scope</span>
              <span className="font-bold text-slate-200">{selectedDrawing?.title}</span>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-violet-950 text-violet-300 border border-violet-800/40">
              {selectedDrawing?.current_revision || "Rev A"}
            </span>
          </div>

          {/* Start Date - Permanently Fixed */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span>Start Date (Permanent & Fixed)</span>
              </label>
              <span className="text-[10px] text-amber-400 font-medium">Locked (Cannot be changed)</span>
            </div>
            <input
              type="text"
              disabled
              readOnly
              value={formatDate(selectedDrawing?.design_start_date)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-400 font-mono opacity-80 cursor-not-allowed"
            />
            <p className="text-[10px] text-slate-500 mt-1">
              The initial start date is fixed at creation and cannot be edited.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Target Completion Date */}
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Target Completion Date *
              </label>
              <input
                type="date"
                required
                value={dateTargetValue}
                onChange={(e) => setDateTargetValue(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
              />
            </div>

            {/* Actual Completion Date */}
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Actual Completion Date
              </label>
              <input
                type="date"
                value={dateActualValue}
                onChange={(e) => setDateActualValue(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          {/* Mandatory Reason for Date Change */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-300">
                Reason for Schedule / Date Change *
              </label>
              <span className="text-[10px] text-rose-400 font-medium">Required for Audit Trail</span>
            </div>
            <textarea
              rows={3}
              required
              value={dateChangeReason}
              onChange={(e) => setDateChangeReason(e.target.value)}
              placeholder="Explain why target / actual dates are being changed (e.g. Client requested design modification, nozzle recalculation needed, fabrication schedule revised)..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-violet-500"
            />
            <p className="text-[10px] text-slate-500 mt-1">
              This reason will be permanently recorded in the Audit Logs under your name with the current timestamp.
            </p>
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setDateModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs shadow-lg shadow-violet-600/30"
            >
              Update Dates & Save Log
            </button>
          </div>
        </form>
      </Modal>

      {/* ─── Dedicated Audit & Change Logs Modal ───────────────────────────── */}
      <Modal
        isOpen={logsModalOpen}
        onClose={() => setLogsModalOpen(false)}
        maxWidth="3xl"
        title={`Audit & Change Logs: ${selectedDrawing?.drawing_number || ""}`}
        description={`${selectedDrawing?.title || ""} • ${selectedDrawing?.current_revision || "Rev A"} • Complete timeline of all modifications, approvals, rejections and schedule date changes`}
      >
        <div className="space-y-4">
          {/* Quick Header Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Status</span>
              <span className="font-bold text-violet-400">{selectedDrawing?.status}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Start Date (Fixed)</span>
              <span className="font-mono text-slate-300 flex items-center gap-1">
                <Lock className="w-3 h-3 text-slate-500" />
                {formatDate(selectedDrawing?.design_start_date)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Target Date</span>
              <span className="font-mono text-amber-400 font-semibold">
                {formatDate(selectedDrawing?.target_completion_date)}
              </span>
            </div>
          </div>

          {/* Timeline of Logs */}
          <div className="max-h-[500px] overflow-y-auto pr-1 space-y-3 custom-scrollbar">
            {(selectedDrawing?.activity_logs || []).length === 0 ? (
              <div className="p-8 text-center rounded-xl bg-slate-950/60 border border-slate-800 text-slate-500 text-xs">
                No activity logs recorded yet.
              </div>
            ) : (
              selectedDrawing?.activity_logs?.map((log) => {
                const isSignOff = log.action_type === "SIGN_OFF";
                const isDateChange = log.action_type === "DATE_CHANGED";
                const isDoc = log.action_type === "DOC_UPLOAD";
                const isApproved = isSignOff && (log.description.toLowerCase().includes("approved") || log.new_value === "Approved");
                const isRejected = isSignOff && (log.description.toLowerCase().includes("reject") || log.description.toLowerCase().includes("revision") || log.new_value === "Revision Required");

                return (
                  <div
                    key={log.id}
                    className={`p-4 rounded-xl border text-xs space-y-2 transition-all ${
                      isApproved
                        ? "bg-emerald-950/20 border-emerald-500/40"
                        : isRejected
                        ? "bg-rose-950/20 border-rose-500/40"
                        : isDateChange
                        ? "bg-amber-950/20 border-amber-500/40"
                        : isDoc
                        ? "bg-violet-950/20 border-violet-500/40"
                        : "bg-slate-950 border-slate-800"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {isApproved ? (
                          <span className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                            <CheckCircle2 className="w-4 h-4" />
                          </span>
                        ) : isRejected ? (
                          <span className="p-1.5 rounded-lg bg-rose-500/20 text-rose-400 border border-rose-500/30">
                            <XCircle className="w-4 h-4" />
                          </span>
                        ) : isDateChange ? (
                          <span className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
                            <Calendar className="w-4 h-4" />
                          </span>
                        ) : isDoc ? (
                          <span className="p-1.5 rounded-lg bg-violet-500/20 text-violet-400 border border-violet-500/30">
                            <UploadCloud className="w-4 h-4" />
                          </span>
                        ) : (
                          <span className="p-1.5 rounded-lg bg-slate-800 text-slate-300 border border-slate-700">
                            <Activity className="w-4 h-4" />
                          </span>
                        )}
                        <div>
                          <span className="font-bold text-slate-100 block">
                            {log.description}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            Logged by <strong className="text-slate-200">{log.changed_by}</strong>
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="font-mono text-[11px] text-slate-400 block">
                          {formatDateTime(log.created_at)}
                        </span>
                        {log.duration_from_previous && (
                          <span className="text-[10px] text-violet-400 font-mono">
                            ⏱️ {log.duration_from_previous}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Prominent Reason / Comments box */}
                    {log.reason && (
                      <div className={`mt-2 p-2.5 rounded-lg border text-xs leading-relaxed ${
                        isApproved
                          ? "bg-emerald-950/40 border-emerald-500/30 text-emerald-200"
                          : isRejected
                          ? "bg-rose-950/40 border-rose-500/30 text-rose-200"
                          : isDateChange
                          ? "bg-amber-950/40 border-amber-500/30 text-amber-200"
                          : "bg-slate-900 border-slate-800 text-slate-300"
                      }`}>
                        <div className="font-bold text-[10px] uppercase tracking-wider opacity-80 mb-0.5">
                          {isApproved
                            ? "✓ Approval Reason & Comments:"
                            : isRejected
                            ? "⚠ Rejection Reason & Required Changes:"
                            : isDateChange
                            ? "📅 Reason for Schedule Change:"
                            : "Remarks / Reason:"}
                        </div>
                        <p className="italic">"{log.reason}"</p>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="pt-3 border-t border-slate-800 flex justify-end">
            <button
              type="button"
              onClick={() => setLogsModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
            >
              Close Logs
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
