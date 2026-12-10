"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  itemLabel?: string;
  onPageChange: (page: number) => void;
}

function buildPageTokens(
  current: number,
  total: number
): Array<number | "..."> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }

  const tokens: Array<number | "..."> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) tokens.push("...");
  for (let p = start; p <= end; p++) {
    tokens.push(p);
  }
  if (end < total - 1) tokens.push("...");
  tokens.push(total);

  return tokens;
}

export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  itemLabel = "stays",
  onPageChange,
}: PaginationProps) {
  if (totalItems === 0 || totalPages <= 1) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, currentPage * pageSize);
  const tokens = buildPageTokens(currentPage, totalPages);

  return (
    <div className="flex flex-col items-center justify-between gap-3 pt-3 sm:flex-row">
      <div className="text-xs font-medium text-muted">
        Showing <b className="text-ink">{startItem}–{endItem}</b> of{" "}
        <b className="text-ink">{totalItems.toLocaleString("en-US")}</b>{" "}
        {itemLabel}
      </div>

      <nav
        aria-label="Pagination"
        className="flex flex-wrap items-center justify-center gap-1.5"
      >
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label="Previous page"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-hairline bg-white text-ink shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-coral/40 hover:text-coral active:scale-95 disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {tokens.map((tok, idx) =>
          tok === "..." ? (
            <span
              key={`dots-${idx}`}
              className="px-1.5 text-xs font-bold text-muted"
            >
              ...
            </span>
          ) : (
            <button
              key={tok}
              type="button"
              onClick={() => onPageChange(tok)}
              aria-current={tok === currentPage ? "page" : undefined}
              className={`flex h-9 min-w-[36px] items-center justify-center rounded-full border px-3 text-xs font-bold transition-all duration-200 active:scale-95 ${
                tok === currentPage
                  ? "border-coral bg-coral text-white shadow-[0_4px_12px_rgba(255,56,92,0.28)]"
                  : "border-hairline bg-white text-ink hover:-translate-y-0.5 hover:border-coral/40 hover:text-coral hover:shadow-sm"
              }`}
            >
              {tok}
            </button>
          )
        )}

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="Next page"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-hairline bg-white text-ink shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-coral/40 hover:text-coral active:scale-95 disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </nav>
    </div>
  );
}
