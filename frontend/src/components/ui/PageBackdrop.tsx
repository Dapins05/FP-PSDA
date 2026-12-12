import React from "react";

export function PageBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Dot matrix editorial texture */}
      <div className="bg-paris-grid absolute inset-0 opacity-80" />

      {/* Warm Airbnb Rose Ambient Glow (Top Right) */}
      <div
        className="absolute -right-28 -top-24 h-[520px] w-[520px] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(255,56,92,0.08) 0%, rgba(255,56,92,0) 70%)",
        }}
      />

      {/* Warm Parisian Limestone Ambient Glow (Bottom Left) */}
      <div
        className="absolute -bottom-32 -left-24 h-[460px] w-[460px] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(214,180,132,0.12) 0%, rgba(214,180,132,0) 72%)",
        }}
      />

      {/* Subtle Minimalist Parisian Architectural Line-Art Watermark */}
      <svg
        viewBox="0 0 420 420"
        fill="none"
        className="absolute right-0 top-12 h-[420px] w-[420px] text-ink opacity-[0.045]"
      >
        <circle
          cx="280"
          cy="140"
          r="130"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="4 6"
        />
        <circle
          cx="280"
          cy="140"
          r="84"
          stroke="#FF385C"
          strokeWidth="1"
          strokeDasharray="3 5"
        />
        <path
          d="M280 28 C275 110 250 185 205 260 M280 28 C285 110 310 185 355 260 M236 186 H324 M222 222 H338"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M255 260 A25 22 0 0 1 305 260"
          stroke="#FF385C"
          strokeWidth="1.2"
        />
      </svg>
    </div>
  );
}
