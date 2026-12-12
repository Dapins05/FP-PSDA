"use client";

import React, { useMemo } from "react";
import type * as echarts from "echarts";
import { EChart } from "@/components/charts/EChart";
import { useListings } from "@/context/ListingsContext";
import { ROOM_TYPE_COLORS, formatRoomType } from "@/lib/constants";

export function RoomTypeDonut({ height = 310 }: { height?: number }) {
  const { roomTypeDistribution, clickedRoomType, toggleClickedRoomType } =
    useListings();

  const { option, isEmpty } = useMemo(() => {
    if (roomTypeDistribution.length === 0) return { option: {}, isEmpty: true };

    let total = 0;
    const data = roomTypeDistribution.map((item) => {
      total += item.count;
      return {
        name: formatRoomType(item.roomType),
        rawRoomType: item.roomType,
        value: item.count,
        itemStyle: {
          color:
            clickedRoomType && clickedRoomType !== item.roomType
              ? "#E4E4E7"
              : ROOM_TYPE_COLORS[item.roomType] ?? "#18181B",
          borderColor: "#FFFFFF",
          borderWidth: 2,
        },
      };
    });

    const opt: echarts.EChartsCoreOption = {
      tooltip: {
        trigger: "item",
        backgroundColor: "#FFFFFF",
        borderColor: "#ECEAE4",
        textStyle: { color: "#18181B", fontSize: 12 },
        formatter:
          "<b>{b}</b><br/>Count: <b>{c}</b> ({d}%)<br/><span style='color:#FF385C;font-size:11px;'>Click slice to filter room type</span>",
      },
      legend: {
        bottom: 0,
        icon: "circle",
        itemWidth: 9,
        itemHeight: 9,
        textStyle: { color: "#18181B", fontSize: 11 },
      },
      title: {
        text: `${total}`,
        subtext: "stays",
        left: "center",
        top: "38%",
        textStyle: { fontSize: 20, fontWeight: 800, color: "#18181B" },
        subtextStyle: { fontSize: 11, color: "#71717A" },
      },
      series: [
        {
          type: "pie",
          radius: ["54%", "78%"],
          center: ["50%", "44%"],
          cursor: "pointer",
          avoidLabelOverlap: true,
          label: { show: false },
          data,
        },
      ],
    };

    return { option: opt, isEmpty: false };
  }, [roomTypeDistribution, clickedRoomType]);

  if (isEmpty) {
    return (
      <div className="flex h-[240px] items-center justify-center rounded-2xl bg-well text-xs text-muted">
        No room type data available.
      </div>
    );
  }

  return (
    <EChart
      option={option}
      height={height}
      onChartClick={(params) => {
        const d = params.data as { rawRoomType?: string } | undefined;
        if (d?.rawRoomType) toggleClickedRoomType(d.rawRoomType);
      }}
    />
  );
}
