"use client";

import React, { useCallback, useEffect, useState } from "react";
import { BarChart3, Binary, Gauge, GitBranch, Play, Search } from "lucide-react";
import { CrossFilterBanner } from "@/components/CrossFilterBanner";
import { FilterBar } from "@/components/FilterBar";
import { KpiStrip } from "@/components/KpiStrip";
import { ListingCard } from "@/components/ListingCard";
import { RoleGuard } from "@/components/RoleGuard";
import { BenchmarkChart } from "@/components/charts/BenchmarkChart";
import { DecisionTreeView } from "@/components/charts/DecisionTreeView";
import { DistrictPriceChart } from "@/components/charts/DistrictPriceChart";
import { ParisMap } from "@/components/charts/ParisMap";
import { PriceDistributionChart } from "@/components/charts/PriceDistributionChart";
import { PriceRatingScatter } from "@/components/charts/PriceRatingScatter";
import { RoomTypeDonut } from "@/components/charts/RoomTypeDonut";
import { SubScoresChart } from "@/components/charts/SubScoresChart";
import {
  CustomDropdown,
  EmptyState,
  PillButton,
  StatCard,
  SurfaceCard,
} from "@/components/ui";
import { useAlgorithmToast } from "@/context/AlgorithmToastContext";
import { useListings } from "@/context/ListingsContext";
import type { BenchmarkResponse, TreeResponse } from "@/types/listing";

type AdminTab = "analytics" | "benchmark" | "tree";
type BreakdownTab = "price" | "room" | "subscores";

const BENCHMARK_KEYS = [
  { value: "price", label: "Price (price)" },
  { value: "review_scores_rating", label: "Rating (review_scores_rating)" },
  { value: "accommodates", label: "Capacity (accommodates)" },
];

