"use client";

import React, { useMemo } from "react";
import type * as echarts from "echarts";
import { EChart } from "@/components/charts/EChart";
import { useListings } from "@/context/ListingsContext";

export function PriceDistributionChart({
  height = 310,
  compact = false,
}: {
  height?: number;
  compact?: boolean;
}) {
  const { priceDistribution, clickedPriceBucket, toggleClickedPriceBucket } =
    useListings();

  const { option, isEmpty } = useMemo(() => {
    if (priceDistribution.length === 0) return { option: {}, isEmpty: true };

    const labels = priceDistribution.map((r) => r.label);
    const data = priceDistribution.map((r) => {
      let color = r.batas <= 100 ? "#FF385C" : "#18181B";
      if (clickedPriceBucket !== null) {
        color = r.batas === clickedPriceBucket ? "#FF385C" : "#E4E4E7";
      }
      return {
        value: r.jumlah,
        batas: r.batas,
        itemStyle: {
          color,
          borderRadius: [8, 8, 0, 0],
        },
      };
    });

    const opt: echarts.EChartsCoreOption = {
      grid: { left: 40, right: 14, top: 26, bottom: 42 },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        backgroundColor: "#FFFFFF",
        borderColor: "#ECEAE4",
        textStyle: { color: "#18181B", fontSize: 12 },
        formatter: (params: Array<{ name: string; value: number }>) => {
          const p = params[0];
          return (
            `<div style="font-weight:700;">Range ${p.name}</div>` +
            `<div>Count: <b>${p.value}</b> stays</div>` +
            `<div style="color:#FF385C;font-size:11px;margin-top:3px;">Click bar to filter this range</div>`
          );
        },
      },
      xAxis: {
        type: "category",
        data: labels,
        axisLine: { lineStyle: { color: "#ECEAE4" } },
        axisTick: { show: false },
        axisLabel: {
          color: "#71717A",
          fontSize: 10.5,
          interval: 0,
          rotate: compact ? 25 : 0,
        },
      },
      yAxis: {
        type: "value",
        splitLine: { lineStyle: { color: "#F3F2EE" } },
        axisLabel: { color: "#71717A", fontSize: 11 },
      },
      series: [
        {
          type: "bar",
          data,
          cursor: "pointer",
          barMaxWidth: 30,
          label: {
            show: true,
            position: "top",
            color: "#52525B",
            fontSize: 10.5,
            fontWeight: 700,
          },
        },
      ],
    };

    return { option: opt, isEmpty: false };
  }, [priceDistribution, clickedPriceBucket, compact]);

  if (isEmpty) {
    return (
      <div className="flex h-[240px] items-center justify-center rounded-2xl bg-well text-xs text-muted">
        No price distribution data available.
      </div>
    );
  }

  return (
    <EChart
      option={option}
      height={height}
      onChartClick={(params) => {
        const d = params.data as { batas?: number } | undefined;
        if (typeof d?.batas === "number") {
          toggleClickedPriceBucket(d.batas);
        }
      }}
    />
  );
}
