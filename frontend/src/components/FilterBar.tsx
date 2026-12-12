"use client";

import React, { useMemo, useState } from "react";
import { MapPin, RotateCcw, Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import {
  CustomDropdown,
  PillButton,
  RangeProgressFilter,
  SurfaceCard,
  ToggleSwitch,
} from "@/components/ui";
import { useListings } from "@/context/ListingsContext";
import {
  AMENITY_OPTIONS,
  formatAmenity,
  formatRoomType,
} from "@/lib/constants";
import type { LandmarkName, RoomTypeOption } from "@/types/listing";

const BUDGET_PRESETS = [
  { label: "All Prices", value: 1000 },
  { label: "Max €75", value: 75 },
  { label: "Max €100", value: 100 },
  { label: "Max €150", value: 150 },
  { label: "Max €250", value: 250 },
  { label: "Max €500", value: 500 },
];

const GUEST_OPTIONS = [1, 2, 3, 4, 6, 8].map((g) => ({
  value: g,
  label: `${g}+ ${g === 1 ? "guest" : "guests"}`,
}));

const RATING_OPTIONS = [
  { value: 0, label: "All Ratings" },
  { value: 80, label: "80+ / 100" },
  { value: 90, label: "90+ / 100" },
  { value: 95, label: "95+ / 100" },
];

export function FilterBar() {
  const {
    filters,
    updateFilter,
    allDistricts,
    landmarks,
    roomTypeDistribution,
    priceDistribution,
    clickedPriceBucket,
    toggleClickedPriceBucket,
    resetAllFilters,
  } = useListings();
  const [showMore, setShowMore] = useState(false);

  const toggleAmenity = (amenity: string) => {
    const exists = filters.requiredAmenities.includes(amenity);
    const next = exists
      ? filters.requiredAmenities.filter((a) => a !== amenity)
      : [...filters.requiredAmenities, amenity];
    updateFilter("requiredAmenities", next);
  };

  const districtOptions = useMemo(
    () => [
      {
        value: "All Districts",
        label: `All Districts (${allDistricts.length})`,
      },
      ...allDistricts.map((dist) => ({ value: dist, label: dist })),
    ],
    [allDistricts]
  );

  const landmarkOptions = useMemo(
    () =>
      Object.keys(landmarks).map((lm) => ({
        value: lm as LandmarkName,
        label: lm,
        sublabel: landmarks[lm].subtitle,
      })),
    [landmarks]
  );

  const priceProgressItems = useMemo(() => {
    const maxCount = Math.max(1, ...priceDistribution.map((b) => b.jumlah));
    return priceDistribution.slice(0, 6).map((b) => ({
      id: b.batas,
      label: b.label,
      count: b.jumlah,
      ratio: b.jumlah / maxCount,
    }));
  }, [priceDistribution]);

  const extraCount =
    (filters.minGuests > 1 ? 1 : 0) +
    (filters.minRating > 0 ? 1 : 0) +
    (filters.superhostOnly ? 1 : 0) +
    (filters.instantOnly ? 1 : 0) +
    (clickedPriceBucket !== null ? 1 : 0) +
    filters.requiredAmenities.length;

  const hasAnyFilter =
    filters.query.length > 0 ||
    filters.area !== "All Districts" ||
    filters.roomType !== "All Types" ||
    filters.maxPrice !== 1000 ||
    filters.greatValueOnly ||
    extraCount > 0;

  return (
    <SurfaceCard padding="sm" className="relative z-30 rounded-[22px]">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="flex items-center gap-2 rounded-full bg-well px-3.5 py-2 transition-all duration-200 focus-within:bg-white focus-within:ring-2 focus-within:ring-coral/30">
            <Search className="h-3.5 w-3.5 shrink-0 text-coral" />
            <input
              id="main-search-input"
              type="text"
              value={filters.query}
              onChange={(e) => updateFilter("query", e.target.value)}
              placeholder="Search stays or districts..."
              className="w-full bg-transparent text-xs font-medium text-ink placeholder:text-muted focus:outline-none"
            />
            {filters.query.length > 0 && (
              <button
                type="button"
                onClick={() => updateFilter("query", "")}
                className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-muted transition-transform hover:scale-110 hover:text-ink"
                aria-label="Clear search query"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-2">
          <CustomDropdown
            value={filters.area}
            options={districtOptions}
            onChange={(val) => updateFilter("area", val)}
            fullWidth
            ariaLabel="Select district"
          />
        </div>

        <div className="lg:col-span-2">
          <CustomDropdown
            value={filters.maxPrice}
            options={BUDGET_PRESETS}
            onChange={(val) => updateFilter("maxPrice", val)}
            fullWidth
            ariaLabel="Select price limit"
          />
        </div>

        <div className="lg:col-span-2">
          <CustomDropdown
            value={filters.landmark}
            options={landmarkOptions}
            onChange={(val) => updateFilter("landmark", val)}
            prefix="To"
            icon={<MapPin className="h-3.5 w-3.5" />}
            fullWidth
            align="right"
            ariaLabel="Travel time to landmark"
          />
        </div>

        <div className="flex items-center gap-2 lg:col-span-2">
          <button
            type="button"
            onClick={() => setShowMore((prev) => !prev)}
            className={`group inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-95 ${
              showMore || extraCount > 0
                ? "border-coral bg-coral text-white shadow-[0_4px_14px_rgba(255,56,92,0.28)]"
                : "border-hairline bg-white text-ink hover:border-coral/40 hover:text-coral"
            }`}
          >
            <SlidersHorizontal
              className={`h-3.5 w-3.5 transition-transform duration-300 ${
                showMore ? "rotate-90" : "group-hover:rotate-12"
              }`}
            />
            <span>Filters</span>
            {extraCount > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                  showMore || extraCount > 0
                    ? "bg-white text-coral"
                    : "bg-coral text-white"
                }`}
              >
                {extraCount}
              </span>
            )}
          </button>

          {hasAnyFilter && (
            <button
              type="button"
              onClick={resetAllFilters}
              title="Reset all filters"
              aria-label="Reset all filters"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-well text-muted transition-all duration-200 hover:-rotate-45 hover:bg-ink hover:text-white active:scale-90"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="no-scrollbar mt-2 flex items-center gap-1.5 overflow-x-auto py-0.5">
        <PillButton
          label="All Types"
          active={filters.roomType === "All Types"}
          variant="soft"
          onClick={() => updateFilter("roomType", "All Types")}
          className="px-3 py-1 text-[11px]"
        />
        <PillButton
          label="Great Value"
          icon={<Sparkles className="h-3 w-3" />}
          active={filters.greatValueOnly}
          variant="dark"
          onClick={() => updateFilter("greatValueOnly", !filters.greatValueOnly)}
          className={`px-3 py-1 text-[11px] ${
            filters.greatValueOnly
              ? "!border-emerald-600 !bg-emerald-600 !text-white"
              : "!border-emerald-200 !bg-emerald-50/70 !text-emerald-800 hover:!border-emerald-400 hover:!bg-emerald-100"
          }`}
        />
        {roomTypeDistribution.map((rt) => (
          <PillButton
            key={rt.roomType}
            label={formatRoomType(rt.roomType)}
            count={rt.count}
            active={filters.roomType === rt.roomType}
            variant="soft"
            onClick={() =>
              updateFilter(
                "roomType",
                (filters.roomType === rt.roomType
                  ? "All Types"
                  : rt.roomType) as RoomTypeOption
              )
            }
            className="px-3 py-1 text-[11px]"
          />
        ))}
      </div>

      <div
        className={`grid transition-[grid-template-rows,opacity,margin] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          showMore
            ? "mt-3 grid-rows-[1fr] opacity-100"
            : "pointer-events-none mt-0 grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className={showMore ? "overflow-visible" : "overflow-hidden"}>
          <div className="grid grid-cols-1 gap-3 rounded-[18px] bg-canvas p-3.5 md:grid-cols-3">
            <div className="rounded-2xl bg-white p-3.5">
              <div className="mb-2 text-xs font-bold text-ink">
                Price Range (Click to Filter)
              </div>
              <RangeProgressFilter
                items={priceProgressItems}
                activeId={clickedPriceBucket}
                onSelect={(id) => toggleClickedPriceBucket(Number(id))}
              />
            </div>

            <div className="flex flex-col justify-center gap-3 rounded-2xl bg-white p-3.5">
              <div>
                <div className="mb-1.5 text-[11px] font-bold text-muted">
                  Minimum Guests
                </div>
                <CustomDropdown
                  value={filters.minGuests}
                  options={GUEST_OPTIONS}
                  onChange={(val) => updateFilter("minGuests", val)}
                  fullWidth
                  ariaLabel="Minimum guests"
                />
              </div>

              <div>
                <div className="mb-1.5 text-[11px] font-bold text-muted">
                  Minimum Rating
                </div>
                <CustomDropdown
                  value={filters.minRating}
                  options={RATING_OPTIONS}
                  onChange={(val) => updateFilter("minRating", val)}
                  fullWidth
                  ariaLabel="Minimum rating"
                />
              </div>
            </div>

            <div className="flex flex-col justify-between gap-2.5 rounded-2xl bg-white p-3.5">
              <div className="space-y-1">
                <div className="mb-1 text-xs font-bold text-ink">
                  Stay Preferences
                </div>
                <ToggleSwitch
                  label="Superhost Only"
                  checked={filters.superhostOnly}
                  onChange={(val) => updateFilter("superhostOnly", val)}
                />
                <ToggleSwitch
                  label="Instant Book"
                  checked={filters.instantOnly}
                  onChange={(val) => updateFilter("instantOnly", val)}
                  accent="dark"
                />
              </div>

              <div>
                <div className="mb-1.5 text-xs font-bold text-ink">
                  Must-Have Amenities
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {AMENITY_OPTIONS.slice(0, 5).map((am) => (
                    <PillButton
                      key={am}
                      label={formatAmenity(am)}
                      active={filters.requiredAmenities.includes(am)}
                      variant="dark"
                      onClick={() => toggleAmenity(am)}
                      className="px-2.5 py-1 text-[11px]"
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </SurfaceCard>
  );
}
