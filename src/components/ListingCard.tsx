"use client";

import React from "react";
import { CatalogCard } from "@/components/ui";
import { useListings } from "@/context/ListingsContext";
import {
  formatAmenity,
  formatRoomType,
  getListingPhoto,
} from "@/lib/constants";
import type { ListingWithDistance } from "@/types/listing";

const FEATURED_AMENITIES = ["Wifi", "Kitchen", "Washer", "Elevator"];

interface ListingCardProps {
  listing: ListingWithDistance;
  rank?: number;
}

export function ListingCard({ listing }: ListingCardProps) {
  const {
    filters,
    wishlistIds,
    toggleWishlist,
    setSelectedListingId,
    hoveredListingId,
    setHoveredListingId,
  } = useListings();

  const savePct = listing.savePct ?? 0;

  const infoParts: string[] = [];
  if (savePct > 0) {
    infoParts.push(`Save ${savePct}%`);
  } else if (listing.host_is_superhost) {
    infoParts.push("Superhost");
  }

  for (let i = 0; i < FEATURED_AMENITIES.length; i++) {
    if (listing.amenities.includes(FEATURED_AMENITIES[i])) {
      infoParts.push(formatAmenity(FEATURED_AMENITIES[i]));
      break;
    }
  }

  const bedroomText =
    listing.bedrooms > 0
      ? `${listing.bedrooms} ${listing.bedrooms === 1 ? "bedroom" : "bedrooms"}`
      : "Studio";
  const guestText = `${listing.accommodates} ${
    listing.accommodates === 1 ? "guest" : "guests"
  }`;
  const etaText =
    listing.etaLabel ?? `${listing.jarak.toFixed(1)} km to ${filters.landmark}`;

  return (
    <CatalogCard
      imageUrl={getListingPhoto(listing.room_type, listing.id)}
      imageAlt={listing.name}
      title={listing.name}
      subtitle={`${listing.neighbourhood} · ${formatRoomType(listing.room_type)}`}
      metaLine={`${guestText} · ${bedroomText} · ${etaText}`}
      priceText={`€${listing.price.toFixed(0)}`}
      priceSubText="/ night"
      promoText={infoParts.join(" • ")}
      promoHighlight={savePct > 0}
      ratingText={
        typeof listing.ratingStars === "number"
          ? listing.ratingStars.toFixed(2)
          : undefined
      }
      badgeText={
        listing.valueTier === "Great Value" ? "Great Value" : undefined
      }
      isHighlighted={hoveredListingId === listing.id}
      isSaved={wishlistIds.includes(listing.id)}
      onToggleSave={() => toggleWishlist(listing.id)}
      onSelect={() => setSelectedListingId(listing.id)}
      onHoverChange={(hovered) =>
        setHoveredListingId(hovered ? listing.id : null)
      }
    />
  );
}
