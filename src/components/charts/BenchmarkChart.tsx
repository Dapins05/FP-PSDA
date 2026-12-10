"use client";

import React, { useMemo } from "react";
import type * as echarts from "echarts";
import { EChart } from "@/components/charts/EChart";
import type { BenchmarkSortRow } from "@/types/listing";

export function BenchmarkChart({
  rows,
  mode = "filterSort",
  height = 380,
}: {
  rows: BenchmarkSortRow[];
  mode?: "filterSort" | "sortOnly";
  height?: number;
}) {
  const option: echarts.EChartsCoreOption = useMemo(() => {
    const sizes = rows.map((r) => `N = ${r.size}`);
    const getField = (row: BenchmarkSortRow, algo: "quick" | "merge" | "insertion") => {
      if (mode === "sortOnly") {
        return algo === "quick"
          ? row.quickSortMs
          : algo === "merge"
            ? row.mergeSortMs
            : row.insertionSortMs;
      }
      return algo === "quick"
        ? row.quickFilterSortMs
        : algo === "merge"
          ? row.mergeFilterSortMs
          : row.insertionFilterSortMs;
    };

    return {
      grid: { left: 54, right: 24, top: 44, bottom: 38 },
      legend: {
        top: 0,
        left: 0,
        textStyle: { color: "#18181B", fontSize: 12, fontWeight: 600 },
      },
      tooltip: {
        trigger: "axis",
        backgroundColor: "#FFFFFF",
        borderColor: "#ECEAE4",
        textStyle: { color: "#18181B", fontSize: 12 },
        valueFormatter: (v: number) => `${Number(v).toFixed(3)} ms`,
      },
      xAxis: {
        type: "category",
        data: sizes,
        axisLine: { lineStyle: { color: "#ECEAE4" } },
        axisLabel: { color: "#18181B", fontWeight: 600 },
      },
      yAxis: {
        type: "value",
        name: "Time (ms)",
        nameTextStyle: { color: "#71717A", fontSize: 11 },
        splitLine: { lineStyle: { color: "#F3F2EE" } },
        axisLabel: { color: "#71717A" },
      },
      series: [
        {
          name: "Quick Sort O(n log n)",
          type: "line",
          smooth: true,
          symbolSize: 8,
          data: rows.map((r) => getField(r, "quick")),
          lineStyle: { width: 3, color: "#18181B" },
          itemStyle: { color: "#18181B" },
        },
        {
          name: "Merge Sort O(n log n)",
          type: "line",
          smooth: true,
          symbolSize: 8,
          data: rows.map((r) => getField(r, "merge")),
          lineStyle: { width: 3, color: "#00A699" },
          itemStyle: { color: "#00A699" },
        },
        {
          name: "Insertion Sort O(n²)",
          type: "line",
          smooth: true,
          symbolSize: 8,
          data: rows.map((r) => getField(r, "insertion")),
          lineStyle: { width: 3, type: "dashed", color: "#FF385C" },
          itemStyle: { color: "#FF385C" },
        },
      ],
    };
  }, [rows, mode]);

  return <EChart option={option} height={height} />;
}
