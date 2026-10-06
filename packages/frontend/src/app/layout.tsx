import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: "ForgeCraft CRM — Manufacturing Execution & Enterprise Workflow",
  description:
    "End-to-End Precision Manufacturing Execution System & Workflow CRM: Sales Orders, Design CAD, BOM Ledger, Inventory Stores, Production Floor, QC, Dispatch.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark h-full">
      <body className="h-full bg-slate-950 text-slate-100 antialiased selection:bg-indigo-500/30">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
