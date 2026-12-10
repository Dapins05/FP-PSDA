"use client";

import React, { useMemo, useState } from "react";
import type * as echarts from "echarts";
import { EChart } from "@/components/charts/EChart";
import { CustomDropdown, SurfaceCard } from "@/components/ui";
import { useListings } from "@/context/ListingsContext";
import { ROOM_TYPE_COLORS, formatRoomType } from "@/lib/constants";

export function PriceRatingScatter({ height = 420 }: { height?: number }) {
  const { scatterData, setSelectedListingId } = useListings();
  const [colorBy, setColorBy] = useState<"room_type" | "superhost">(
    "room_type"
  );
  const [hideOutliers, setHideOutliers] = useState(true);

  const { option, stats } = useMemo(() => {
    const rated = scatterData.points;
    const unratedCount = scatterData.unratedCount;

    if (rated.length === 0) {
      return {
        option: {},
        stats: { plotted: 0, unrated: unratedCount, outliersHidden: 0 },
      };
    }

    let visible = hideOutliers ? rated.filter((i) => i.price <= 500) : rated;
    let outliersHidden = rated.length - visible.length;
    let medianPrice = scatterData.medianPriceCapped;
    if (visible.length === 0) {
      visible = rated;
      outliersHidden = 0;
      medianPrice = scatterData.medianPriceAll;
    } else if (!hideOutliers) {
      medianPrice = scatterData.medianPriceAll;
    }

    const minRating = Math.min(...visible.map((i) => i.review_scores_rating));
    const minPrice = Math.min(...visible.map((i) => i.price));

    const groups =
      colorBy === "superhost"
        ? [
            {
              name: "Superhost",
              color: "#FF385C",
              items: visible.filter((i) => i.host_is_superhost),
            },
            {
              name: "Standard Host",
              color: "#18181B",
              items: visible.filter((i) => !i.host_is_superhost),
            },
          ]
        : Object.keys(ROOM_TYPE_COLORS).map((rt) => ({
            name: formatRoomType(rt),
            color: ROOM_TYPE_COLORS[rt],
            items: visible.filter((i) => i.room_type === rt),
          }));

    const series: echarts.SeriesOption[] = groups
      .filter((g) => g.items.length > 0)
      .map((g, idx) => ({
        name: `${g.name} (${g.items.length})`,
        type: "scatter",
        cursor: "pointer",
        itemStyle: {
          color: g.color,
          opacity: 0.78,
          borderColor: "#FFFFFF",
          borderWidth: 1,
        },
        symbolSize: (val: number[]) =>
          Math.max(8, Math.min(20, 6 + (val[2] ?? 2) * 1.8)),
        data: g.items.map((item) => ({
          value: [item.price, item.review_scores_rating, item.accommodates],
          listingId: item.id,
          name: item.name,
          neighbourhood: item.neighbourhood,
          roomType: item.room_type,
          superhost: item.host_is_superhost,
        })),
        ...(idx === 0
          ? {
              markArea: {
                silent: true,
                itemStyle: {
                  color: "rgba(255, 56, 92, 0.05)",
                  borderColor: "rgba(255, 56, 92, 0.30)",
                  borderWidth: 1,
                  borderType: "dashed",
                },
                label: {
                  show: true,
                  position: "insideTopLeft",
                  formatter: "Best Value",
                  color: "#FF385C",
                  fontSize: 11,
                  fontWeight: 700,
                },
                data: [
                  [
                    { xAxis: Math.max(0, minPrice - 5), yAxis: 95 },
                    { xAxis: medianPrice, yAxis: 101 },
                  ],
                ],
              },
              markLine: {
                symbol: "none",
                silent: true,
                lineStyle: { color: "#D4D4D8", type: "dashed", width: 1.2 },
                label: {
                  formatter: `Median €${medianPrice.toFixed(0)}`,
                  color: "#71717A",
                  fontSize: 10,
                },
                data: [{ xAxis: medianPrice }],
              },
            }
          : {}),
      }));

    const opt: echarts.EChartsCoreOption = {
      grid: { left: 48, right: 20, top: 44, bottom: 42 },
      legend: {
        top: 4,
        left: 0,
        icon: "circle",
        itemWidth: 9,
        itemHeight: 9,
        textStyle: { color: "#18181B", fontSize: 11 },
      },
      tooltip: {
        trigger: "item",
        backgroundColor: "#FFFFFF",
        borderColor: "#ECEAE4",
        textStyle: { color: "#18181B", fontSize: 12 },
        formatter: (params: {
          data: {
            name: string;
            neighbourhood: string;
            roomType: string;
            superhost: boolean;
            value: number[];
          };
        }) => {
          const d = params.data;
          const [price, rating, guests] = d.value;
          return (
            `<div style="max-width:240px;white-space:normal;">` +
            `<div style="font-weight:700;margin-bottom:3px;">${d.name}</div>` +
            `<div style="color:#71717A;font-size:11px;">${d.neighbourhood} · ${formatRoomType(d.roomType)}${d.superhost ? " · ★ Superhost" : ""}</div>` +
            `<div style="margin-top:5px;">Price: <b>€${price.toFixed(0)}</b> / night</div>` +
            `<div>Rating: <b>★ ${(rating / 20).toFixed(2)}</b> (${rating.toFixed(0)}/100) · ${guests} guests</div>` +
            `<div style="color:#FF385C;font-size:11px;margin-top:4px;">Click point to view details</div>` +
            `</div>`
          );
        },
      },
      xAxis: {
        type: "value",
        name: "Price / night (€)",
        nameLocation: "middle",
        nameGap: 26,
        nameTextStyle: { color: "#71717A", fontSize: 11 },
        splitLine: { lineStyle: { color: "#F3F2EE" } },
        axisLabel: { color: "#71717A", formatter: "€{value}" },
      },
      yAxis: {
        type: "value",
        name: "Rating",
        min: Math.max(35, Math.floor(minRating - 4)),
        max: 102,
        nameTextStyle: { color: "#71717A", fontSize: 11 },
        splitLine: { lineStyle: { color: "#F3F2EE" } },
        axisLabel: { color: "#71717A" },
      },
      series,
    };

    return {
      option: opt,
      stats: {
        plotted: visible.length,
        unrated: unratedCount,
        outliersHidden,
      },
    };
  }, [scatterData, colorBy, hideOutliers]);

  return (
    <SurfaceCard
      title="2. Price vs Rating"
      subtitle="Click any point to open the stay details."
      headerRight={
        <div className="flex flex-wrap items-center gap-2">
          <CustomDropdown
            value={colorBy}
            options={[
              { value: "room_type", label: "Room Type" },
              { value: "superhost", label: "Superhost" },
            ]}
            onChange={(val) => setColorBy(val)}
            prefix="Color by"
            size="sm"
            align="right"
            ariaLabel="Scatter plot color mode"
          />

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-hairline bg-well px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-ink/25">
            <input
              type="checkbox"
              checked={hideOutliers}
              onChange={(e) => setHideOutliers(e.target.checked)}
              className="accent-coral"
            />
            <span>&le; €500</span>
          </label>
        </div>
      }
    >
      {stats.plotted === 0 ? (
        <div className="flex h-[320px] items-center justify-center rounded-2xl bg-well text-xs font-medium text-muted">
          No rated stays match the current filters.
        </div>
      ) : (
        <EChart
          option={option}
          height={height}
          onChartClick={(params) => {
            const data = params.data as { listingId?: number } | undefined;
            if (typeof data?.listingId === "number") {
              setSelectedListingId(data.listingId);
            }
          }}
        />
      )}

      <div className="mt-2 text-[11px] text-muted">
        Showing <b>{stats.plotted}</b> rated stays
        {stats.unrated > 0 && ` · ${stats.unrated} unrated`}
        {stats.outliersHidden > 0 &&
          ` · ${stats.outliersHidden} above €500 hidden`}
        .
      </div>
    </SurfaceCard>
  );
}
