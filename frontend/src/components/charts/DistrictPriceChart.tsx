"use client";

import React, { useMemo, useState } from "react";
import type * as echarts from "echarts";
import { EChart } from "@/components/charts/EChart";
import { SurfaceCard } from "@/components/ui";
import { useListings } from "@/context/ListingsContext";

export function DistrictPriceChart({ height = 460 }: { height?: number }) {
  const {
    districtChart,
    clickedDistrict,
    toggleClickedDistrict,
  } = useListings();
  const [mode, setMode] = useState<"bar" | "box">("bar");

  const { option, isEmpty } = useMemo(() => {
    const rows = districtChart.items;
    if (rows.length === 0) {
      return { option: {}, isEmpty: true };
    }

    const areas = rows.map((r) => r.area);
    const filteredAvg = districtChart.filteredAvg;
    const countMap = new Map(rows.map((r) => [r.area, r.count]));

    if (mode === "box") {
      const boxData = rows.map((r) => ({
        value: r.boxplot,
        itemStyle: {
          color:
            clickedDistrict && clickedDistrict !== r.area
              ? "#F3F2EE"
              : "#FFF1F3",
          borderColor:
            clickedDistrict === r.area
              ? "#FF385C"
              : clickedDistrict
                ? "#D4D4D8"
                : "#18181B",
          borderWidth: clickedDistrict === r.area ? 2.2 : 1.5,
        },
      }));

      const opt: echarts.EChartsCoreOption = {
        grid: { left: 132, right: 24, top: 24, bottom: 38 },
        tooltip: {
          trigger: "item",
          backgroundColor: "#FFFFFF",
          borderColor: "#ECEAE4",
          textStyle: { color: "#18181B", fontSize: 12 },
          formatter: (params: { name: string; value: number[] }) => {
            const v = params.value;
            const cnt = countMap.get(params.name) ?? 0;
            return (
              `<div style="font-weight:700;margin-bottom:4px;">${params.name} (${cnt} stays)</div>` +
              `<div>Max (cap €600): <b>€${v[5]?.toFixed(0) ?? v[4]?.toFixed(0)}</b></div>` +
              `<div>Q3: <b>€${v[4]?.toFixed(0) ?? v[3]?.toFixed(0)}</b> · Median: <b>€${v[3]?.toFixed(0) ?? v[2]?.toFixed(0)}</b></div>` +
              `<div>Q1: <b>€${v[2]?.toFixed(0) ?? v[1]?.toFixed(0)}</b> · Min: <b>€${v[1]?.toFixed(0) ?? v[0]?.toFixed(0)}</b></div>` +
              `<div style="color:#FF385C;font-size:11px;margin-top:4px;">Click to filter this district</div>`
            );
          },
        },
        xAxis: {
          type: "value",
          name: "€ / night",
          nameTextStyle: { color: "#71717A", fontSize: 11 },
          splitLine: { lineStyle: { color: "#F3F2EE" } },
          axisLabel: { color: "#71717A", formatter: "€{value}" },
        },
        yAxis: {
          type: "category",
          data: areas,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { color: "#18181B", fontSize: 11, fontWeight: 600 },
        },
        series: [
          {
            type: "boxplot",
            data: boxData,
            markLine: {
              symbol: "none",
              silent: true,
              lineStyle: { color: "#18181B", type: "dashed", width: 1.4 },
              label: {
                formatter: `Avg €${filteredAvg.toFixed(0)}`,
                color: "#18181B",
                fontSize: 11,
                fontWeight: 700,
              },
              data: [{ xAxis: filteredAvg }],
            },
          },
        ],
      };
      return { option: opt, isEmpty: false };
    }

    const top3Set = new Set(rows.slice(-3).map((r) => r.area));
    const barData = rows.map((r) => {
      let color = "#18181B";
      if (clickedDistrict) {
        color = r.area === clickedDistrict ? "#FF385C" : "#E4E4E7";
      } else if (top3Set.has(r.area)) {
        color = "#FF385C";
      }
      return {
        value: Number(r.avg.toFixed(1)),
        count: r.count,
        diffVsParisPct: r.diffVsParisPct ?? 0,
        district: r.area,
        itemStyle: {
          color,
          borderRadius: [0, 8, 8, 0],
        },
      };
    });

    const opt: echarts.EChartsCoreOption = {
      grid: { left: 132, right: 64, top: 24, bottom: 36 },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        backgroundColor: "#FFFFFF",
        borderColor: "#ECEAE4",
        textStyle: { color: "#18181B", fontSize: 12 },
        formatter: (
          params: Array<{
            name: string;
            value: number;
            data: { count: number; diffVsParisPct: number };
          }>
        ) => {
          const p = params[0];
          const vsParis = p.data.diffVsParisPct;
          const vsText =
            vsParis <= 0
              ? `<span style="color:#00A699;">${Math.abs(vsParis).toFixed(0)}% below Paris avg</span>`
              : `<span style="color:#FF385C;">+${vsParis.toFixed(0)}% above Paris avg</span>`;
          return (
            `<div style="font-weight:700;margin-bottom:3px;">${p.name}</div>` +
            `<div>Average: <b>€${p.value.toFixed(0)}</b> / night (${p.data.count} stays)</div>` +
            `<div>${vsText}</div>` +
            `<div style="color:#FF385C;font-size:11px;margin-top:4px;">Click bar to filter this district</div>`
          );
        },
      },
      xAxis: {
        type: "value",
        splitLine: { lineStyle: { color: "#F3F2EE" } },
        axisLabel: { color: "#71717A", formatter: "€{value}" },
      },
      yAxis: {
        type: "category",
        data: areas,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: "#18181B", fontSize: 11, fontWeight: 600 },
      },
      series: [
        {
          type: "bar",
          data: barData,
          barMaxWidth: 16,
          cursor: "pointer",
          label: {
            show: true,
            position: "right",
            color: "#52525B",
            fontSize: 11,
            fontWeight: 600,
            formatter: (p: { value: number; data: { count: number } }) =>
              `€${p.value.toFixed(0)} (${p.data.count})`,
          },
          markLine: {
            symbol: "none",
            silent: true,
            lineStyle: { color: "#18181B", type: "dashed", width: 1.4 },
            label: {
              formatter: `Avg €${filteredAvg.toFixed(0)}`,
              color: "#18181B",
              fontSize: 11,
              fontWeight: 700,
            },
            data: [{ xAxis: filteredAvg }],
          },
        },
      ],
    };
    return { option: opt, isEmpty: false };
  }, [districtChart, clickedDistrict, mode]);

  return (
    <SurfaceCard
      title="1. Price by District"
      subtitle="Click any district bar to cross-filter charts and the map."
      headerRight={
        <div className="inline-flex rounded-full bg-well p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMode("bar")}
            className={`rounded-full px-3 py-1 transition-colors ${
              mode === "bar" ? "bg-white text-ink shadow-sm" : "text-muted"
            }`}
          >
            Average
          </button>
          <button
            type="button"
            onClick={() => setMode("box")}
            className={`rounded-full px-3 py-1 transition-colors ${
              mode === "box" ? "bg-white text-ink shadow-sm" : "text-muted"
            }`}
          >
            Box Plot
          </button>
        </div>
      }
    >
      {isEmpty ? (
        <div className="flex h-[320px] items-center justify-center rounded-2xl bg-well text-xs font-medium text-muted">
          No district data matches the current filters.
        </div>
      ) : (
        <EChart
          option={option}
          height={height}
          onChartClick={(params) => {
            if (params.name) {
              toggleClickedDistrict(params.name);
            }
          }}
        />
      )}
    </SurfaceCard>
  );
}
