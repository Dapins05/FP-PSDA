"""
analytics.py
Analytics, travel ETA, derived pricing/rating rules, and Hash Table aggregations.
Uses merge_sort() from sorting.py (Role 3).
"""

import math
from typing import Any, Optional

from sorting import merge_sort

DEFAULT_ROOM_TYPE_ORDER = [
    "Entire place",
    "Private room",
    "Hotel room",
    "Shared room",
]

LANDMARK = {
    "Eiffel Tower": {
        "lat": 48.8584,
        "lon": 2.2945,
        "subtitle": "Champ de Mars, 7th Arrondissement",
    },
    "Louvre Museum": {
        "lat": 48.8606,
        "lon": 2.3376,
        "subtitle": "Rue de Rivoli, 1st Arrondissement",
    },
    "Notre-Dame": {
        "lat": 48.8530,
        "lon": 2.3499,
        "subtitle": "Île de la Cité, 4th Arrondissement",
    },
}

SUBSCORE_FIELDS = [
    ("review_scores_cleanliness", "Cleanliness"),
    ("review_scores_location", "Location"),
    ("review_scores_value", "Value"),
    ("review_scores_accuracy", "Accuracy"),
    ("review_scores_communication", "Communication"),
    ("review_scores_checkin", "Check-in"),
]


