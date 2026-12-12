"use client";

import React from "react";
import {
  Award,
  BedDouble,
  CheckCircle2,
  Clock,
  Heart,
  Sparkles,
  Star,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useListings } from "@/context/ListingsContext";
import {
  SUBSCORE_FIELDS,
  formatAmenity,
  formatRoomType,
  getListingPhoto,
} from "@/lib/constants";

export function ListingDetailModal() {
  const { user } = useAuth();
  const {
    selectedListingId,
    selectedListingDetail,
    isLoadingDetail,
    setSelectedListingId,
    wishlistIds,
    toggleWishlist,
  } = useListings();

  if (selectedListingId === null) return null;

  if (isLoadingDetail || !selectedListingDetail) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
        onClick={() => setSelectedListingId(null)}
      >
        <div
          className="animate-modal-in w-full max-w-md rounded-[26px] bg-white p-6 text-center shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <p className="text-sm font-bold text-ink">Loading stay details...</p>
        </div>
      </div>
    );
  }

  const { listing, distances, landmarkEtas, areaAvgPrice, diffVsAreaPct } =
    selectedListingDetail;
  const isSaved = wishlistIds.includes(listing.id);
  const diffVsArea = diffVsAreaPct ?? listing.diffVsAreaPct ?? 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
      onClick={() => setSelectedListingId(null)}
    >
      <div
        className="animate-modal-in max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[28px] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-hairline bg-white/95 px-6 py-4 backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-well px-3 py-1 text-xs font-bold text-ink">
              {listing.neighbourhood}
            </span>
            <span className="rounded-full bg-coral-soft px-3 py-1 text-xs font-bold text-coral">
              {formatRoomType(listing.room_type)}
            </span>
            {listing.host_is_superhost && (
              <span className="inline-flex items-center gap-1 rounded-full bg-well px-3 py-1 text-xs font-bold text-ink">
                <Award className="h-3.5 w-3.5 text-coral" />
                Superhost
              </span>
            )}
            {listing.instant_bookable && (
              <span className="inline-flex items-center gap-1 rounded-full bg-well px-3 py-1 text-xs font-bold text-ink">
                <Zap className="h-3.5 w-3.5 text-coral" />
                Instant Book
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {listing.valueTier && (
            <div className="rounded-[22px] border border-hairline bg-canvas p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                      listing.valueTier === "Great Value"
                        ? "bg-emerald-600 text-white"
                        : listing.valueTier === "Premium"
                          ? "bg-coral-soft text-coral"
                          : "bg-white text-ink border border-hairline"
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {listing.valueTier === "Premium"
                      ? "Premium Stay"
                      : listing.valueTier}
                  </span>
                  <span className="text-xs font-bold text-ink">
                    Value Assessment
                  </span>
                </div>
                <span className="text-xs text-muted">
                  {listing.valueTier === "Great Value"
                    ? "Strong balance of rate, rating, and location"
                    : listing.valueTier === "Premium"
                      ? "Higher-tier pricing relative to comparable stays"
                      : "Priced in line with comparable Paris stays"}
                </span>
              </div>

              {listing.valueReasons && listing.valueReasons.length > 0 && (
                <ul className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {listing.valueReasons.map((reason, idx) => (
                    <li
                      key={`${reason}-${idx}`}
                      className="flex items-start gap-2 rounded-xl bg-white px-3 py-2 text-xs font-medium text-ink"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {user?.role !== "admin" && (
              <button
                type="button"
                onClick={() => toggleWishlist(listing.id)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-hairline bg-white transition-colors hover:bg-well"
                aria-label="Save to favorites"
              >
                <Heart
                  className={`h-4 w-4 ${
                    isSaved ? "fill-coral text-coral" : "text-ink"
                  }`}
                />
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedListingId(null)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-hairline bg-white hover:bg-well"
              aria-label="Close details"
            >
              <X className="h-4 w-4 text-ink" />
            </button>
          </div>
        </div>

        <div className="space-y-6 p-6">
          <div className="aspect-[16/9] w-full overflow-hidden rounded-[20px] bg-well">
            <img
              src={getListingPhoto(listing.room_type, listing.id)}
              alt={listing.name}
              className="h-full w-full object-cover"
            />
          </div>

          <div>
            <h2 className="text-xl font-extrabold leading-snug text-ink sm:text-2xl">
              {listing.name}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {listing.property_type} · Minimum {listing.minimum_nights}{" "}
              {listing.minimum_nights === 1 ? "night" : "nights"}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-[20px] bg-well p-4 sm:grid-cols-3">
            <div>
              <div className="text-xs font-semibold text-muted">
                Nightly Rate
              </div>
              <div className="mt-0.5 text-2xl font-extrabold text-ink">
                €{listing.price.toFixed(0)}
              </div>
              <div
                className={`mt-0.5 text-xs font-bold ${
                  diffVsArea <= 0 ? "text-emerald-700" : "text-coral"
                }`}
              >
                {diffVsArea <= 0
                  ? `${Math.abs(diffVsArea).toFixed(0)}% below district avg (€${areaAvgPrice.toFixed(0)})`
                  : `+${diffVsArea.toFixed(0)}% above district avg (€${areaAvgPrice.toFixed(0)})`}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-muted">
                Overall Rating
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-2xl font-extrabold text-ink">
                <Star className="h-5 w-5 fill-coral text-coral" />
                {typeof listing.ratingStars === "number"
                  ? listing.ratingStars.toFixed(2)
                  : "—"}
              </div>
              <div className="mt-0.5 text-xs text-muted">
                {listing.review_scores_rating > 0
                  ? `Score ${listing.review_scores_rating.toFixed(0)} / 100`
                  : "No reviews yet"}
              </div>
            </div>

            <div className="flex flex-col justify-center gap-1.5 text-xs font-semibold text-ink">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-coral" />
                <span>
                  Up to {listing.accommodates}{" "}
                  {listing.accommodates === 1 ? "guest" : "guests"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <BedDouble className="h-4 w-4 text-ink" />
                <span>
                  {listing.bedrooms > 0
                    ? `${listing.bedrooms} ${listing.bedrooms === 1 ? "bedroom" : "bedrooms"}`
                    : "Studio"}
                </span>
              </div>
            </div>
          </div>

          {listing.valueTier && (
            <div className="rounded-[22px] border border-hairline bg-canvas p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                      listing.valueTier === "Great Value"
                        ? "bg-emerald-600 text-white"
                        : listing.valueTier === "Premium"
                          ? "bg-coral-soft text-coral"
                          : "bg-white text-ink border border-hairline"
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {listing.valueTier === "Premium"
                      ? "Premium Stay"
                      : listing.valueTier}
                  </span>
                  <span className="text-xs font-bold text-ink">
                    Value Assessment
                  </span>
                </div>
                <span className="text-xs text-muted">
                  {listing.valueTier === "Great Value"
                    ? "Strong balance of rate, rating, and location"
                    : listing.valueTier === "Premium"
                      ? "Higher-tier pricing relative to comparable stays"
                      : "Priced in line with comparable Paris stays"}
                </span>
              </div>

              {listing.valueReasons && listing.valueReasons.length > 0 && (
                <ul className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {listing.valueReasons.map((reason, idx) => (
                    <li
                      key={`${reason}-${idx}`}
                      className="flex items-start gap-2 rounded-xl bg-white px-3 py-2 text-xs font-medium text-ink"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {user?.role !== "admin" && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-hairline bg-canvas px-5 py-4">
              <div>
                <div className="text-xs font-semibold text-muted">
                  Like this Paris stay?
                </div>
                <div className="mt-0.5 text-sm font-bold text-ink">
                  €{listing.price.toFixed(0)}{" "}
                  <span className="font-normal text-muted">/ night</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => toggleWishlist(listing.id)}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition-all active:scale-95 ${
                  isSaved
                    ? "border border-coral/35 bg-coral-soft text-coral hover:bg-coral hover:text-white"
                    : "bg-coral text-white shadow-[0_6px_18px_rgba(255,56,92,0.28)] hover:bg-coral-dark"
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`}
                />
                <span>{isSaved ? "Saved in Favorites" : "Add to Favorites"}</span>
              </button>
            </div>
          )}

          <div>
            <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-muted">
              Estimated Travel Time to Landmarks
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {Object.keys(distances).map((lm) => {
                const etaInfo = landmarkEtas?.[lm];
                const km = etaInfo?.km ?? distances[lm];
                const etaShort = etaInfo?.etaShort ?? `${km.toFixed(1)} km`;
                return (
                  <div
                    key={lm}
                    className="rounded-2xl border border-hairline bg-white p-3.5"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-ink">
                      <Clock className="h-3.5 w-3.5 text-coral" />
                      <span>{lm}</span>
                    </div>
                    <div className="mt-1 text-base font-extrabold text-ink">
                      {etaShort}
                    </div>
                    <div className="text-[11px] text-muted">
                      ±{km.toFixed(1)} km straight-line
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {listing.review_scores_rating > 0 && (
            <div>
              <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-muted">
                Quality Breakdown (0–10 Scale)
              </h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {SUBSCORE_FIELDS.map(({ key, label }) => {
                  const score = listing[key];
                  const pct = Math.min(100, Math.max(0, (score / 10) * 100));
                  return (
                    <div
                      key={key}
                      className="rounded-2xl border border-hairline p-3"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-ink">
                        <span>{label}</span>
                        <span className="font-extrabold">
                          {score > 0 ? score.toFixed(1) : "—"}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-well">
                        <div
                          className="h-full rounded-full bg-coral"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-muted">
              Amenities ({listing.amenities.length})
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {listing.amenities.slice(0, 24).map((am) => (
                <span
                  key={am}
                  className="inline-flex items-center gap-1 rounded-full bg-well px-3 py-1 text-xs font-medium text-ink"
                >
                  <CheckCircle2 className="h-3 w-3 text-coral" />
                  {formatAmenity(am)}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
