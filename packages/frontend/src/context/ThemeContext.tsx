"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type ThemeMode = "light" | "dark" | "system";
export type ThemeAccent = "indigo" | "emerald" | "blue" | "violet" | "rose" | "amber" | "slate";

interface ThemeContextType {
  mode: ThemeMode;
  accent: ThemeAccent;
  setMode: (mode: ThemeMode) => void;
  setAccent: (accent: ThemeAccent) => void;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const THEME_ACCENTS: { id: ThemeAccent; name: string; hex: string; class: string }[] = [
  { id: "indigo", name: "Indigo Executive", hex: "#6366f1", class: "accent-indigo" },
  { id: "emerald", name: "Emerald Forge", hex: "#10b981", class: "accent-emerald" },
  { id: "blue", name: "Sapphire Enterprise", hex: "#3b82f6", class: "accent-blue" },
  { id: "violet", name: "Royal Violet", hex: "#8b5cf6", class: "accent-violet" },
  { id: "rose", name: "Crimson Rose", hex: "#f43f5e", class: "accent-rose" },
  { id: "amber", name: "Industrial Amber", hex: "#f59e0b", class: "accent-amber" },
  { id: "slate", name: "Tactical Slate", hex: "#64748b", class: "accent-slate" },
];

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("dark");
  const [accent, setAccentState] = useState<ThemeAccent>("indigo");
  const [isDark, setIsDark] = useState<boolean>(true);

  useEffect(() => {
    const savedMode = (localStorage.getItem("crm_theme_mode") as ThemeMode) || "dark";
    const savedAccent = (localStorage.getItem("crm_theme_accent") as ThemeAccent) || "indigo";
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
