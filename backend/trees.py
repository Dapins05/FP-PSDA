"""
trees.py
Manual CART Decision Tree (Classification & Regression Tree using Gini Impurity)
for ParisStay "Smart Value" classification.

Implements concepts from PSDA W14 Trees:
- Binary Tree structure (DecisionNode) with recursive grow()
- Gini Impurity: G = 1 - sum(p_k^2)
- Tree metrics & traversals: height, node/leaf counts, preorder serialization,
  and postorder feature-importance accumulation
- O(depth) root-to-leaf path evaluation returning natural-language reasons
"""

from dataclasses import dataclass, field
from time import perf_counter_ns
from typing import Any, Optional

from analytics import LANDMARK, hitung_jarak

EIFFEL_COORDS = LANDMARK["Eiffel Tower"]

FEATURE_KEYS = [
    "price",
    "price_vs_area_pct",
    "price_per_guest",
    "rating_stars",
    "distance_km",
    "accommodates",
]

FEATURE_LABELS: dict[str, str] = {
    "price": "Nightly Price (€)",
    "price_vs_area_pct": "Price vs District Avg (%)",
    "price_per_guest": "Price per Guest (€)",
    "rating_stars": "Guest Rating (★)",
    "distance_km": "Distance to Eiffel Tower (km)",
    "accommodates": "Guest Capacity",
}

CLASSES = ("Great Value", "Fair Price", "Premium")


@dataclass
class DecisionNode:
    node_id: int
    depth: int
    is_leaf: bool
    samples: int
    gini: float
    prediction: str
    confidence: float
    class_counts: dict[str, int] = field(default_factory=dict)
    feature: Optional[str] = None
    threshold: Optional[float] = None
    gini_gain: float = 0.0
    left: Optional["DecisionNode"] = None
    right: Optional["DecisionNode"] = None


def extract_features(
    item: dict[str, Any],
    district_averages: Optional[dict[str, dict[str, Any]]] = None,
) -> dict[str, float]:
    """Extract numeric stay attributes used as split features by the tree."""
    price = float(item.get("price") or 0.0)
    accommodates = float(max(1, int(item.get("accommodates") or 1)))
    rating_raw = float(item.get("review_scores_rating") or 0.0)
    rating_stars = round(rating_raw / 20.0, 2) if rating_raw > 0 else 0.0

    area_info = (district_averages or {}).get(str(item.get("neighbourhood") or ""), {})
    area_avg = float(area_info.get("avg") or 0.0)
    price_vs_area_pct = (
        ((price - area_avg) / area_avg) * 100.0 if area_avg > 0 else 0.0
    )

    if "jarak" in item and item.get("jarak") is not None:
        dist_km = float(item["jarak"])
    else:
        lat = float(item.get("latitude") or EIFFEL_COORDS["lat"])
        lon = float(item.get("longitude") or EIFFEL_COORDS["lon"])
        dist_km = hitung_jarak(lat, lon, EIFFEL_COORDS["lat"], EIFFEL_COORDS["lon"])

    return {
        "price": round(price, 2),
        "price_vs_area_pct": round(price_vs_area_pct, 2),
        "price_per_guest": round(price / accommodates, 2),
        "rating_stars": rating_stars,
        "distance_km": round(dist_km, 2),
        "accommodates": accommodates,
    }


def _compute_target_tier(features: dict[str, float], item: dict[str, Any]) -> str:
    """Assign supervised ground-truth value tier from price, rating, and location."""
    score = 0.0
    rel = features["price_vs_area_pct"]
    ppg = features["price_per_guest"]
    stars = features["rating_stars"]
    dist = features["distance_km"]
    price = features["price"]

    if rel <= -20.0:
        score += 1.5
    elif rel <= -8.0:
        score += 0.75
    elif rel >= 25.0:
        score -= 1.5
    elif rel >= 10.0:
        score -= 0.75

    if ppg <= 32.0:
        score += 1.0
    elif ppg <= 45.0:
        score += 0.4
    elif ppg >= 75.0:
        score -= 1.25
    elif ppg >= 55.0:
        score -= 0.6

    if stars >= 4.8:
        score += 1.0
    elif stars >= 4.6:
        score += 0.5
    elif 0.0 < stars < 4.3:
        score -= 1.0
    elif stars == 0.0:
        score -= 0.75

    if dist <= 3.0:
        score += 0.4
    elif dist >= 6.0:
        score -= 0.4

    if item.get("host_is_superhost"):
        score += 0.5

    if price >= 175.0 or score <= -0.9:
        return "Premium"
    if score >= 1.9 and price <= 145.0 and stars >= 4.5:
        return "Great Value"
    return "Fair Price"


