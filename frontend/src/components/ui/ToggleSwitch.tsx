"use client";

import React from "react";

interface ToggleSwitchProps {
  label: string;
  count?: number | string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  accent?: "red" | "dark";
}

export function ToggleSwitch({
  label,
  count,
  checked,
  onChange,
  accent = "red",
}: ToggleSwitchProps) {
  const trackColor = checked
    ? accent === "dark"
      ? "bg-ink"
      : "bg-coral"
    : "bg-[#DFDDD6]";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 py-1 text-left"
    >
      <span className="text-xs font-medium text-ink">
        {label}
        {count !== undefined && (
          <span className="ml-1.5 text-[11px] font-normal text-muted">
            {count}
          </span>
        )}
      </span>

      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${trackColor}`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
            checked ? "translate-x-[18px]" : "translate-x-0.5"
          }`}
        />
      </span>
    </button>
  );
}
