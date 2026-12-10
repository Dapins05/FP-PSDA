"use client";

import React from "react";
import { ArrowUpRight, Star } from "lucide-react";

interface SpotlightPillCardProps {
  eyebrow?: string;
  title: string;
  subtitle: string;
  priceText: string;
  metricBadge?: string;
  onClick: () => void;
}

export function SpotlightPillCard({
  eyebrow = "Top Pick",
  title,
  subtitle,
  priceText,
  metricBadge,
  onClick,
}: SpotlightPillCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full max-w-[330px] items-center justify-between gap-3 rounded-[22px] border border-hairline bg-white p-2.5 pl-3.5 text-left shadow-[0_8px_28px_rgba(15,23,42,0.06)] transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(255,56,92,0.12)]"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-coral">
            {eyebrow}
          </span>
          {metricBadge && (
            <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-ink">
              <Star className="h-3 w-3 fill-coral text-coral" />
              {metricBadge}
            </span>
          )}
        </div>
        <div className="mt-0.5 truncate text-xs font-bold text-ink">
          {title}
        </div>
        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted">
          <span className="truncate">{subtitle}</span>
          <span className="shrink-0 font-bold text-ink">{priceText}</span>
        </div>
      </div>

      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-coral text-white shadow-sm transition-transform group-hover:scale-105 group-hover:bg-coral-dark">
        <ArrowUpRight className="h-4 w-4" />
      </span>
    </button>
  );
}