def _count_classes(rows: list[dict[str, Any]]) -> dict[str, int]:
    counts = {cls: 0 for cls in CLASSES}
    for row in rows:
        label = str(row["label"])
        counts[label] = counts.get(label, 0) + 1
    return counts


def gini_impurity(counts: dict[str, int], total: int) -> float:
    """Compute Gini impurity G = 1 - sum((count_c / n)^2)."""
    if total <= 0:
        return 0.0
    sum_sq = 0.0
    for count in counts.values():
        if count > 0:
            p = count / total
            sum_sq += p * p
    return 1.0 - sum_sq


def _majority_class(counts: dict[str, int], total: int) -> tuple[str, float]:
    best_cls = "Fair Price"
    best_cnt = -1
    for cls in CLASSES:
        cnt = counts.get(cls, 0)
        if cnt > best_cnt:
            best_cnt = cnt
            best_cls = cls
    confidence = (best_cnt / total) if total > 0 else 0.0
    return best_cls, round(confidence, 3)


def _candidate_thresholds(values: list[float], max_bins: int = 16) -> list[float]:
    unique_vals = sorted(set(values))
    if len(unique_vals) < 2:
        return []

    if len(unique_vals) <= max_bins + 1:
        return [
            round((unique_vals[i] + unique_vals[i + 1]) / 2.0, 2)
            for i in range(len(unique_vals) - 1)
        ]

    thresholds: list[float] = []
    step = (len(unique_vals) - 1) / float(max_bins)
    for b in range(1, max_bins + 1):
        idx = min(len(unique_vals) - 2, max(0, int(b * step) - 1))
        mid = round((unique_vals[idx] + unique_vals[idx + 1]) / 2.0, 2)
        if not thresholds or mid > thresholds[-1]:
            thresholds.append(mid)
    return thresholds


def _best_split(
    rows: list[dict[str, Any]],
    parent_gini: float,
    min_samples_leaf: int,
) -> Optional[tuple[str, float, float, list[dict[str, Any]], list[dict[str, Any]]]]:
    total = len(rows)
    best_gain = 0.0
    best_result: Optional[
        tuple[str, float, float, list[dict[str, Any]], list[dict[str, Any]]]
    ] = None

    for feat in FEATURE_KEYS:
        vals = [row["features"][feat] for row in rows]
        for thr in _candidate_thresholds(vals):
            left_rows: list[dict[str, Any]] = []
            right_rows: list[dict[str, Any]] = []
            left_counts = {cls: 0 for cls in CLASSES}
            right_counts = {cls: 0 for cls in CLASSES}

            for row in rows:
                lbl = row["label"]
                if row["features"][feat] <= thr:
                    left_rows.append(row)
                    left_counts[lbl] += 1
                else:
                    right_rows.append(row)
                    right_counts[lbl] += 1

            n_left = len(left_rows)
            n_right = len(right_rows)
            if n_left < min_samples_leaf or n_right < min_samples_leaf:
                continue

            weighted_gini = (
                (n_left / total) * gini_impurity(left_counts, n_left)
                + (n_right / total) * gini_impurity(right_counts, n_right)
            )
            gain = parent_gini - weighted_gini
            if gain > best_gain:
                best_gain = gain
                best_result = (feat, thr, gain, left_rows, right_rows)

    return best_result


