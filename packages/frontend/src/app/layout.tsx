import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: "ForgeCraft CRM — Manufacturing Execution & Enterprise Workflow",
  description:
    "End-to-End Precision Manufacturing Execution System & Workflow CRM: Sales Orders, Design CAD, BOM Ledger, Inventory Stores, Production Floor, QC, Dispatch.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-icon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark h-full" suppressHydrationWarning>
      <body className="h-full bg-black text-zinc-100 antialiased selection:bg-zinc-700/50" suppressHydrationWarning>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
