"use client";

import React from "react";
import { RotateCcw } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="rounded-[24px] border border-dashed border-[#D6D3CB] bg-white p-10 text-center">
      <p className="text-sm font-bold text-ink">{title}</p>
      <p className="mt-1 text-xs text-muted">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-coral px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-coral-dark"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
}