def grow_decision_tree(
    rows: list[dict[str, Any]],
    max_depth: int = 4,
    min_samples_split: int = 30,
    min_samples_leaf: int = 18,
    min_gini_gain: float = 0.005,
) -> DecisionNode:
    """Recursively grow a CART binary Decision Tree using Gini impurity reduction."""
    next_id = [1]

    def _grow(subset: list[dict[str, Any]], depth: int) -> DecisionNode:
        node_id = next_id[0]
        next_id[0] += 1

        n = len(subset)
        counts = _count_classes(subset)
        node_gini = gini_impurity(counts, n)
        pred, conf = _majority_class(counts, n)

        if depth >= max_depth or n < min_samples_split or node_gini <= 0.01:
            return DecisionNode(
                node_id=node_id,
                depth=depth,
                is_leaf=True,
                samples=n,
                gini=round(node_gini, 4),
                prediction=pred,
                confidence=conf,
                class_counts=counts,
            )

        split = _best_split(subset, node_gini, min_samples_leaf)
        if split is None or split[2] < min_gini_gain:
            return DecisionNode(
                node_id=node_id,
                depth=depth,
                is_leaf=True,
                samples=n,
                gini=round(node_gini, 4),
                prediction=pred,
                confidence=conf,
                class_counts=counts,
            )

        feat, thr, gain, left_rows, right_rows = split
        left_child = _grow(left_rows, depth + 1)
        right_child = _grow(right_rows, depth + 1)

        return DecisionNode(
            node_id=node_id,
            depth=depth,
            is_leaf=False,
            samples=n,
            gini=round(node_gini, 4),
            prediction=pred,
            confidence=conf,
            class_counts=counts,
            feature=feat,
            threshold=round(thr, 2),
            gini_gain=round(gain, 4),
            left=left_child,
            right=right_child,
        )

    return _grow(rows, 0)


def tree_height(node: Optional[DecisionNode]) -> int:
    """Compute maximum edge depth (height) of the binary tree."""
    if node is None or node.is_leaf:
        return 0
    return 1 + max(tree_height(node.left), tree_height(node.right))


def count_nodes(node: Optional[DecisionNode]) -> int:
    if node is None:
        return 0
    return 1 + count_nodes(node.left) + count_nodes(node.right)


def count_leaves(node: Optional[DecisionNode]) -> int:
    if node is None:
        return 0
    if node.is_leaf:
        return 1
    return count_leaves(node.left) + count_leaves(node.right)


def compute_feature_importance(root: DecisionNode) -> list[dict[str, Any]]:
    """Accumulate weighted Gini gain via postorder traversal, normalized to 100%."""
    raw_scores = {feat: 0.0 for feat in FEATURE_KEYS}

    def _postorder(node: Optional[DecisionNode]) -> None:
        if node is None or node.is_leaf:
            return
        _postorder(node.left)
        _postorder(node.right)
        if node.feature is not None:
            raw_scores[node.feature] += node.samples * node.gini_gain

    _postorder(root)
    total_score = sum(raw_scores.values())
    items = []
    for feat in FEATURE_KEYS:
        pct = (raw_scores[feat] / total_score * 100.0) if total_score > 0 else 0.0
        items.append(
            {
                "feature": feat,
                "label": FEATURE_LABELS[feat],
                "importancePct": round(pct, 1),
            }
        )
    items.sort(key=lambda x: x["importancePct"], reverse=True)
    return items


def serialize_tree(node: Optional[DecisionNode]) -> Optional[dict[str, Any]]:
    """Preorder serialization of DecisionNode into a JSON-friendly structure."""
    if node is None:
        return None
    return {
        "nodeId": node.node_id,
        "depth": node.depth,
        "isLeaf": node.is_leaf,
        "samples": node.samples,
        "gini": node.gini,
        "prediction": node.prediction,
        "confidence": node.confidence,
        "classCounts": node.class_counts,
        "feature": node.feature,
        "featureLabel": FEATURE_LABELS.get(node.feature, node.feature)
        if node.feature
        else None,
        "threshold": node.threshold,
        "giniGain": node.gini_gain,
        "left": serialize_tree(node.left),
        "right": serialize_tree(node.right),
    }


