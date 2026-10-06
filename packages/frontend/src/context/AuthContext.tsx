"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { User } from "@/types";
import api from "@/lib/api";

export interface Persona {
  label: string;
  role: string;
  email: string;
  user: User;
}

export const DEMO_PERSONAS: Persona[] = [
  {
    label: "Super Admin",
    role: "super_admin",
    email: "admin@crm.internal",
    user: {
      id: "usr-admin-01",
      email: "admin@crm.internal",
      first_name: "Alexander",
      last_name: "Wright",
      full_name: "Alexander Wright",
      department_name: "Executive Management",
      is_active: true,
      is_superadmin: true,
      roles: [{ id: "r-admin", name: "super_admin", display_name: "Super Administrator" }],
      permissions: ["*"],
      theme_mode: "dark",
      theme_accent: "indigo",
    },
  },
  {
    label: "Sales Manager",
    role: "sales",
    email: "sales@crm.internal",
    user: {
      id: "usr-sales-01",
      email: "sales@crm.internal",
      first_name: "Priya",
      last_name: "Sharma",
      full_name: "Priya Sharma",
      department_name: "Sales & Marketing",
      is_active: true,
      is_superadmin: false,
      roles: [{ id: "r-sales", name: "sales", display_name: "Sales Manager" }],
      permissions: ["sales_order:read", "sales_order:create", "sales_order:update", "customer:read", "customer:create"],
      theme_mode: "dark",
      theme_accent: "blue",
    },
  },
  {
    label: "Lead CAD Engineer",
    role: "design",
    email: "design@crm.internal",
    user: {
      id: "usr-design-01",
      email: "design@crm.internal",
      first_name: "Marcus",
      last_name: "Vance",
      full_name: "Marcus Vance",
      department_name: "Design & Engineering",
      is_active: true,
      is_superadmin: false,
      roles: [{ id: "r-design", name: "design", display_name: "Design Engineer" }],
      permissions: ["design:read", "design:create", "design:update", "design:approve", "task:read", "task:update"],
      theme_mode: "dark",
      theme_accent: "violet",
    },
  },
  {
    label: "Store / Warehouse Head",
    role: "store",
    email: "store@crm.internal",
    user: {
      id: "usr-store-01",
      email: "store@crm.internal",
      first_name: "Daniel",
      last_name: "Craig",
      full_name: "Daniel Craig",
      department_name: "Raw Material Stores",
      is_active: true,
      is_superadmin: false,
      roles: [{ id: "r-store", name: "store", display_name: "Store Manager" }],
      permissions: ["inventory:read", "inventory:receive", "inventory:issue", "bom:read", "task:read"],
      theme_mode: "dark",
      theme_accent: "amber",
    },
  },
  {
    label: "Production Plant Supervisor",
    role: "production",
    email: "production@crm.internal",
    user: {
      id: "usr-prod-01",
      email: "production@crm.internal",
      first_name: "Vikram",
      last_name: "Patil",
      full_name: "Vikram Patil",
      department_name: "Manufacturing Floor",
      is_active: true,
      is_superadmin: false,
      roles: [{ id: "r-prod", name: "production", display_name: "Production Supervisor" }],
      permissions: ["production:read", "production:start", "production:complete", "task:read", "task:update"],
      theme_mode: "dark",
      theme_accent: "emerald",
    },
  },
  {
    label: "Quality Lead (QC)",
    role: "qc",
    email: "qc@crm.internal",
    user: {
      id: "usr-qc-01",
      email: "qc@crm.internal",
      first_name: "Elena",
      last_name: "Rostova",
      full_name: "Elena Rostova",
      department_name: "Quality Assurance",
      is_active: true,
      is_superadmin: false,
      roles: [{ id: "r-qc", name: "qc", display_name: "Quality Lead" }],
      permissions: ["qc:read", "qc:inspect", "qc:approve", "qc:reject", "qc:rework"],
      theme_mode: "dark",
      theme_accent: "rose",
    },
  },
];

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<boolean>;
  logout: () => void;
  switchPersona: (persona: Persona) => void;
  hasPermission: (permission: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(DEMO_PERSONAS[0].user);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Initialize from storage or backend
  const checkAuth = useCallback(async () => {
    setIsLoading(true);
    const storedToken = localStorage.getItem("crm_access_token");
    const storedUser = localStorage.getItem("crm_user_profile");

    if (storedToken) {
      setToken(storedToken);
      try {
        const res = await api.get("/auth/me");
        if (res.data?.data) {
          setUser(res.data.data);
          localStorage.setItem("crm_user_profile", JSON.stringify(res.data.data));
          setIsLoading(false);
          return;
        }
      } catch {
        // Fallback to cached profile if offline
        if (storedUser) {
          try {
            setUser(JSON.parse(storedUser));
          } catch {
            setUser(DEMO_PERSONAS[0].user);
          }
        }
      }
    } else if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        setUser(DEMO_PERSONAS[0].user);
      }
    } else {
      // Default to Super Admin persona for instant ready state
      setUser(DEMO_PERSONAS[0].user);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const login = async (email: string, pass: string): Promise<boolean> => {
    try {
      const res = await api.post("/auth/login", { email, password: pass });
      const { access_token, refresh_token } = res.data.data;
      localStorage.setItem("crm_access_token", access_token);
      localStorage.setItem("crm_refresh_token", refresh_token);
      setToken(access_token);

      const meRes = await api.get("/auth/me");
      setUser(meRes.data.data);
      localStorage.setItem("crm_user_profile", JSON.stringify(meRes.data.data));
      return true;
    } catch {
      // Check demo accounts for offline fallback
      const found = DEMO_PERSONAS.find((p) => p.email === email);
      if (found) {
        switchPersona(found);
        return true;
      }
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem("crm_access_token");
    localStorage.removeItem("crm_refresh_token");
    localStorage.removeItem("crm_user_profile");
    setUser(null);
    setToken(null);
  };

  const switchPersona = (persona: Persona) => {
    setUser(persona.user);
    localStorage.setItem("crm_user_profile", JSON.stringify(persona.user));
  };

  const hasPermission = (permission: string): boolean => {
    if (!user) return false;
    if (user.is_superadmin) return true;
    if (user.permissions.includes("*")) return true;
    return user.permissions.includes(permission);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        logout,
        switchPersona,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
