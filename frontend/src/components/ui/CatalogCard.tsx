"use client";

import React from "react";
import { Heart, Sparkles, Star } from "lucide-react";

interface CatalogCardProps {
  imageUrl: string;
  imageAlt?: string;
  title: string;
  subtitle: string;
  metaLine: string;
  priceText: string;
  priceSubText?: string;
  promoText?: string;
  promoHighlight?: boolean;
  ratingText?: string;
  badgeText?: string;
  isHighlighted?: boolean;
  isSaved?: boolean;
  onToggleSave?: () => void;
  onSelect: () => void;
  onHoverChange?: (hovered: boolean) => void;
}

export function CatalogCard({
  imageUrl,
  imageAlt,
  title,
  subtitle,
  metaLine,
  priceText,
  priceSubText = "/ night",
  promoText,
  promoHighlight = false,
  ratingText,
  badgeText,
  isHighlighted = false,
  isSaved = false,
  onToggleSave,
  onSelect,
  onHoverChange,
}: CatalogCardProps) {
  return (
    <article
      role="button"
      tabIndex={0}
      onMouseEnter={() => onHoverChange?.(true)}
      onMouseLeave={() => onHoverChange?.(false)}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`group flex cursor-pointer flex-col rounded-[22px] border bg-white p-2.5 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-coral ${
        isHighlighted
          ? "border-coral shadow-[0_10px_28px_rgba(255,56,92,0.14)]"
          : "border-hairline shadow-[0_2px_12px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 hover:border-ink/20 hover:shadow-[0_10px_28px_rgba(15,23,42,0.08)]"
      }`}
    >
      {/* Foto Properti Rasio 4:3 + Overlay Rating & Favorit */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[16px] bg-well">
        <img
          src={imageUrl}
          alt={imageAlt ?? title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />

        {ratingText && (
          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-ink shadow-sm backdrop-blur-sm">
            <Star className="h-3 w-3 fill-coral text-coral" />
            {ratingText}
          </span>
        )}

        {onToggleSave && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave();
            }}
            aria-label="Save to favorites"
            className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm backdrop-blur-sm transition-transform hover:scale-110"
          >
            <Heart
              className={`h-4 w-4 ${
                isSaved ? "fill-coral text-coral" : "text-ink/75"
              }`}
            />
          </button>
        )}

        {badgeText && (
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-emerald-600/95 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm backdrop-blur-sm">
            <Sparkles className="h-3 w-3" />
            {badgeText}
          </span>
        )}
      </div>

      {/* Hierarki Teks Jelas (4 Baris) */}
      <div className="flex flex-1 flex-col justify-between px-1.5 pb-1 pt-2.5">
        <div>
          {/* Baris 1: Lokasi & Tipe Tempat */}
          <div className="truncate text-[11px] font-medium text-muted">
            {subtitle}
          </div>

          {/* Baris 2: Nama Penginapan */}
          <h3 className="mt-0.5 line-clamp-1 text-[15px] font-bold leading-snug text-ink transition-colors group-hover:text-coral">
            {title}
          </h3>

          {/* Baris 3: Kapasitas, Kamar & Estimasi Waktu Tempuh */}
          <p className="mt-0.5 truncate text-xs text-muted">{metaLine}</p>
        </div>

        {/* Baris 4: Harga & Info Promo/Fasilitas Singkat */}
        <div className="mt-2.5 flex items-baseline justify-between gap-2 pt-1">
          <div className="shrink-0">
            <span className="text-[15px] font-extrabold tracking-tight text-ink">
              {priceText}
            </span>
            <span className="ml-1 text-xs text-muted">{priceSubText}</span>
          </div>

          {promoText && (
            <span
              className={`truncate text-[11px] font-semibold ${
                promoHighlight ? "text-emerald-700" : "text-muted"
              }`}
            >
              {promoText}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
