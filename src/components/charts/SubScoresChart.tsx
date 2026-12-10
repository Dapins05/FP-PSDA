"use client";

import React, { useMemo } from "react";
import type * as echarts from "echarts";
import { EChart } from "@/components/charts/EChart";
import { useListings } from "@/context/ListingsContext";
import { SUBSCORE_FIELDS } from "@/lib/constants";

export function SubScoresChart({ height = 310 }: { height?: number }) {
  const { parisSubScores, activeSubScores, clickedDistrict } = useListings();

  const { option, isEmpty } = useMemo(() => {
    if (activeSubScores.every((v) => v === 0)) {
      return { option: {}, isEmpty: true };
    }

    const labels = SUBSCORE_FIELDS.map((f) => f.label);
    const focusName = clickedDistrict ?? "Filtered Stays";

    const opt: echarts.EChartsCoreOption = {
      grid: { left: 90, right: 32, top: 34, bottom: 28 },
      legend: {
        top: 0,
        left: 0,
        textStyle: { color: "#18181B", fontSize: 11 },
      },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        backgroundColor: "#FFFFFF",
        borderColor: "#ECEAE4",
        textStyle: { color: "#18181B", fontSize: 12 },
        valueFormatter: (val: number) => `${Number(val).toFixed(2)} / 10`,
      },
      xAxis: {
        type: "value",
        min: 7.5,
        max: 10,
        splitLine: { lineStyle: { color: "#F3F2EE" } },
        axisLabel: { color: "#71717A", fontSize: 11 },
      },
      yAxis: {
        type: "category",
        data: labels,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: "#18181B", fontSize: 11, fontWeight: 600 },
      },
      series: [
        {
          name: "City Average",
          type: "bar",
          data: parisSubScores.map((v) => Number(v.toFixed(2))),
          barMaxWidth: 10,
          itemStyle: { color: "#D4D4D8", borderRadius: [0, 5, 5, 0] },
        },
        {
          name: focusName,
          type: "bar",
          data: activeSubScores.map((v) => Number(v.toFixed(2))),
          barMaxWidth: 10,
          itemStyle: { color: "#FF385C", borderRadius: [0, 5, 5, 0] },
        },
      ],
    };
    return { option: opt, isEmpty: false };
  }, [parisSubScores, activeSubScores, clickedDistrict]);

  if (isEmpty) {
    return (
      <div className="flex h-[240px] items-center justify-center rounded-2xl bg-well text-xs text-muted">
        No review score data available for this selection.
      </div>
    );
  }

  return <EChart option={option} height={height} />;
}