def hitung_jarak(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Straight-line distance (km) in Paris: 1° lat ≈ 111 km, 1° lon ≈ 73 km."""
    dy = (lat1 - lat2) * 111.0
    dx = (lon1 - lon2) * 73.0
    return (dx ** 2 + dy ** 2) ** 0.5


def estimate_travel_eta(distance_km: float) -> tuple[int, str]:
    """Estimate Paris urban travel minutes and mode from straight-line distance."""
    safe_km = max(0.0, distance_km)
    route_km = safe_km * 1.25

    if safe_km <= 1.3:
        minutes = max(2, round((route_km / 4.8) * 60))
        return minutes, "walk"

    minutes = max(8, round(4 + (route_km / 22.0) * 60))
    return minutes, "by Metro"


def format_short_eta(distance_km: float) -> str:
    minutes, mode = estimate_travel_eta(distance_km)
    return f"{minutes} min {mode}"


def format_eta(distance_km: float, landmark_name: str) -> str:
    minutes, mode = estimate_travel_eta(distance_km)
    return f"{minutes} min {mode} to {landmark_name}"


def enrich_listing_metrics(
    item: dict[str, Any],
    paris_avg_price: float,
    district_averages: Optional[dict[str, dict[str, Any]]] = None,
    landmark_name: str = "Eiffel Tower",
) -> dict[str, Any]:
    """Attach server-computed rating stars, deal/district percentages, and travel ETA."""
    enriched = dict(item)
    rating = float(item.get("review_scores_rating") or 0.0)
    price = float(item.get("price") or 0.0)

    enriched["ratingStars"] = round(rating / 20.0, 2) if rating > 0 else None
    enriched["savePct"] = (
        round((1.0 - price / paris_avg_price) * 100)
        if paris_avg_price > 0 and price <= paris_avg_price * 0.85
        else 0
    )

    area_info = (district_averages or {}).get(item.get("neighbourhood", ""), {})
    area_avg = float(area_info.get("avg") or 0.0)
    enriched["diffVsAreaPct"] = (
        round(((price - area_avg) / area_avg) * 100.0, 1)
        if area_avg > 0
        else 0.0
    )

    if "jarak" in item:
        dist_km = float(item["jarak"])
        eta_min, eta_mode = estimate_travel_eta(dist_km)
        enriched["etaMinutes"] = eta_min
        enriched["etaMode"] = eta_mode
        enriched["etaShort"] = f"{eta_min} min {eta_mode}"
        enriched["etaLabel"] = f"{eta_min} min {eta_mode} to {landmark_name}"

    return enriched


def rata_harga_per_area(data: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    """Hash table: aggregate average price, count, and price list per district."""
    tabel: dict[str, dict[str, Any]] = {}
    for item in data:
        area = item["neighbourhood"]
        if area not in tabel:
            tabel[area] = {"total": 0.0, "count": 0, "prices": []}
        tabel[area]["total"] += item["price"]
        tabel[area]["count"] += 1
        tabel[area]["prices"].append(item["price"])

    hasil: dict[str, dict[str, Any]] = {}
    for area, info in tabel.items():
        hasil[area] = {
            "avg": info["total"] / info["count"],
            "count": info["count"],
            "prices": info["prices"],
        }
    return hasil


def compute_boxplot_stats(prices: list[float], cap_max: float = 600.0) -> list[float]:
    """Compute boxplot quartiles [min, Q1, median, Q3, max] manually."""
    if not prices:
        return [0.0, 0.0, 0.0, 0.0, 0.0]

    arr = [min(p, cap_max) for p in prices]
    for i in range(1, len(arr)):
        key_val = arr[i]
        j = i - 1
        while j >= 0 and arr[j] > key_val:
            arr[j + 1] = arr[j]
            j -= 1
        arr[j + 1] = key_val

    def quantile(q: float) -> float:
        pos = (len(arr) - 1) * q
        base = int(math.floor(pos))
        rest = pos - base
        if base + 1 < len(arr):
            return arr[base] + rest * (arr[base + 1] - arr[base])
        return arr[base]

    return [
        round(arr[0], 2),
        round(quantile(0.25), 2),
        round(quantile(0.5), 2),
        round(quantile(0.75), 2),
        round(arr[-1], 2),
    ]


def sebaran_harga(data: list[dict[str, Any]]) -> dict[int, int]:
    """Hash table: count stays in each €50 price bucket."""
    tabel: dict[int, int] = {}
    for item in data:
        batas = min(int(item["price"] // 50) * 50, 500)
        tabel[batas] = tabel.get(batas, 0) + 1
    return tabel


def komposisi_tipe_kamar(data: list[dict[str, Any]]) -> dict[str, int]:
    """Hash table: count stays per room type."""
    tabel: dict[str, int] = {}
    for item in data:
        rt = item["room_type"]
        tabel[rt] = tabel.get(rt, 0) + 1
    return tabel


def rata_sub_skor(data: list[dict[str, Any]]) -> list[float]:
    """Compute average 6 Airbnb review sub-scores (0-10 scale)."""
    sums = [0.0] * len(SUBSCORE_FIELDS)
    counts = [0] * len(SUBSCORE_FIELDS)

    for item in data:
        for idx, (field, _) in enumerate(SUBSCORE_FIELDS):
            val = item.get(field, 0.0)
            if val > 0:
                sums[idx] += val
                counts[idx] += 1

    return [
        round(sums[idx] / counts[idx], 3) if counts[idx] > 0 else 0.0
        for idx in range(len(SUBSCORE_FIELDS))
    ]


def _median_price(items: list[dict[str, Any]]) -> float:
    if not items:
        return 0.0
    urut = merge_sort(items, key="price", ascending=True)
    return urut[len(urut) // 2]["price"]


def build_query_analytics(
    base_results: list[dict[str, Any]],
    filtered_results: list[dict[str, Any]],
    recommendations: list[dict[str, Any]],
    total_listings: int,
    paris_avg_price: float,
    room_type_source: Optional[list[dict[str, Any]]] = None,
    landmark_name: str = "Eiffel Tower",
    district_averages: Optional[dict[str, dict[str, Any]]] = None,
) -> dict[str, Any]:
    """Build KPIs, chart datasets, and map points from filtered/sorted results."""
    top_ids = {item["id"] for item in recommendations}

    total_matches = len(filtered_results)
    pct_total = (total_matches / total_listings * 100.0) if total_listings else 0.0
    price_sum = 0.0
    rating_sum = 0.0
    rated_count = 0
    great_value_count = 0
    nearest_km = float("inf")

    for item in filtered_results:
        price_sum += item["price"]
        if item["review_scores_rating"] > 0:
            rating_sum += item["review_scores_rating"]
            rated_count += 1
        if item.get("valueTier") == "Great Value":
            great_value_count += 1
        if item.get("jarak", 0.0) < nearest_km:
            nearest_km = item["jarak"]

    avg_price = (price_sum / total_matches) if total_matches > 0 else 0.0
    diff_pct = (
        ((avg_price - paris_avg_price) / paris_avg_price) * 100.0
        if avg_price > 0 and paris_avg_price > 0
        else 0.0
    )
    avg_rating = (rating_sum / rated_count) if rated_count > 0 else 0.0
    avg_rating_stars = round(avg_rating / 20.0, 2) if avg_rating > 0 else None
    has_nearest = math.isfinite(nearest_km)

    dist_agg = rata_harga_per_area(base_results)
    dist_rows = merge_sort(
        [
            {
                "area": area_name,
                "avg": round(info["avg"], 2),
                "diffVsParisPct": (
                    round(((info["avg"] - paris_avg_price) / paris_avg_price) * 100.0, 1)
                    if paris_avg_price > 0
                    else 0.0
                ),
                "count": info["count"],
                "boxplot": compute_boxplot_stats(info["prices"], 600.0),
            }
            for area_name, info in dist_agg.items()
        ],
        key="avg",
        ascending=True,
    )
    base_avg_price = (
        sum(item["price"] for item in base_results) / len(base_results)
        if base_results
        else 0.0
    )

    bucket_table = sebaran_harga(base_results)
    bucket_rows = merge_sort(
        [
            {
                "batas": b,
                "label": "€500+" if b == 500 else f"€{b}–{b + 49}",
                "jumlah": cnt,
            }
            for b, cnt in bucket_table.items()
        ],
        key="batas",
        ascending=True,
    )

    room_table = komposisi_tipe_kamar(
        room_type_source if room_type_source is not None else base_results
    )
    room_rows: list[dict[str, Any]] = []
    seen_rt: set[str] = set()
    for rt in DEFAULT_ROOM_TYPE_ORDER:
        seen_rt.add(rt)
        room_rows.append({"roomType": rt, "count": room_table.get(rt, 0)})
    for rt, cnt in room_table.items():
        if rt not in seen_rt:
            room_rows.append({"roomType": rt, "count": cnt})

    rated_items = [item for item in filtered_results if item["review_scores_rating"] > 0]
    unrated_count = len(filtered_results) - len(rated_items)
    capped_items = [item for item in rated_items if item["price"] <= 500]
    scatter_points = [
        {
            "id": item["id"],
            "name": item["name"],
            "neighbourhood": item["neighbourhood"],
            "room_type": item["room_type"],
            "price": item["price"],
            "review_scores_rating": item["review_scores_rating"],
            "accommodates": item["accommodates"],
            "host_is_superhost": item.get("host_is_superhost", False),
        }
        for item in rated_items
    ]

    map_points = []
    for item in filtered_results:
        if item["id"] in top_ids:
            continue
        dist_val = float(item.get("jarak", 0.0))
        map_points.append({
            "id": item["id"],
            "name": item["name"],
            "neighbourhood": item["neighbourhood"],
            "room_type": item["room_type"],
            "price": item["price"],
            "review_scores_rating": item["review_scores_rating"],
            "latitude": item["latitude"],
            "longitude": item["longitude"],
            "jarak": dist_val,
            "etaLabel": format_eta(dist_val, landmark_name),
        })
        if len(map_points) >= 700:
            break

    return {
        "kpi": {
            "totalMatches": total_matches,
            "pctTotal": round(pct_total, 1),
            "avgPrice": round(avg_price, 1),
            "diffPctVsParis": round(diff_pct, 1),
            "avgRating": round(avg_rating, 1),
            "avgRatingStars": avg_rating_stars,
            "ratedCount": rated_count,
            "greatValueCount": great_value_count,
            "nearestKm": round(nearest_km, 2) if has_nearest else None,
            "nearestEtaShort": format_short_eta(nearest_km) if has_nearest else None,
        },
        "mapPoints": map_points,
        "scatterData": {
            "points": scatter_points,
            "unratedCount": unrated_count,
            "medianPriceAll": round(_median_price(rated_items), 2),
            "medianPriceCapped": round(_median_price(capped_items if capped_items else rated_items), 2),
        },
        "districtChart": {
            "filteredAvg": round(base_avg_price, 2),
            "items": dist_rows,
        },
        "priceDistribution": bucket_rows,
        "roomTypeDistribution": room_rows,
        "activeSubScores": rata_sub_skor(filtered_results),
    }