export default function AdminDashboardPage() {
  const {
    isLoading,
    loadError,
    kpi,
    recommendations,
    clickedDistrict,
    clickedPriceBucket,
    clickedRoomType,
    resetChartFilters,
  } = useListings();
  const { pushLoaded } = useAlgorithmToast();

  const [adminTab, setAdminTab] = useState<AdminTab>("analytics");
  const [breakdownTab, setBreakdownTab] = useState<BreakdownTab>("price");

  const [sortKey, setSortKey] = useState("price");
  const [benchMode, setBenchMode] = useState<"filterSort" | "sortOnly">(
    "filterSort"
  );
  const [benchData, setBenchData] = useState<BenchmarkResponse | null>(null);
  const [runningBench, setRunningBench] = useState(false);

  const [treeData, setTreeData] = useState<TreeResponse | null>(null);
  const [loadingTree, setLoadingTree] = useState(false);

  const loadTree = useCallback(async () => {
    setLoadingTree(true);
    try {
      const res = await fetch("/api/tree");
      if (res.ok) {
        const data = (await res.json()) as TreeResponse;
        setTreeData(data);
        pushLoaded(data.loadedMs, "Decision Tree");
      }
    } finally {
      setLoadingTree(false);
    }
  }, [pushLoaded]);

  const runBenchmark = useCallback(
    async (keyToUse: string) => {
      setRunningBench(true);
      try {
        const res = await fetch(
          `/api/benchmark?sortKey=${encodeURIComponent(keyToUse)}&maxN=2000`
        );
        if (res.ok) {
          const data = (await res.json()) as BenchmarkResponse;
          setBenchData(data);
          pushLoaded(data.loadedMs, "Benchmark");
        }
      } finally {
        setRunningBench(false);
      }
    },
    [pushLoaded]
  );

  useEffect(() => {
    if (adminTab === "benchmark" && benchData === null && !runningBench) {
      runBenchmark(sortKey);
    }
  }, [adminTab, benchData, runningBench, sortKey, runBenchmark]);

  useEffect(() => {
    if (adminTab === "tree" && treeData === null && !loadingTree) {
      loadTree();
    }
  }, [adminTab, treeData, loadingTree, loadTree]);

  const activeScopeParts: string[] = [];
  if (clickedDistrict) activeScopeParts.push(clickedDistrict);
  if (clickedRoomType) activeScopeParts.push(clickedRoomType);
  if (clickedPriceBucket !== null) {
    activeScopeParts.push(
      clickedPriceBucket === 500
        ? "€500+"
        : `€${clickedPriceBucket}–€${clickedPriceBucket + 49}`
    );
  }

  return (
    <RoleGuard allowedRole="admin">
      <div className="min-h-screen bg-transparent">
        <div className="mx-auto max-w-[1380px] space-y-5 px-4 pb-12 pt-3 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-coral">
                Admin Console
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[28px]">
                {adminTab === "analytics"
                  ? "Paris Interactive Analytics"
                  : adminTab === "benchmark"
                    ? "Performance Benchmark"
                    : "Value Decision Tree"}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <PillButton
                label="Analytics"
                icon={<BarChart3 className="h-3.5 w-3.5" />}
                active={adminTab === "analytics"}
                variant="red"
                onClick={() => setAdminTab("analytics")}
              />
              <PillButton
                label="Benchmark"
                icon={<Gauge className="h-3.5 w-3.5" />}
                active={adminTab === "benchmark"}
                variant="red"
                onClick={() => setAdminTab("benchmark")}
              />
              <PillButton
                label="Decision Tree"
                icon={<GitBranch className="h-3.5 w-3.5" />}
                active={adminTab === "tree"}
                variant="red"
                onClick={() => setAdminTab("tree")}
              />
            </div>
          </div>

          {loadError && (
            <div className="rounded-[18px] border border-coral/30 bg-coral-soft p-3.5 text-sm font-semibold text-coral">
              {loadError}
            </div>
          )}

          {adminTab === "analytics" ? (
            <>
              <FilterBar />
              <CrossFilterBanner />
              <KpiStrip />

              {isLoading ? (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="h-96 animate-pulse rounded-[26px] border border-hairline bg-white"
                    />
                  ))}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    <div className="lg:col-span-6">
                      <DistrictPriceChart height={440} />
                    </div>
                    <div className="lg:col-span-6">
                      <PriceRatingScatter height={420} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    <div className="lg:col-span-6">
                      <SurfaceCard
                        title="3. Data Breakdown"
                        subtitle="Click any price bar or room slice to cross-filter."
                        headerRight={
                          <div className="inline-flex rounded-full bg-well p-1 text-xs font-semibold">
                            <button
                              type="button"
                              onClick={() => setBreakdownTab("price")}
                              className={`rounded-full px-3 py-1 transition-colors ${
                                breakdownTab === "price"
                                  ? "bg-white text-ink shadow-sm"
                                  : "text-muted"
                              }`}
                            >
                              Price
                            </button>
                            <button
                              type="button"
                              onClick={() => setBreakdownTab("room")}
                              className={`rounded-full px-3 py-1 transition-colors ${
                                breakdownTab === "room"
                                  ? "bg-white text-ink shadow-sm"
                                  : "text-muted"
                              }`}
                            >
                              Room Type
                            </button>
                            <button
                              type="button"
                              onClick={() => setBreakdownTab("subscores")}
                              className={`rounded-full px-3 py-1 transition-colors ${
                                breakdownTab === "subscores"
                                  ? "bg-white text-ink shadow-sm"
                                  : "text-muted"
                              }`}
                            >
                              Quality
                            </button>
                          </div>
                        }
                      >
                        {breakdownTab === "price" && (
                          <PriceDistributionChart height={330} />
                        )}
                        {breakdownTab === "room" && (
                          <RoomTypeDonut height={330} />
                        )}
                        {breakdownTab === "subscores" && (
                          <SubScoresChart height={330} />
                        )}
                      </SurfaceCard>
                    </div>

                    <div className="lg:col-span-6">
                      <ParisMap heightClass="h-[370px]" />
                    </div>
                  </div>

                  <div className="space-y-3 pt-1">
                    <div>
                      <h2 className="text-base font-extrabold text-ink">
                        Matching Stays Sample ({kpi.totalMatches})
                      </h2>
                      <p className="text-xs text-muted">
                        {activeScopeParts.length > 0
                          ? `Filtered by: ${activeScopeParts.join(" · ")}`
                          : "Showing top-ranked stays for the current filters."}
                      </p>
                    </div>

                    {recommendations.length === 0 ? (
                      <EmptyState
                        title="No stays match this chart selection"
                        description="Reset chart selections to view all matching stays again."
                        actionLabel="Reset Chart Filters"
                        onAction={resetChartFilters}
                      />
                    ) : (
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {recommendations.slice(0, 6).map((listing) => (
                          <ListingCard key={listing.id} listing={listing} />
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </>
          ) : adminTab === "benchmark" ? (
            <>
              <SurfaceCard padding="sm" className="relative z-30 rounded-[22px]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <CustomDropdown
                      value={sortKey}
                      options={BENCHMARK_KEYS}
                      onChange={(val) => {
                        setSortKey(val);
                        runBenchmark(val);
                      }}
                      prefix="Sort Key"
                      ariaLabel="Select benchmark sort key"
                    />

                    <div className="inline-flex rounded-full bg-well p-1 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => setBenchMode("filterSort")}
                        className={`rounded-full px-3 py-1.5 transition-colors ${
                          benchMode === "filterSort"
                            ? "bg-white text-ink shadow-sm"
                            : "text-muted"
                        }`}
                      >
                        Filter + Sort
                      </button>
                      <button
                        type="button"
                        onClick={() => setBenchMode("sortOnly")}
                        className={`rounded-full px-3 py-1.5 transition-colors ${
                          benchMode === "sortOnly"
                            ? "bg-white text-ink shadow-sm"
                            : "text-muted"
                        }`}
                      >
                        Sort Only
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={runningBench}
                    onClick={() => runBenchmark(sortKey)}
                    className="inline-flex items-center gap-2 rounded-full bg-coral px-5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-coral-dark active:scale-95 disabled:opacity-50"
                  >
                    <Play className="h-3.5 w-3.5 fill-white" />
                    <span>
                      {runningBench ? "Running..." : "Run Benchmark"}
                    </span>
                  </button>
                </div>
              </SurfaceCard>

              {benchData && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <StatCard
                    label="Linear Search — O(n)"
                    value={`${benchData.searchComparison.linearMs.toFixed(4)} ms`}
                    helper={`${benchData.searchComparison.linearSteps.toLocaleString("en-US")} steps across ${benchData.searchComparison.datasetSize.toLocaleString("en-US")} records`}
                    badgeText="Sequential"
                    badgeTone="neutral"
                    icon={<Search className="h-4 w-4 text-ink" />}
                  />
                  <StatCard
                    label="Binary Search — O(log n)"
                    value={`${benchData.searchComparison.binaryMs.toFixed(4)} ms`}
                    helper={`Only ${benchData.searchComparison.binarySteps} steps to find ID #${benchData.searchComparison.targetId}`}
                    badgeText="Logarithmic"
                    badgeTone="positive"
                    icon={<Binary className="h-4 w-4 text-coral" />}
                  />
                </div>
              )}

              <SurfaceCard
                title="Sorting Performance Comparison (Quick vs Merge vs Insertion Sort)"
                subtitle="Measured on N = 100, 500, 1,000, and 2,000 records."
              >
                {benchData ? (
                  <BenchmarkChart
                    rows={benchData.rows}
                    mode={benchMode}
                    height={380}
                  />
                ) : (
                  <div className="flex h-80 items-center justify-center rounded-2xl bg-well text-xs text-muted">
                    Running benchmark...
                  </div>
                )}
              </SurfaceCard>

              {benchData && (
                <SurfaceCard padding="sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-hairline text-xs font-bold text-muted">
                          <th className="px-4 py-3">Size (N)</th>
                          <th className="px-4 py-3">Filtered</th>
                          <th className="px-4 py-3">
                            Quick Sort{" "}
                            <span className="font-normal">O(n log n)</span>
                          </th>
                          <th className="px-4 py-3">
                            Merge Sort{" "}
                            <span className="font-normal">O(n log n)</span>
                          </th>
                          <th className="px-4 py-3">
                            Insertion Sort{" "}
                            <span className="font-normal">O(n²)</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-hairline">
                        {benchData.rows.map((r) => (
                          <tr key={r.size} className="hover:bg-well/60">
                            <td className="px-4 py-3 font-bold text-ink">
                              {r.size.toLocaleString("en-US")}
                            </td>
                            <td className="px-4 py-3 text-muted">
                              {r.filteredCount}
                            </td>
                            <td className="px-4 py-3 font-semibold text-ink">
                              {(benchMode === "sortOnly"
                                ? r.quickSortMs
                                : r.quickFilterSortMs
                              ).toFixed(3)}{" "}
                              ms
                            </td>
                            <td className="px-4 py-3 font-semibold text-teal-accent">
                              {(benchMode === "sortOnly"
                                ? r.mergeSortMs
                                : r.mergeFilterSortMs
                              ).toFixed(3)}{" "}
                              ms
                            </td>
                            <td className="px-4 py-3 font-semibold text-coral">
                              {(benchMode === "sortOnly"
                                ? r.insertionSortMs
                                : r.insertionFilterSortMs
                              ).toFixed(3)}{" "}
                              ms
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </SurfaceCard>
              )}
            </>
          ) : (
            <>
              {treeData ? (
                <DecisionTreeView data={treeData} />
              ) : (
                <div className="flex h-80 items-center justify-center rounded-[26px] border border-hairline bg-white text-xs text-muted">
                  Loading Decision Tree structure...
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </RoleGuard>
  );
}
