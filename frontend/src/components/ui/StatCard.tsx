"use client";

import React from "react";

interface StatCardProps {
  label: string;
  value: string;
  helper?: string;
  badgeText?: string;
  badgeTone?: "red" | "positive" | "neutral";
  icon?: React.ReactNode;
}

export function StatCard({
  label,
  value,
  helper,
  badgeText,
  badgeTone = "neutral",
  icon,
}: StatCardProps) {
  const badgeClass =
    badgeTone === "red"
      ? "bg-coral-soft text-coral"
      : badgeTone === "positive"
        ? "bg-emerald-50 text-emerald-700"
        : "bg-well text-muted";

  return (
    <div className="rounded-[22px] border border-hairline bg-white p-4 shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-muted">
        <span className="truncate">{label}</span>
        {icon && <span className="shrink-0">{icon}</span>}
      </div>

      <div className="mt-2 text-2xl font-extrabold tracking-tight text-ink">
        {value}
      </div>

      <div className="mt-1.5 flex items-center gap-2">
        {badgeText && (
          <span
            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badgeClass}`}
          >
            {badgeText}
          </span>
        )}
        {helper && <span className="truncate text-xs text-muted">{helper}</span>}
      </div>
    </div>
  );
}