def _format_step_reason(
    feature: str,
    val: float,
    threshold: float,
    went_left: bool,
) -> str:
    """Turn a single Decision Tree split into a clean English explanation for guests."""
    if feature == "price":
        if went_left:
            return f"Nightly rate (€{val:.0f}) stays within the €{threshold:.0f} value benchmark"
        return f"Nightly rate (€{val:.0f}) sits in a higher tier above €{threshold:.0f}"

    if feature == "price_vs_area_pct":
        if went_left:
            if val <= 0:
                return f"Priced {abs(val):.0f}% below the neighborhood average"
            return f"Within +{val:.0f}% of the local district average"
        return f"Priced {val:.0f}% above the neighborhood average"

    if feature == "price_per_guest":
        if went_left:
            return f"Strong per-guest value (€{val:.0f} per guest)"
        return f"Higher per-guest cost (€{val:.0f} per guest)"

    if feature == "rating_stars":
        if went_left:
            if val <= 0:
                return "Limited guest review history available"
            return f"Guest rating ({val:.2f}★) is below the {threshold:.2f}★ standout mark"
        return f"High guest satisfaction ({val:.2f}★ overall rating)"

    if feature == "distance_km":
        if went_left:
            return f"Convenient location ({val:.1f} km from Eiffel Tower)"
        return f"Located {val:.1f} km from central Eiffel Tower"

    if feature == "accommodates":
        guests = int(round(val))
        if went_left:
            return f"Compact layout sized for {guests} {'guest' if guests == 1 else 'guests'}"
        return f"Spacious capacity for up to {guests} guests"

    op = "<=" if went_left else ">"
    label = FEATURE_LABELS.get(feature, feature)
    return f"{label} ({val:.1f}) {op} {threshold:.1f}"


def evaluate_listing(
    root: DecisionNode,
    item: dict[str, Any],
    district_averages: Optional[dict[str, dict[str, Any]]] = None,
) -> dict[str, Any]:
    """Traverse root -> leaf in O(depth) and return tier, confidence, and natural reasons."""
    feats = extract_features(item, district_averages)
    node = root
    reasons: list[str] = []
    seen_features: set[str] = set()

    while not node.is_leaf and node.feature is not None and node.threshold is not None:
        feat = node.feature
        thr = node.threshold
        val = feats[feat]
        went_left = val <= thr

        if feat not in seen_features:
            reasons.append(_format_step_reason(feat, val, thr, went_left))
            seen_features.add(feat)

        next_node = node.left if went_left else node.right
        if next_node is None:
            break
        node = next_node

    return {
        "tier": node.prediction,
        "confidence": node.confidence,
        "reasons": reasons[:4],
        "pathDepth": node.depth,
    }


def train_value_decision_tree(
    data: list[dict[str, Any]],
    district_averages: Optional[dict[str, dict[str, Any]]] = None,
    max_depth: int = 4,
) -> dict[str, Any]:
    """Train the CART Decision Tree on the Paris listings dataset and measure stats."""
    t0 = perf_counter_ns()

    training_rows: list[dict[str, Any]] = []
    for item in data:
        feats = extract_features(item, district_averages)
        training_rows.append(
            {
                "features": feats,
                "label": _compute_target_tier(feats, item),
                "item": item,
            }
        )

    root = grow_decision_tree(training_rows, max_depth=max_depth)
    build_ms = (perf_counter_ns() - t0) / 1_000_000.0

    # Measure prediction accuracy and average O(depth) evaluation latency
    t_eval = perf_counter_ns()
    correct = 0
    for row in training_rows:
        res = evaluate_listing(root, row["item"], district_averages)
        if res["tier"] == row["label"]:
            correct += 1
    eval_ns = perf_counter_ns() - t_eval

    n_total = len(training_rows)
    accuracy_pct = (correct / n_total * 100.0) if n_total > 0 else 0.0
    avg_eval_us = (eval_ns / max(1, n_total)) / 1_000.0

    counts = _count_classes(training_rows)
    summary = {
        "algorithm": "CART Decision Tree (Gini Impurity)",
        "height": tree_height(root),
        "totalNodes": count_nodes(root),
        "leafCount": count_leaves(root),
        "trainingSamples": n_total,
        "accuracyPct": round(accuracy_pct, 1),
        "buildTimeMs": round(build_ms, 2),
        "avgEvalUs": round(avg_eval_us, 2),
        "classDistribution": counts,
    }

    return {
        "root": root,
        "summary": summary,
        "featureImportance": compute_feature_importance(root),
        "serializedTree": serialize_tree(root),
    }
