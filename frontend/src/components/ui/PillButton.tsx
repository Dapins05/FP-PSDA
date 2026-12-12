"use client";

import React from "react";
import Link from "next/link";

interface PillButtonProps {
  label: string;
  count?: number | string;
  active?: boolean;
  variant?: "red" | "dark" | "white" | "soft";
  icon?: React.ReactNode;
  onClick?: () => void;
  href?: string;
  className?: string;
}

export function PillButton({
  label,
  count,
  active = false,
  variant = "white",
  icon,
  onClick,
  href,
  className = "",
}: PillButtonProps) {
  let styleClass = "";
  if (active) {
    styleClass =
      variant === "dark"
        ? "bg-ink text-white border-ink shadow-sm"
        : "bg-coral text-white border-coral shadow-[0_4px_14px_rgba(255,56,92,0.28)]";
  } else if (variant === "soft") {
    styleClass =
      "bg-well text-ink border-transparent hover:bg-coral-soft hover:text-coral";
  } else {
    styleClass =
      "bg-white text-ink border-hairline shadow-[0_1px_6px_rgba(15,23,42,0.04)] hover:border-coral/40 hover:text-coral";
  }

  const content = (
    <>
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{label}</span>
      {count !== undefined && (
        <span
          className={`text-[11px] font-semibold transition-colors ${
            active ? "text-white/80" : "text-muted"
          }`}
        >
          {count}
        </span>
      )}
    </>
  );

  const baseClass = `inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] whitespace-nowrap ${styleClass} ${className}`;

  if (href) {
    return (
      <Link href={href} className={baseClass}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={baseClass}>
      {content}
    </button>
  );
}
