"use client";

import React from "react";
import { Clock, Sparkles, Star, Tag } from "lucide-react";
import { StatCard } from "@/components/ui";
import { useListings } from "@/context/ListingsContext";

export function KpiStrip() {
  const { totalListings, kpi, filters } = useListings();

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard
        label="Matching Stays"
        value={kpi.totalMatches.toLocaleString("en-US")}
        helper={`of ${totalListings.toLocaleString("en-US")} properties`}
        badgeText={`${kpi.pctTotal.toFixed(1)}%`}
        badgeTone="red"
        icon={<Sparkles className="h-3.5 w-3.5 text-coral" />}
      />

      <StatCard
        label="Avg. Nightly Price"
        value={`€${kpi.avgPrice.toFixed(0)}`}
        badgeText={
          kpi.totalMatches === 0
            ? undefined
            : kpi.diffPctVsParis <= 0
              ? `Save ${Math.abs(kpi.diffPctVsParis).toFixed(0)}% vs Paris`
              : `+${kpi.diffPctVsParis.toFixed(0)}% vs Paris`
        }
        badgeTone={kpi.diffPctVsParis <= 0 ? "positive" : "red"}
        icon={<Tag className="h-3.5 w-3.5 text-ink" />}
      />

      <StatCard
        label="Average Rating"
        value={
          typeof kpi.avgRatingStars === "number"
            ? `★ ${kpi.avgRatingStars.toFixed(2)}`
            : "—"
        }
        helper={
          kpi.avgRating > 0
            ? `${kpi.avgRating.toFixed(1)}/100 (${kpi.ratedCount})`
            : "No reviews yet"
        }
        icon={<Star className="h-3.5 w-3.5 fill-coral text-coral" />}
      />

      <StatCard
        label={`Fastest to ${filters.landmark}`}
        value={kpi.nearestEtaShort ?? "—"}
        helper={
          kpi.nearestKm !== null
            ? `Nearest estimated route (${kpi.nearestKm.toFixed(1)} km)`
            : undefined
        }
        icon={<Clock className="h-3.5 w-3.5 text-coral" />}
      />
    </div>
  );
}
