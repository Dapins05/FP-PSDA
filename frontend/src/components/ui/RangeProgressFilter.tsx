"use client";

import React from "react";

export interface RangeProgressItem {
  id: string | number;
  label: string;
  count: number;
  ratio: number;
}

interface RangeProgressFilterProps {
  items: RangeProgressItem[];
  activeId: string | number | null;
  onSelect: (id: string | number) => void;
}

export function RangeProgressFilter({
  items,
  activeId,
  onSelect,
}: RangeProgressFilterProps) {
  if (items.length === 0) {
    return (
      <div className="text-xs text-muted">No price range data available.</div>
    );
  }

  return (
    <div className="space-y-2">
      {items.map((item) => {
        const isActive = activeId === item.id;
        const widthPct = Math.max(6, Math.min(100, Math.round(item.ratio * 100)));

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            className={`group flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1 text-left transition-colors ${
              isActive ? "bg-coral-soft" : "hover:bg-well"
            }`}
          >
            <span
              className={`w-20 shrink-0 text-[11px] font-medium ${
                isActive ? "font-bold text-coral" : "text-ink"
              }`}
            >
              {item.label}
            </span>

            <div className="hatched-track relative h-2 flex-1 overflow-hidden rounded-full">
              <div
                className={`h-full rounded-full transition-all ${
                  isActive
                    ? "bg-coral"
                    : activeId !== null
                      ? "bg-[#C7C4BC]"
                      : "bg-ink/75 group-hover:bg-coral"
                }`}
                style={{ width: `${widthPct}%` }}
              />
            </div>

            <span
              className={`w-8 shrink-0 text-right text-[11px] font-semibold ${
                isActive ? "text-coral" : "text-muted"
              }`}
            >
              {item.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
