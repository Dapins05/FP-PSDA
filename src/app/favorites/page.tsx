"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Heart, RotateCcw } from "lucide-react";
import { ListingCard } from "@/components/ListingCard";
import { RoleGuard } from "@/components/RoleGuard";
import { EmptyState, SectionHero } from "@/components/ui";
import { useListings } from "@/context/ListingsContext";

export default function FavoritesPage() {
  const { favoriteItems, undoLastFavorite } = useListings();
  const [undoBusy, setUndoBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleUndo = async () => {
    setUndoBusy(true);
    const res = await undoLastFavorite();
    setUndoBusy(false);
    setFeedback(res.message);
  };

  return (
    <RoleGuard allowedRole="user" redirectReason="favorites">
      <div className="min-h-screen bg-transparent">
        <div className="mx-auto max-w-[1380px] space-y-6 px-4 pb-12 pt-3 sm:px-6 lg:px-8">
          <SectionHero
            breadcrumb="My Collection"
            title="Saved Favorites"
            description="Your most recently saved Paris stays appear first."
            rightSlot={
              <button
                type="button"
                disabled={undoBusy || favoriteItems.length === 0}
                onClick={handleUndo}
                className="inline-flex items-center gap-2 rounded-full bg-coral px-5 py-2.5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(255,56,92,0.28)] transition-all hover:bg-coral-dark active:scale-95 disabled:pointer-events-none disabled:opacity-45"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Remove Last Saved</span>
              </button>
            }
          />

          {feedback && (
            <div className="rounded-[18px] border border-hairline bg-white px-4 py-2.5 text-xs font-semibold text-ink shadow-xs">
              {feedback}
            </div>
          )}

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Heart className="h-4 w-4 fill-coral text-coral" />
                <h2 className="text-base font-extrabold text-ink">
                  Saved Stays ({favoriteItems.length})
                </h2>
              </div>
              <Link
                href="/"
                className="text-xs font-bold text-coral hover:underline"
              >
                + Explore Stays
              </Link>
            </div>

            {favoriteItems.length === 0 ? (
              <EmptyState
                title="No saved stays yet"
                description="Click the heart icon on any stay in Explore to save it here."
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {favoriteItems.map((listing, idx) => (
                  <div key={listing.id} className="space-y-1.5">
                    <div className="flex items-center justify-between px-2 text-[11px] font-bold">
                      <span
                        className={idx === 0 ? "text-coral" : "text-muted"}
                      >
                        {idx === 0
                          ? "Most recently saved"
                          : `Saved #${idx + 1}`}
                      </span>
                    </div>
                    <ListingCard listing={listing} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </RoleGuard>
  );
}
