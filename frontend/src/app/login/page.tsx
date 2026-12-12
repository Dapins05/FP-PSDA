"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lock, User } from "lucide-react";
import { SurfaceCard } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";

export default function LoginPage() {
  const { user, isAuthReady, login, register } = useAuth();
  const router = useRouter();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthReady && user) {
      router.replace(user.role === "admin" ? "/admin" : "/");
    }
  }, [isAuthReady, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    const res =
      mode === "login"
        ? await login(username, password)
        : await register(username, password, "user");

    setSubmitting(false);
    if (!res.ok || !res.user) {
      setErrorMsg(res.message);
      return;
    }

    router.push(res.user.role === "admin" ? "/admin" : "/");
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <Link
            href="/"
            className="inline-block text-3xl font-extrabold tracking-tight text-ink transition-opacity hover:opacity-80"
          >
            ParisStay<span className="text-coral">.</span>
          </Link>
          <p className="mt-1 text-xs font-medium text-muted">
            Sign in to save your favorite Paris stays
          </p>
        </div>

        <SurfaceCard padding="lg" className="rounded-[28px]">
          <div className="mb-5 grid grid-cols-2 rounded-full bg-well p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setErrorMsg(null);
              }}
              className={`rounded-full py-2 transition-all ${
                mode === "login"
                  ? "bg-white text-ink shadow-sm"
                  : "text-muted hover:text-ink"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setErrorMsg(null);
              }}
              className={`rounded-full py-2 transition-all ${
                mode === "register"
                  ? "bg-white text-ink shadow-sm"
                  : "text-muted hover:text-ink"
              }`}
            >
              Create account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-ink">
                Username
              </label>
              <div className="flex items-center gap-2.5 rounded-full bg-well px-4 py-2.5 focus-within:bg-white focus-within:ring-2 focus-within:ring-coral/30">
                <User className="h-4 w-4 text-muted" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  className="w-full bg-transparent text-xs font-semibold text-ink placeholder:text-muted focus:outline-none sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-ink">
                Password
              </label>
              <div className="flex items-center gap-2.5 rounded-full bg-well px-4 py-2.5 focus-within:bg-white focus-within:ring-2 focus-within:ring-coral/30">
                <Lock className="h-4 w-4 text-muted" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-transparent text-xs font-semibold text-ink placeholder:text-muted focus:outline-none sm:text-sm"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-2xl bg-coral-soft px-3.5 py-2.5 text-xs font-semibold text-coral">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-coral py-3 text-xs font-bold text-white shadow-[0_6px_18px_rgba(255,56,92,0.28)] transition-all hover:bg-coral-dark active:scale-[0.98] disabled:opacity-60 sm:text-sm"
            >
              {submitting
                ? "Please wait..."
                : mode === "login"
                  ? "Sign in"
                  : "Create account"}
            </button>
          </form>

          <div className="mt-5 border-t border-hairline pt-4 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-muted transition-colors hover:text-coral"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Explore</span>
            </Link>
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
