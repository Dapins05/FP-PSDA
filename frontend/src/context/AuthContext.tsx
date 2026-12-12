"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useAlgorithmToast } from "@/context/AlgorithmToastContext";
import type { AuthUser, UserRole } from "@/types/listing";

const STORAGE_KEY = "parisstay_auth_user";

interface AuthContextValue {
  user: AuthUser | null;
  isAuthReady: boolean;
  login: (
    username: string,
    password: string
  ) => Promise<{ ok: boolean; message: string; user?: AuthUser }>;
  register: (
    username: string,
    password: string,
    role?: UserRole
  ) => Promise<{ ok: boolean; message: string; user?: AuthUser }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { pushLoaded, pushNotice } = useAlgorithmToast();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as AuthUser;
        if (parsed?.username && (parsed.role === "user" || parsed.role === "admin")) {
          setUser(parsed);
        }
      }
    } catch {
      // Ignore malformed stored session
    }
    setIsAuthReady(true);
  }, []);

  const login = useCallback(
    async (username: string, password: string) => {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        detail?: string;
        message?: string;
        user?: AuthUser;
        loadedMs?: number;
      };

      if (!res.ok || !data.user) {
        const msg = data.detail ?? "Invalid username or password.";
        pushNotice("Sign in failed", msg, "error");
        return {
          ok: false,
          message: msg,
        };
      }

      setUser(data.user);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data.user));
      pushLoaded(data.loadedMs, "Sign In", "success");
      return {
        ok: true,
        message: data.message ?? "Signed in successfully.",
        user: data.user,
      };
    },
    [pushLoaded, pushNotice]
  );

  const register = useCallback(
    async (username: string, password: string, role: UserRole = "user") => {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, role }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        detail?: string;
        message?: string;
        user?: AuthUser;
        loadedMs?: number;
      };

      if (!res.ok || !data.user) {
        const msg = data.detail ?? "Registration failed.";
        pushNotice("Registration failed", msg, "error");
        return {
          ok: false,
          message: msg,
        };
      }

      setUser(data.user);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data.user));
      pushLoaded(data.loadedMs, "Create Account", "success");
      return {
        ok: true,
        message: data.message ?? "Account created successfully.",
        user: data.user,
      };
    },
    [pushLoaded, pushNotice]
  );

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAuthReady, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
