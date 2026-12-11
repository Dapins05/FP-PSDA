"""
app.py
System Integrator (Role 5) — FastAPI Backend yang mengintegrasikan seluruh modul tim:
- Role 1 (auth_data_favorites.py): Load data Paris, HashTable Auth + Linked-List Stack Favorit
- Role 2 (search.py): Linear Search manual + Binary Search O(log n) + Benchmark Search
- Role 3 (sorting.py & benchmark.py): Quick/Merge/Insertion Sort manual + Benchmark Engine
- Role 4 & 5 (analytics.py): Jarak landmark, Hash Table agregasi, & payload dashboard interaktif

Jalankan:
    python app.py
"""

import csv
import json
import math
from pathlib import Path
from random import Random
from time import perf_counter_ns
from typing import Any, Optional

import uvicorn
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from analytics import (
    LANDMARK,
    build_query_analytics,
    enrich_listing_metrics,
    estimate_travel_eta,
    format_short_eta,
    hitung_jarak,
    rata_harga_per_area,
    rata_sub_skor,
)
from auth_data_favorites import (
    HashTable,
    buat_favorites,
    buat_users,
    lihat_favorit,
    login as auth_login,
    load_data as load_paris_csv,
    register as auth_register,
    tambah_favorit,
    undo_favorit,
)
from benchmark import BIG_O, benchmark_engine
from fuzzy_search import build_search_index, fuzzy_filter
from search import benchmark_search, binary_search, linear_search
from sorting import merge_sort, sort_listings
from trees import evaluate_listing, train_value_decision_tree

BASE_DIR = Path(__file__).resolve().parent
SAMPLE_SIZE = 2500


def _perbaiki_teks(teks: str) -> str:
    try:
        return teks.encode("cp1252").decode("utf-8")
    except (UnicodeEncodeError, UnicodeDecodeError):
        return teks


def _to_float(val: Any, default: float = 0.0) -> float:
    try:
        if val is None or str(val).strip().lower() in ("", "nan", "none"):
            return default
        num = float(val)
        return num if math.isfinite(num) else default
    except (TypeError, ValueError):
        return default


def _to_int(val: Any, default: int = 0) -> int:
    try:
        if val is None or str(val).strip().lower() in ("", "nan", "none"):
            return default
        return int(float(val))
    except (TypeError, ValueError):
        return default


def _load_integrated_data() -> list[dict[str, Any]]:
    """Memuat data bersih Role 1 (Listings_paris.csv) dan memperkaya field UI secara hemat RAM."""
    paris_csv = BASE_DIR / "Listings_paris.csv"
    raw_items = load_paris_csv(str(paris_csv))

    rng = Random(42)
    if len(raw_items) > SAMPLE_SIZE:
        sampled = rng.sample(raw_items, SAMPLE_SIZE)
    else:
        sampled = list(raw_items)
    del raw_items

    # Normalisasi amenities (Listings_paris.csv memakai JSON array string)
    sampled_id_strs: set[str] = set()
    for item in sampled:
        sampled_id_strs.add(str(item["id"]))
        item["name"] = _perbaiki_teks(str(item["name"]))
        raw_am = item.get("amenities", [])
        if len(raw_am) == 1 and isinstance(raw_am[0], str) and raw_am[0].startswith("["):
            try:
                parsed = json.loads(raw_am[0])
                item["amenities"] = [str(x) for x in parsed] if isinstance(parsed, list) else []
            except (TypeError, ValueError):
                item["amenities"] = []
        elif isinstance(raw_am, list) and len(raw_am) > 1 and raw_am[0].startswith("["):
            joined = "|".join(raw_am)
            try:
                parsed = json.loads(joined)
                item["amenities"] = [str(x) for x in parsed] if isinstance(parsed, list) else []
            except (TypeError, ValueError):
                pass

    # Perkaya field tambahan dari Listings_paris_extra.csv (cepat, ~120 KB) atau streaming Listings.csv
    extra_map: dict[int, dict[str, Any]] = {}
    extra_csv = BASE_DIR / "Listings_paris_extra.csv"
    full_csv = BASE_DIR / "Listings.csv"
    source_extra = extra_csv if extra_csv.exists() else (full_csv if full_csv.exists() else None)
    if source_extra is not None:
        with open(source_extra, "r", encoding="utf-8", errors="replace", newline="") as f_extra:
            reader = csv.DictReader(f_extra)
            for row in reader:
                lid_str = row.get("listing_id", "")
                if lid_str in sampled_id_strs:
                    try:
                        extra_map[int(lid_str)] = row
                    except ValueError:
                        continue

    for item in sampled:
        ex = extra_map.get(item["id"], {})
        item["property_type"] = _perbaiki_teks(str(ex.get("property_type") or item.get("room_type") or "Apartment"))
        item["bedrooms"] = _to_int(ex.get("bedrooms"), 1 if item["accommodates"] >= 2 else 0)
        item["minimum_nights"] = max(1, _to_int(ex.get("minimum_nights"), 1))
        item["host_is_superhost"] = str(ex.get("host_is_superhost", "f")).lower() == "t"
        item["instant_bookable"] = str(ex.get("instant_bookable", "f")).lower() == "t"
        item["review_scores_accuracy"] = _to_float(ex.get("review_scores_accuracy"), 0.0)
        item["review_scores_cleanliness"] = _to_float(ex.get("review_scores_cleanliness"), 0.0)
        item["review_scores_checkin"] = _to_float(ex.get("review_scores_checkin"), 0.0)
        item["review_scores_communication"] = _to_float(ex.get("review_scores_communication"), 0.0)
        item["review_scores_location"] = _to_float(ex.get("review_scores_location"), 0.0)
        item["review_scores_value"] = _to_float(ex.get("review_scores_value"), 0.0)

    return sampled


