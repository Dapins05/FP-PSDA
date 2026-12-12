"use client";

import React from "react";

interface SectionHeroProps {
  breadcrumb: string;
  title: string;
  description: string;
  rightSlot?: React.ReactNode;
}

export function SectionHero({
  breadcrumb,
  title,
  description,
  rightSlot,
}: SectionHeroProps) {
  return (
    <header className="flex flex-col justify-between gap-4 pb-2 pt-1 md:flex-row md:items-end">
      <div className="max-w-xl">
        <div className="text-xs font-medium text-muted">{breadcrumb}</div>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-ink sm:text-[42px] sm:leading-[1.08]">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>
      </div>

      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </header>
  );
}
