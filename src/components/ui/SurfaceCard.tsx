"use client";

import React from "react";

interface SurfaceCardProps {
  title?: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  padding?: "sm" | "md" | "lg";
  className?: string;
  children: React.ReactNode;
}

const PAD_MAP = {
  sm: "p-3.5",
  md: "p-5",
  lg: "p-6",
};

export function SurfaceCard({
  title,
  subtitle,
  headerRight,
  padding = "md",
  className = "",
  children,
}: SurfaceCardProps) {
  return (
    <section
      className={`rounded-[26px] border border-hairline bg-white shadow-[0_2px_18px_rgba(15,23,42,0.04)] ${PAD_MAP[padding]} ${className}`}
    >
      {(title || subtitle || headerRight) && (
        <div className="mb-3.5 flex flex-wrap items-start justify-between gap-2">
          <div>
            {title && (
              <h3 className="text-sm font-bold tracking-tight text-ink">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
            )}
          </div>
          {headerRight && <div className="shrink-0">{headerRight}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
