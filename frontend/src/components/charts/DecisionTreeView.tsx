"use client";

import React, { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Gauge,
  GitBranch,
  Layers,
  Sparkles,
  Target,
} from "lucide-react";
import { StatCard, SurfaceCard } from "@/components/ui";
import type { DecisionTreeNode, TreeResponse, ValueTier } from "@/types/listing";

const TIER_STYLES: Record<ValueTier, { badge: string; border: string }> = {
  "Great Value": {
    badge: "bg-emerald-600 text-white",
    border: "border-emerald-200 bg-emerald-50/60",
  },
  "Fair Price": {
    badge: "bg-slate-700 text-white",
    border: "border-hairline bg-canvas",
  },
  Premium: {
    badge: "bg-coral text-white",
    border: "border-coral/25 bg-coral-soft/60",
  },
};

function TreeNodeBranch({
  node,
  branchLabel,
  defaultExpandedDepth,
}: {
  node: DecisionTreeNode;
  branchLabel?: "True (<=)" | "False (>)";
  defaultExpandedDepth: number;
}) {
  const [expanded, setExpanded] = useState(node.depth < defaultExpandedDepth);
  const style = TIER_STYLES[node.prediction] ?? TIER_STYLES["Fair Price"];
  const totalDist = node.samples || 1;
  const greatPct = Math.round(
    ((node.classCounts["Great Value"] ?? 0) / totalDist) * 100
  );
  const fairPct = Math.round(
    ((node.classCounts["Fair Price"] ?? 0) / totalDist) * 100
  );
  const premPct = Math.max(0, 100 - greatPct - fairPct);

  return (
    <div className="space-y-2">
      <div
        className={`rounded-2xl border p-3 transition-colors ${
          node.isLeaf ? style.border : "border-hairline bg-white"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {branchLabel && (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                  branchLabel.startsWith("True")
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-coral-soft text-coral"
                }`}
              >
                {branchLabel}
              </span>
            )}

            {!node.isLeaf && (
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-well text-ink transition-colors hover:bg-ink hover:text-white"
                aria-label={expanded ? "Collapse branch" : "Expand branch"}
              >
                {expanded ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
              </button>
            )}

            {node.isLeaf ? (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${style.badge}`}
              >
                {node.prediction}
              </span>
            ) : (
              <span className="text-xs font-extrabold text-ink sm:text-sm">
                {node.featureLabel ?? node.feature} &lt;= {node.threshold}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-muted">
            <span>n = {node.samples.toLocaleString("en-US")}</span>
            <span>·</span>
            <span>Gini = {node.gini.toFixed(3)}</span>
            {!node.isLeaf && (
              <>
                <span>·</span>
                <span className="text-emerald-700">
                  Gain +{node.giniGain.toFixed(3)}
                </span>
              </>
            )}
            {node.isLeaf && (
              <>
                <span>·</span>
                <span className="font-bold text-ink">
                  {(node.confidence * 100).toFixed(0)}% pure
                </span>
              </>
            )}
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex h-1.5 w-40 overflow-hidden rounded-full bg-well">
            <div
              className="bg-emerald-500"
              style={{ width: `${greatPct}%` }}
              title={`Great Value: ${node.classCounts["Great Value"] ?? 0}`}
            />
            <div
              className="bg-slate-400"
              style={{ width: `${fairPct}%` }}
              title={`Fair Price: ${node.classCounts["Fair Price"] ?? 0}`}
            />
            <div
              className="bg-coral"
              style={{ width: `${premPct}%` }}
              title={`Premium: ${node.classCounts["Premium"] ?? 0}`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-muted">
            <span>
              <strong className="text-emerald-700">
                {node.classCounts["Great Value"] ?? 0}
              </strong>{" "}
              Great Value
            </span>
            <span>·</span>
            <span>
              <strong className="text-ink">
                {node.classCounts["Fair Price"] ?? 0}
              </strong>{" "}
              Fair Price
            </span>
            <span>·</span>
            <span>
              <strong className="text-coral">
                {node.classCounts["Premium"] ?? 0}
              </strong>{" "}
              Premium
            </span>
          </div>
        </div>
      </div>

      {!node.isLeaf && expanded && (
        <div className="ml-4 space-y-2 border-l-2 border-hairline pl-4 sm:ml-6 sm:pl-5">
          {node.left && (
            <TreeNodeBranch
              node={node.left}
              branchLabel="True (<=)"
              defaultExpandedDepth={defaultExpandedDepth}
            />
          )}
          {node.right && (
            <TreeNodeBranch
              node={node.right}
              branchLabel="False (>)"
              defaultExpandedDepth={defaultExpandedDepth}
            />
          )}
        </div>
      )}
    </div>
  );
}

export function DecisionTreeView({ data }: { data: TreeResponse }) {
  const { summary, featureImportance, tree } = data;
  const [treeKey, setTreeKey] = useState(0);
  const [expandDepth, setExpandDepth] = useState(4);

  const greatCount = summary.classDistribution["Great Value"] ?? 0;
  const greatPct =
    summary.trainingSamples > 0
      ? ((greatCount / summary.trainingSamples) * 100).toFixed(1)
      : "0.0";

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="CART Tree Depth & Size"
          value={`Height ${summary.height}`}
          helper={`${summary.totalNodes} nodes · ${summary.leafCount} leaves`}
          badgeText="Gini Impurity"
          badgeTone="neutral"
          icon={<GitBranch className="h-4 w-4 text-coral" />}
        />
        <StatCard
          label="Classification Accuracy"
          value={`${summary.accuracyPct.toFixed(1)}%`}
          helper={`Trained on ${summary.trainingSamples.toLocaleString("en-US")} stays`}
          badgeText={`${summary.buildTimeMs.toFixed(1)} ms build`}
          badgeTone="positive"
          icon={<Target className="h-4 w-4 text-emerald-600" />}
        />
        <StatCard
          label="Path Lookup Speed"
          value={`${summary.avgEvalUs.toFixed(2)} µs`}
          helper="Average root-to-leaf check"
          badgeText="O(depth)"
          badgeTone="neutral"
          icon={<Gauge className="h-4 w-4 text-ink" />}
        />
        <StatCard
          label="Great Value Picks"
          value={greatCount.toLocaleString("en-US")}
          helper={`${greatPct}% of active Paris listings`}
          badgeText="Badge Enabled"
          badgeTone="positive"
          icon={<Sparkles className="h-4 w-4 text-emerald-600" />}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <SurfaceCard
            title="Feature Importance"
            subtitle="Weighted Gini impurity reduction accumulated via postorder traversal."
          >
            <div className="space-y-3.5">
              {featureImportance.map((item) => (
                <div key={item.feature} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-ink">
                    <span>{item.label}</span>
                    <span className="text-coral">
                      {item.importancePct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-well">
                    <div
                      className="h-full rounded-full bg-coral transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(2, item.importancePct))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 space-y-2 rounded-2xl bg-well p-3.5 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-ink">
                <Layers className="h-3.5 w-3.5 text-coral" />
                <span>Class Distribution</span>
              </div>
              <div className="flex items-center justify-between text-muted">
                <span>Great Value</span>
                <span className="font-bold text-emerald-700">
                  {(summary.classDistribution["Great Value"] ?? 0).toLocaleString(
                    "en-US"
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between text-muted">
                <span>Fair Price</span>
                <span className="font-bold text-ink">
                  {(summary.classDistribution["Fair Price"] ?? 0).toLocaleString(
                    "en-US"
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between text-muted">
                <span>Premium</span>
                <span className="font-bold text-coral">
                  {(summary.classDistribution["Premium"] ?? 0).toLocaleString(
                    "en-US"
                  )}
                </span>
              </div>
            </div>
          </SurfaceCard>
        </div>

        <div className="lg:col-span-8">
          <SurfaceCard
            title="CART Binary Decision Tree"
            subtitle="Explore split thresholds, Gini impurity, and leaf class predictions."
            headerRight={
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setExpandDepth(5);
                    setTreeKey((k) => k + 1);
                  }}
                  className="rounded-full border border-hairline bg-white px-3 py-1 text-xs font-bold text-ink hover:bg-well"
                >
                  Expand All
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExpandDepth(1);
                    setTreeKey((k) => k + 1);
                  }}
                  className="rounded-full border border-hairline bg-white px-3 py-1 text-xs font-bold text-ink hover:bg-well"
                >
                  Compact
                </button>
              </div>
            }
          >
            {tree ? (
              <div key={treeKey} className="max-h-[560px] overflow-y-auto pr-1">
                <TreeNodeBranch
                  node={tree}
                  defaultExpandedDepth={expandDepth}
                />
              </div>
            ) : (
              <div className="flex h-48 items-center justify-center rounded-2xl bg-well text-xs text-muted">
                Tree structure unavailable.
              </div>
            )}
          </SurfaceCard>
        </div>
      </div>
    </div>
  );
}
