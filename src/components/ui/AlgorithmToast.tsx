"use client";

import React from "react";
import { AlertCircle, CheckCircle2, Clock, Info, X } from "lucide-react";
import { useAlgorithmToast } from "@/context/AlgorithmToastContext";

export function AlgorithmToast() {
  const { latestToast, dismissToast } = useAlgorithmToast();

  if (!latestToast) return null;

  if (latestToast.kind === "notice") {
    const toneClass =
      latestToast.tone === "success"
        ? "border-emerald-500/50 bg-emerald-600 shadow-[0_14px_34px_rgba(5,150,105,0.32)]"
        : latestToast.tone === "error"
          ? "border-red-500/50 bg-red-600 shadow-[0_14px_34px_rgba(220,38,38,0.32)]"
          : "border-pink-400/50 bg-pink-500 shadow-[0_14px_34px_rgba(236,72,153,0.32)]";

    return (
      <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4">
        <div
          key={latestToast.id}
          role={latestToast.tone === "error" ? "alert" : "status"}
          aria-live="polite"
          className={`pointer-events-auto animate-dropdown-in w-full max-w-[340px] rounded-[20px] border p-3.5 text-white backdrop-blur-md ${toneClass}`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              {latestToast.tone === "success" ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-white" />
              ) : latestToast.tone === "error" ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-white" />
              ) : (
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-white" />
              )}
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-white">
                  {latestToast.title}
                </div>
                <div className="mt-0.5 text-xs text-white/90">
                  {latestToast.message}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={dismissToast}
              aria-label="Close notification"
              className="rounded-full p-1 text-white/80 transition-colors hover:bg-white/15 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isSuccess = latestToast.tone === "success";
  const timingClass = isSuccess
    ? "border-emerald-500/50 bg-emerald-600 shadow-[0_14px_34px_rgba(5,150,105,0.32)]"
    : "border-pink-400/50 bg-pink-500 shadow-[0_14px_34px_rgba(236,72,153,0.32)]";

  const formattedMs =
    latestToast.elapsedMs < 1
      ? `${latestToast.elapsedMs.toFixed(3)} ms`
      : `${latestToast.elapsedMs.toFixed(2)} ms`;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <div
        key={latestToast.id}
        role="status"
        aria-live="polite"
        className={`pointer-events-auto animate-dropdown-in w-full max-w-[300px] rounded-[20px] border p-3.5 text-white backdrop-blur-md ${timingClass}`}
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
              {isSuccess ? (
                <CheckCircle2 className="h-3 w-3 text-white" />
              ) : (
                <Clock className="h-3 w-3 text-white" />
              )}
              Loaded at
            </span>
          </div>

          <button
            type="button"
            onClick={dismissToast}
            aria-label="Close notification"
            className="rounded-full p-1 text-white/80 transition-colors hover:bg-white/15 hover:text-white"
          >
            <X className="h-3 w-3" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl bg-white/15 px-3 py-2 text-xs text-white">
          <span className="truncate font-bold text-white">
            {latestToast.featureLabel}
          </span>
          <span className="shrink-0 font-mono text-[11px] font-extrabold text-white">
            {formattedMs}
          </span>
        </div>
      </div>
    </div>
  );
}
