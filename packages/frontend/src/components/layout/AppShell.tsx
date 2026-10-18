"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { ThemeProvider } from "@/context/ThemeContext";
import { AuthProvider, useAuth } from "@/context/AuthContext";

function AppShellContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, token, isLoading } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isPublicPage = pathname === "/" || pathname === "/login" || pathname === "/admin/login";

  useEffect(() => {
    if (!mounted || isLoading) return;

    // 1. If user is logged in and visits Landing Page ("/") or Login ("/login"):
    // Auto-redirect directly to the Dashboard!
    if (isPublicPage && (user || token)) {
      router.replace("/dashboard");
      return;
    }

    // 2. If user is NOT logged in and tries to access any dashboard/protected route:
    // Block and redirect to /login!
    if (!isPublicPage && !user && !token) {
      router.replace("/login");
      return;
    }
  }, [mounted, isLoading, user, token, pathname, isPublicPage, router]);

  // Loading state during SSR / initial auth check
  if (!mounted || isLoading) {
    return (
      <div className="min-h-screen w-full bg-black flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-zinc-400 font-mono">Authenticating ForgeCraft CRM...</span>
        </div>
      </div>
    );
  }

  // If unauthenticated and on protected route, show redirect screen
  if (!isPublicPage && !user && !token) {
    return (
      <div className="min-h-screen w-full bg-black flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-zinc-400 font-mono">Redirecting to login portal...</span>
        </div>
      </div>
    );
  }

  // Public standalone pages (Landing page or Login page)
  if (isPublicPage) {
    return (
      <div className="min-h-screen w-full bg-slate-950 text-slate-100 font-sans">
        {children}
      </div>
    );
  }

  // Authenticated Dashboard Layout with Sidebar & Header
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 text-slate-100 font-sans">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppShellContent>{children}</AppShellContent>
      </AuthProvider>
    </ThemeProvider>
  );
}
