"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type ThemeMode = "light" | "dark" | "system";
export type ThemeAccent = "emerald" | "slate" | "amber" | "rose";

interface ThemeContextType {
  mode: ThemeMode;
  accent: ThemeAccent;
  setMode: (mode: ThemeMode) => void;
  setAccent: (accent: ThemeAccent) => void;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const THEME_ACCENTS: { id: ThemeAccent; name: string; hex: string; class: string }[] = [
  { id: "emerald", name: "Pitch Emerald", hex: "#10b981", class: "accent-emerald" },
  { id: "slate", name: "Titanium Zinc", hex: "#71717a", class: "accent-slate" },
  { id: "amber", name: "Industrial Amber", hex: "#f59e0b", class: "accent-amber" },
  { id: "rose", name: "Crimson Forge", hex: "#f43f5e", class: "accent-rose" },
];

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("dark");
  const [accent, setAccentState] = useState<ThemeAccent>("emerald");
  const [isDark, setIsDark] = useState<boolean>(true);

  useEffect(() => {
    const savedMode = (localStorage.getItem("crm_theme_mode") as ThemeMode) || "dark";
    const savedAccent = (localStorage.getItem("crm_theme_accent") as ThemeAccent) || "emerald";
    setModeState(savedMode);
    setAccentState(savedAccent);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const computedDark = mode === "dark" || (mode === "system" && systemDark);

    setIsDark(computedDark);

    if (computedDark) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }

    // Set accent attribute for CSS styling
    root.setAttribute("data-accent", accent);
    localStorage.setItem("crm_theme_mode", mode);
    localStorage.setItem("crm_theme_accent", accent);
  }, [mode, accent]);

  const setMode = (m: ThemeMode) => setModeState(m);
  const setAccent = (a: ThemeAccent) => setAccentState(a);

  return (
    <ThemeContext.Provider value={{ mode, accent, setMode, setAccent, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