def _normalize_landmark(name: str) -> str:
    mapping = {
        "Menara Eiffel": "Eiffel Tower",
        "Museum Louvre": "Louvre Museum",
        "Eiffel Tower": "Eiffel Tower",
        "Louvre Museum": "Louvre Museum",
        "Notre-Dame": "Notre-Dame",
    }
    return mapping.get(name, "Eiffel Tower")


def _filter_cross_manual(
    data: list[dict[str, Any]],
    district: Optional[str] = None,
    price_bucket: Optional[int] = None,
    room_type: Optional[str] = None,
    superhost_only: bool = False,
    instant_only: bool = False,
    great_value_only: bool = False,
    max_distance_km: Optional[float] = None,
    landmark: str = "Eiffel Tower",
) -> list[dict[str, Any]]:
    """Menghitung jarak landmark + menerapkan filter silang & preferensi tambahan secara manual."""
    canonical_lm = _normalize_landmark(landmark)
    lm = LANDMARK.get(canonical_lm, LANDMARK["Eiffel Tower"])
    lat_l, lon_l = lm["lat"], lm["lon"]

    hasil: list[dict[str, Any]] = []
    for item in data:
        if district is not None and item["neighbourhood"] != district:
            continue
        if room_type is not None and item["room_type"] != room_type:
            continue
        if price_bucket is not None:
            bucket = min(int(item["price"] // 50) * 50, 500)
            if bucket != price_bucket:
                continue
        if superhost_only and not item.get("host_is_superhost", False):
            continue
        if instant_only and not item.get("instant_bookable", False):
            continue
        if great_value_only and item.get("valueTier") != "Great Value":
            continue

        jarak = hitung_jarak(item["latitude"], item["longitude"], lat_l, lon_l)
        if max_distance_km is not None and jarak > max_distance_km:
            continue

        salinan = dict(item)
        salinan["jarak"] = round(jarak, 4)
        hasil.append(salinan)
    return hasil


def _criterion_to_sort(criterion: str) -> tuple[str, bool]:
    mapping = {
        "price_asc": ("price", True),
        "price_desc": ("price", False),
        "distance_asc": ("jarak", True),
        "guests_desc": ("accommodates", False),
        "rating_desc": ("review_scores_rating", False),
    }
    return mapping.get(criterion, ("review_scores_rating", False))


def _trace_item(name: str, big_o: str, elapsed_ms: float, detail: str) -> dict[str, Any]:
    return {
        "name": name,
        "bigO": big_o,
        "elapsedMs": round(elapsed_ms, 3),
        "detail": detail,
    }


# ======================================================================
# INISIALISASI DATA, AUTH HASH TABLE, FAVORITES STACK & BOOKINGS
# ======================================================================

DATA_PARIS: list[dict[str, Any]] = _load_integrated_data()
DATA_SORTED_BY_ID: list[dict[str, Any]] = merge_sort(DATA_PARIS, key="id", ascending=True)
SEARCH_INDEX = build_search_index(DATA_PARIS)

_PARIS_AREA_RAW = rata_harga_per_area(DATA_PARIS)
ALL_DISTRICTS = [
    d["n"]
    for d in merge_sort([{"n": a} for a in _PARIS_AREA_RAW], key="n", ascending=True)
]
PARIS_AVG_PRICE = (
    sum(item["price"] for item in DATA_PARIS) / len(DATA_PARIS) if DATA_PARIS else 0.0
)
PARIS_DISTRICT_AVERAGES = {
    area: {"avg": round(info["avg"], 2), "count": info["count"]}
    for area, info in _PARIS_AREA_RAW.items()
}
PARIS_SUB_SCORES = rata_sub_skor(DATA_PARIS)

# CART Decision Tree (PSDA W14 Trees): train once & attach valueTier/reasons per stay
VALUE_TREE = train_value_decision_tree(DATA_PARIS, PARIS_DISTRICT_AVERAGES, max_depth=4)
for _item in DATA_PARIS:
    _val_eval = evaluate_listing(VALUE_TREE["root"], _item, PARIS_DISTRICT_AVERAGES)
    _item["valueTier"] = _val_eval["tier"]
    _item["valueConfidence"] = _val_eval["confidence"]
    _item["valueReasons"] = _val_eval["reasons"]

# Role 1 Hash Table Auth + pemisahan role (user / admin)
USERS = buat_users()  # akun default Raynald: raynald / nugas
USERS.put("admin", "admin123")
USERS.put("user", "user123")

USER_ROLES = HashTable()
USER_ROLES.put("raynald", "user")
USER_ROLES.put("user", "user")
USER_ROLES.put("admin", "admin")

# Role 1 Linked-List Stack Favorit per user
FAVORITES = buat_favorites()

app = FastAPI(title="ParisStay API", version="2.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AuthPayload(BaseModel):
    username: str
    password: str
    role: str = "user"


class FavoritePushPayload(BaseModel):
    username: str = "raynald"
    listingId: int


class FavoritePopPayload(BaseModel):
    username: str = "raynald"


class FiltersPayload(BaseModel):
    query: str = ""
    area: str = "All Districts"
    roomType: str = "All Types"
    minPrice: float = 0.0
    maxPrice: float = 1000.0
    minGuests: int = 1
    minRating: float = 0.0
    superhostOnly: bool = False
    instantOnly: bool = False
    greatValueOnly: bool = False
    requiredAmenities: list[str] = Field(default_factory=list)
    maxDistanceKm: Optional[float] = None
    landmark: str = "Eiffel Tower"


class QueryPayload(BaseModel):
    filters: FiltersPayload = Field(default_factory=FiltersPayload)
    sortCriterion: str = "rating_desc"
    sortAlgorithm: str = "merge"
    topN: int = 12
    page: int = 1
    pageSize: int = 12
    clickedDistrict: Optional[str] = None
    clickedPriceBucket: Optional[int] = None
    clickedRoomType: Optional[str] = None
    wishlistIds: list[int] = Field(default_factory=list)
    showWishlistOnly: bool = False


# ======================================================================
# ENDPOINT AUTH (HASH TABLE ROLE 1)
# ======================================================================

@app.post("/api/auth/login")
def api_login(payload: AuthPayload) -> dict[str, Any]:
    t0 = perf_counter_ns()
    ok, _ = auth_login(USERS, payload.username, payload.password)
    uname = payload.username.strip().lower()
    role = USER_ROLES.get(uname) or "user"
    elapsed_ms = (perf_counter_ns() - t0) / 1_000_000.0

    if not ok:
        raise HTTPException(status_code=401, detail="Invalid username or password.")

    return {
        "ok": True,
        "message": "Signed in successfully.",
        "user": {"username": uname, "role": role},
        "loadedMs": round(elapsed_ms, 3),
        "algorithmTrace": [
            _trace_item(
                "Sign In",
                "O(1)",
                elapsed_ms,
                f"Signed in as {uname}",
            )
        ],
    }


@app.post("/api/auth/register")
def api_register(payload: AuthPayload) -> dict[str, Any]:
    t0 = perf_counter_ns()
    ok, raw_message = auth_register(USERS, payload.username, payload.password)
    uname = payload.username.strip().lower()
    role = "user"
    if ok:
        USER_ROLES.put(uname, role)
    elapsed_ms = (perf_counter_ns() - t0) / 1_000_000.0

    if not ok:
        lower_msg = raw_message.lower()
        if "kosong" in lower_msg:
            err_msg = "Username and password are required."
        elif "terdaftar" in lower_msg or "sudah" in lower_msg:
            err_msg = "Username is already taken."
        else:
            err_msg = "Registration failed."
        raise HTTPException(status_code=400, detail=err_msg)

    return {
        "ok": True,
        "message": "Account created successfully.",
        "user": {"username": uname, "role": role},
        "loadedMs": round(elapsed_ms, 3),
        "algorithmTrace": [
            _trace_item(
                "Create Account",
                "O(1)",
                elapsed_ms,
                f"Registered {uname}",
            )
        ],
    }


# ======================================================================
# ENDPOINT FAVORIT STACK (LINKED LIST LIFO ROLE 1)
# ======================================================================

def _attach_distance(items: list[dict[str, Any]], landmark: str = "Eiffel Tower") -> list[dict[str, Any]]:
    canonical_lm = _normalize_landmark(landmark)
    lm = LANDMARK.get(canonical_lm, LANDMARK["Eiffel Tower"])
    enriched = []
    for item in items:
        copy_item = dict(item)
        copy_item["jarak"] = round(
            hitung_jarak(item["latitude"], item["longitude"], lm["lat"], lm["lon"]), 4
        )
        enriched.append(
            enrich_listing_metrics(
                copy_item,
                PARIS_AVG_PRICE,
                PARIS_DISTRICT_AVERAGES,
                canonical_lm,
            )
        )
    return enriched


@app.get("/api/favorites")
def api_get_favorites(
    username: str = Query("raynald"),
    landmark: str = Query("Eiffel Tower"),
) -> dict[str, Any]:
    t0 = perf_counter_ns()
    items = lihat_favorit(FAVORITES, username, DATA_PARIS)
    elapsed_ms = (perf_counter_ns() - t0) / 1_000_000.0
    enriched = _attach_distance(items, landmark)
    return {
        "items": enriched,
        "ids": [it["id"] for it in enriched],
        "count": len(enriched),
        "topId": enriched[0]["id"] if enriched else None,
        "loadedMs": round(elapsed_ms, 3),
        "algorithmTrace": [
            _trace_item(
                "Load Favorites",
                "O(k)",
                elapsed_ms,
                f"Loaded {len(enriched)} saved stays",
            )
        ],
    }


@app.post("/api/favorites/push")
def api_push_favorite(payload: FavoritePushPayload) -> dict[str, Any]:
    target = binary_search(DATA_SORTED_BY_ID, payload.listingId, key="id")
    if target is None:
        raise HTTPException(status_code=404, detail="Listing not found.")

    t0 = perf_counter_ns()
    ok, _ = tambah_favorit(FAVORITES, payload.username, payload.listingId)
    elapsed_ms = (perf_counter_ns() - t0) / 1_000_000.0
    items = _attach_distance(lihat_favorit(FAVORITES, payload.username, DATA_PARIS))

    return {
        "ok": ok,
        "message": "Added to favorites." if ok else "Already saved in favorites.",
        "items": items,
        "ids": [it["id"] for it in items],
        "count": len(items),
        "loadedMs": round(elapsed_ms, 3),
        "algorithmTrace": [
            _trace_item(
                "Added to Favorites",
                "O(1)",
                elapsed_ms,
                f"Saved #{payload.listingId}",
            )
        ],
    }


@app.post("/api/favorites/pop")
def api_pop_favorite(payload: FavoritePopPayload) -> dict[str, Any]:
    t0 = perf_counter_ns()
    popped_id = undo_favorit(FAVORITES, payload.username)
    elapsed_ms = (perf_counter_ns() - t0) / 1_000_000.0

    popped_listing = (
        binary_search(DATA_SORTED_BY_ID, popped_id, key="id")
        if popped_id is not None
        else None
    )
    items = _attach_distance(lihat_favorit(FAVORITES, payload.username, DATA_PARIS))

    return {
        "ok": popped_id is not None,
        "message": (
            f"Removed {popped_listing['name']} from favorites."
            if popped_listing
            else "Your favorites list is empty."
        ),
        "poppedId": popped_id,
        "poppedListing": popped_listing,
        "items": items,
        "ids": [it["id"] for it in items],
        "count": len(items),
        "loadedMs": round(elapsed_ms, 3),
        "algorithmTrace": [
            _trace_item(
                "Removed Last Favorite",
                "O(1)",
                elapsed_ms,
                f"Removed #{popped_id}" if popped_id is not None else "Empty list",
            )
        ],
    }


# ======================================================================
# ENDPOINT CORE EXPLORE, ANALYTICS & BENCHMARK (ROLE 2, 3, 4)
# ======================================================================

@app.get("/api/health")
def api_health() -> dict[str, Any]:
    return {"status": "ok", "listings": len(DATA_PARIS)}


@app.get("/api/meta")
def api_meta() -> dict[str, Any]:
    return {
        "totalListings": len(DATA_PARIS),
        "parisAvgPrice": round(PARIS_AVG_PRICE, 2),
        "allDistricts": ALL_DISTRICTS,
        "districtAverages": PARIS_DISTRICT_AVERAGES,
        "parisSubScores": PARIS_SUB_SCORES,
        "landmarks": LANDMARK,
    }


@app.post("/api/query")
def api_query(payload: QueryPayload) -> dict[str, Any]:
    f = payload.filters
    min_stars = round(f.minRating / 20.0, 2) if f.minRating > 0 else None
    search_area = "Semua Area" if f.area in ("All Districts", "Semua Area", "") else f.area
    search_room_type = "Semua Tipe" if f.roomType in ("All Types", "Semua Tipe", "") else f.roomType
    canonical_landmark = _normalize_landmark(f.landmark)

    # 1. Role 2: Linear Search Manual (multi-filter) + Accent-folded Fuzzy Search (fuzzy_search.py)
    has_query = bool(f.query.strip())
    t_search_start = perf_counter_ns()
    raw_matches = linear_search(
        DATA_PARIS,
        area=search_area,
        tipe_kamar=search_room_type,
        max_budget=f.maxPrice,
        jumlah_tamu=f.minGuests,
        fasilitas_wajib=f.requiredAmenities,
        query="",
        min_budget=f.minPrice,
        min_rating=min_stars,
        skala_rating=100,
    )
    if has_query:
        raw_matches = fuzzy_filter(raw_matches, f.query, index=SEARCH_INDEX)
    search_ms = (perf_counter_ns() - t_search_start) / 1_000_000.0

    # Hitung jarak landmark & terapkan preferensi tambahan (Superhost/Instant/MaxDistance)
    base_results = _filter_cross_manual(
        raw_matches,
        superhost_only=f.superhostOnly,
        instant_only=f.instantOnly,
        great_value_only=f.greatValueOnly,
        max_distance_km=f.maxDistanceKm,
        landmark=canonical_landmark,
    )

    # Sumber agar pill tipe kamar tetap tampil semua saat salah satu tipe dipilih
    if search_room_type != "Semua Tipe":
        raw_all_rt = linear_search(
            DATA_PARIS,
            area=search_area,
            tipe_kamar="Semua Tipe",
            max_budget=f.maxPrice,
            jumlah_tamu=f.minGuests,
            fasilitas_wajib=f.requiredAmenities,
            query="",
            min_budget=f.minPrice,
            min_rating=min_stars,
            skala_rating=100,
        )
        if has_query:
            raw_all_rt = fuzzy_filter(raw_all_rt, f.query, index=SEARCH_INDEX)
        room_type_source = _filter_cross_manual(
            raw_all_rt,
            superhost_only=f.superhostOnly,
            instant_only=f.instantOnly,
            great_value_only=f.greatValueOnly,
            max_distance_km=f.maxDistanceKm,
            landmark=canonical_landmark,
        )
    else:
        room_type_source = base_results

    # 2. Cross-filter klik grafik & favorit
    filtered_results = _filter_cross_manual(
        base_results,
        district=payload.clickedDistrict if search_area == "Semua Area" else None,
        price_bucket=payload.clickedPriceBucket,
        room_type=payload.clickedRoomType if search_room_type == "Semua Tipe" else None,
        landmark=canonical_landmark,
    )
    if payload.showWishlistOnly:
        wishlist_set = set(payload.wishlistIds)
        filtered_results = [it for it in filtered_results if it["id"] in wishlist_set]

    # 3. Role 3: Sorting Manual (quick / merge / insertion)
    sort_key, sort_asc = _criterion_to_sort(payload.sortCriterion)
    algo = payload.sortAlgorithm if payload.sortAlgorithm in ("quick", "merge", "insertion") else "merge"
    t_sort_start = perf_counter_ns()
    sorted_results = sort_listings(
        filtered_results,
        algorithm=algo,
        key=sort_key,
        ascending=sort_asc,
    )
    sort_ms = (perf_counter_ns() - t_sort_start) / 1_000_000.0

    # 4. Pagination halaman
    page_size = max(1, min(48, payload.pageSize or payload.topN))
    total_items = len(sorted_results)
    total_pages = max(1, math.ceil(total_items / page_size))
    current_page = max(1, min(payload.page, total_pages))
    start_idx = (current_page - 1) * page_size
    page_items = sorted_results[start_idx : start_idx + page_size]

    # 5. Role 4 & 5: Hash Table agregasi, ETA, & payload grafik
    t_agg_start = perf_counter_ns()
    charts_and_kpi = build_query_analytics(
        base_results=base_results,
        filtered_results=filtered_results,
        recommendations=page_items,
        total_listings=len(DATA_PARIS),
        paris_avg_price=PARIS_AVG_PRICE,
        room_type_source=room_type_source,
        landmark_name=canonical_landmark,
        district_averages=PARIS_DISTRICT_AVERAGES,
    )
    recommendations = [
        enrich_listing_metrics(
            item,
            PARIS_AVG_PRICE,
            PARIS_DISTRICT_AVERAGES,
            canonical_landmark,
        )
        for item in page_items
    ]
    agg_ms = (perf_counter_ns() - t_agg_start) / 1_000_000.0
    total_loaded_ms = round(search_ms + sort_ms + agg_ms, 3)

    sort_label = {"quick": "Quick Sort", "merge": "Merge Sort", "insertion": "Insertion Sort"}[algo]
    sort_big_o = "O(n²)" if algo == "insertion" else "O(n log n)"

    return {
        **charts_and_kpi,
        "pagination": {
            "page": current_page,
            "pageSize": page_size,
            "totalItems": total_items,
            "totalPages": total_pages,
        },
        "searchMetrics": {
            "inspectedCount": len(DATA_PARIS),
            "elapsedMs": round(search_ms, 3),
        },
        "sortMetrics": {
            "elapsedMs": round(sort_ms, 3),
        },
        "loadedMs": total_loaded_ms,
        "algorithmTrace": [
            _trace_item(
                "Search & Filter",
                "O(n)",
                search_ms,
                f"Checked {len(DATA_PARIS):,} stays, {len(filtered_results)} matched",
            ),
            _trace_item(
                sort_label,
                sort_big_o,
                sort_ms,
                f"Sorted {len(filtered_results)} stays ({sort_key})",
            ),
            _trace_item(
                "Analytics",
                "O(n)",
                agg_ms,
                "Computed district & price breakdown",
            ),
        ],
        "recommendations": recommendations,
    }


@app.get("/api/listing/{listing_id}")
def api_listing_detail(listing_id: int) -> dict[str, Any]:
    t0 = perf_counter_ns()
    item = binary_search(DATA_SORTED_BY_ID, listing_id, key="id")
    elapsed_ms = (perf_counter_ns() - t0) / 1_000_000.0

    if item is None:
        raise HTTPException(status_code=404, detail="Listing not found.")

    distances: dict[str, float] = {}
    landmark_etas: dict[str, dict[str, Any]] = {}
    for lm_name, lm in LANDMARK.items():
        km = round(hitung_jarak(item["latitude"], item["longitude"], lm["lat"], lm["lon"]), 2)
        mins, mode = estimate_travel_eta(km)
        distances[lm_name] = km
        landmark_etas[lm_name] = {
            "km": km,
            "etaMinutes": mins,
            "etaMode": mode,
            "etaShort": format_short_eta(km),
        }

    area_info = PARIS_DISTRICT_AVERAGES.get(item["neighbourhood"], {"avg": PARIS_AVG_PRICE})
    enriched_listing = enrich_listing_metrics(
        item,
        PARIS_AVG_PRICE,
        PARIS_DISTRICT_AVERAGES,
    )
    val_eval = evaluate_listing(VALUE_TREE["root"], item, PARIS_DISTRICT_AVERAGES)
    enriched_listing["valueTier"] = val_eval["tier"]
    enriched_listing["valueConfidence"] = val_eval["confidence"]
    enriched_listing["valueReasons"] = val_eval["reasons"]

    return {
        "listing": enriched_listing,
        "distances": distances,
        "landmarkEtas": landmark_etas,
        "areaAvgPrice": round(area_info["avg"], 2),
        "diffVsAreaPct": enriched_listing["diffVsAreaPct"],
        "parisAvgPrice": round(PARIS_AVG_PRICE, 2),
        "loadedMs": round(elapsed_ms, 3),
        "algorithmTrace": [
            _trace_item(
                "Listing Details",
                "O(log n)",
                elapsed_ms,
                f"Loaded listing #{listing_id}",
            )
        ],
    }


@app.get("/api/benchmark")
def api_benchmark(
    sortKey: str = Query("price"),
    maxN: int = Query(2000),
) -> dict[str, Any]:
    t0 = perf_counter_ns()
    valid_key = sortKey if sortKey in ("price", "review_scores_rating", "accommodates") else "price"
    ascending = valid_key == "price"

    sizes = tuple(n for n in (100, 500, 1000, 2000) if n <= min(maxN, len(DATA_PARIS)))
    if not sizes:
        sizes = (min(500, len(DATA_PARIS)),)

    raw_rows = benchmark_engine(
        DATA_PARIS,
        ukuran_data=sizes,
        key=valid_key,
        ascending=ascending,
        filter_kwargs={"max_budget": 200},
        repeats=3,
        seed=42,
    )

    # Susun per N agar mudah diplot ke ECharts & tabel
    grouped: dict[int, dict[str, Any]] = {}
    for row in raw_rows:
        n_val = row["N"]
        if n_val not in grouped:
            grouped[n_val] = {
                "size": n_val,
                "filteredCount": row["Data Setelah Filter"],
            }
        algo = row["Algoritma"]
        grouped[n_val][f"{algo}SortMs"] = round(row["Sorting (ms)"], 3)
        grouped[n_val][f"{algo}FilterSortMs"] = round(row["Filter + Sort (ms)"], 3)

    sorting_rows = [grouped[k] for k in sorted(grouped.keys())]

    # Benchmark Search: Linear Search vs Binary Search (Role 2)
    sample_target_id = DATA_SORTED_BY_ID[len(DATA_SORTED_BY_ID) * 3 // 4]["id"]
    search_stats = benchmark_search(DATA_SORTED_BY_ID, sample_target_id, key="id")
    search_comparison = {
        "targetId": sample_target_id,
        "datasetSize": len(DATA_SORTED_BY_ID),
        "linearMs": round(search_stats["linear_search"]["waktu_ns"] / 1_000_000.0, 4),
        "linearSteps": search_stats["linear_search"]["langkah"],
        "binaryMs": round(search_stats["binary_search"]["waktu_ns"] / 1_000_000.0, 4),
        "binarySteps": search_stats["binary_search"]["langkah"],
    }

    total_ms = (perf_counter_ns() - t0) / 1_000_000.0
    return {
        "rows": sorting_rows,
        "searchComparison": search_comparison,
        "bigO": BIG_O,
        "sortKey": valid_key,
        "loadedMs": round(total_ms, 3),
        "algorithmTrace": [
            _trace_item(
                "Benchmark",
                "Quick / Merge / Insertion",
                total_ms,
                f"Tested {len(sorting_rows)} dataset sizes",
            )
        ],
    }


@app.get("/api/tree")
def api_tree() -> dict[str, Any]:
    t0 = perf_counter_ns()
    payload = {
        "summary": VALUE_TREE["summary"],
        "featureImportance": VALUE_TREE["featureImportance"],
        "tree": VALUE_TREE["serializedTree"],
    }
    elapsed_ms = (perf_counter_ns() - t0) / 1_000_000.0
    return {
        **payload,
        "loadedMs": round(elapsed_ms, 3),
        "algorithmTrace": [
            _trace_item(
                "Decision Tree",
                f"Depth {VALUE_TREE['summary']['height']}",
                elapsed_ms,
                f"{VALUE_TREE['summary']['totalNodes']} nodes across {VALUE_TREE['summary']['trainingSamples']} stays",
            )
        ],
    }


if __name__ == "__main__":
    uvicorn.run("app:app", host="127.0.0.1", port=8000, reload=True)
