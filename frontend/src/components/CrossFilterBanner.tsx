"use client";

import React from "react";
import { X } from "lucide-react";
import { PillButton } from "@/components/ui";
import { useListings } from "@/context/ListingsContext";
import { formatRoomType } from "@/lib/constants";

export function CrossFilterBanner() {
  const {
    clickedDistrict,
    toggleClickedDistrict,
    clickedPriceBucket,
    toggleClickedPriceBucket,
    clickedRoomType,
    toggleClickedRoomType,
    resetChartFilters,
  } = useListings();

  const hasAny =
    clickedDistrict !== null ||
    clickedPriceBucket !== null ||
    clickedRoomType !== null;

  if (!hasAny) return null;

  const bucketLabel =
    clickedPriceBucket === 500
      ? "€500+"
      : clickedPriceBucket !== null
        ? `€${clickedPriceBucket}–€${clickedPriceBucket + 49}`
        : "";

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[18px] border border-coral/25 bg-coral-soft px-4 py-2 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-bold text-coral">Active chart filters:</span>

        {clickedDistrict && (
          <PillButton
            label={`District ${clickedDistrict}`}
            icon={<X className="h-3 w-3 text-coral" />}
            onClick={() => toggleClickedDistrict(clickedDistrict)}
            className="px-3 py-1 text-[11px]"
          />
        )}

        {clickedPriceBucket !== null && (
          <PillButton
            label={`Price ${bucketLabel}`}
            icon={<X className="h-3 w-3 text-coral" />}
            onClick={() => toggleClickedPriceBucket(clickedPriceBucket)}
            className="px-3 py-1 text-[11px]"
          />
        )}

        {clickedRoomType && (
          <PillButton
            label={formatRoomType(clickedRoomType)}
            icon={<X className="h-3 w-3 text-coral" />}
            onClick={() => toggleClickedRoomType(clickedRoomType)}
            className="px-3 py-1 text-[11px]"
          />
        )}
      </div>

      <button
        type="button"
        onClick={resetChartFilters}
        className="font-bold text-coral hover:underline"
      >
        Show All
      </button>
    </div>
  );
}
