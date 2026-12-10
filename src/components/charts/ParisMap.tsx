"use client";

import dynamic from "next/dynamic";

const ParisMapClient = dynamic(
  () =>
    import("@/components/charts/ParisMapClient").then(
      (mod) => mod.ParisMapClient
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[480px] w-full animate-pulse items-center justify-center rounded-2xl border border-[#EBEBEB] bg-surface text-xs font-semibold text-muted">
        Loading interactive Paris map...
      </div>
    ),
  }
);

export function ParisMap({ heightClass = "h-[480px]" }: { heightClass?: string }) {
  return <ParisMapClient heightClass={heightClass} />;
}
