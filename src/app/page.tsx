"use client";

import React from "react";
import { CrossFilterBanner } from "@/components/CrossFilterBanner";
import { FilterBar } from "@/components/FilterBar";
import { ListingCard } from "@/components/ListingCard";
import { ParisMap } from "@/components/charts/ParisMap";
import { CustomDropdown, EmptyState, Pagination } from "@/components/ui";
import { useListings } from "@/context/ListingsContext";
import type { SortCriterion } from "@/types/listing";

const SORT_OPTIONS: Array<{ value: SortCriterion; label: string }> = [
  { value: "rating_desc", label: "Top Rated" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "distance_asc", label: "Closest to Landmark" },
];

export default function HomePage() {
  const {
    isLoading,
    loadError,
    kpi,
    recommendations,
    pagination,
    setPage,
    clickedDistrict,
    sortCriterion,
    setSortCriterion,
    resetAllFilters,
  } = useListings();

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen bg-transparent">
      <div className="mx-auto max-w-[1380px] space-y-3.5 px-4 pb-10 pt-3 sm:px-6 lg:px-8">
        <div className="relative z-30 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-baseline gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[28px]">
              Paris Stays
            </h1>
            <span className="text-xs font-medium text-muted">
              {isLoading
                ? "Loading..."
                : `${kpi.totalMatches.toLocaleString("en-US")} stays${
                    clickedDistrict ? ` in ${clickedDistrict}` : ""
                  }`}
            </span>
          </div>

          <CustomDropdown
            value={sortCriterion}
            options={SORT_OPTIONS}
            onChange={(val) => setSortCriterion(val)}
            prefix="Sort by"
            align="right"
            ariaLabel="Sort stays"
          />
        </div>

        <FilterBar />
        <CrossFilterBanner />

        {loadError && (
          <div className="rounded-[18px] border border-coral/30 bg-coral-soft p-3.5 text-sm font-semibold text-coral">
            {loadError}
          </div>
        )}

        <div className="relative z-10 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            {isLoading ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-72 animate-pulse rounded-[22px] border border-hairline bg-white"
                  />
                ))}
              </div>
            ) : recommendations.length === 0 ? (
              <EmptyState
                title="No stays match your criteria"
                description="Try increasing your budget, changing keywords, or resetting filters."
                actionLabel="Reset Filters"
                onAction={resetAllFilters}
              />
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {recommendations.map((listing) => (
                    <ListingCard key={listing.id} listing={listing} />
                  ))}
                </div>

                <Pagination
                  currentPage={pagination.page}
                  totalPages={pagination.totalPages}
                  totalItems={pagination.totalItems}
                  pageSize={pagination.pageSize}
                  onPageChange={handlePageChange}
                />
              </>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-[72px]">
              <ParisMap heightClass="h-[480px]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
