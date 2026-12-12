"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { useAlgorithmToast } from "@/context/AlgorithmToastContext";
import { useAuth } from "@/context/AuthContext";
import { LANDMARKS } from "@/lib/constants";
import type {
  DistrictChartItem,
  KpiData,
  LandmarkInfo,
  ListingDetailResponse,
  ListingWithDistance,
  MapPoint,
  MetaResponse,
  PaginationInfo,
  PriceBucketItem,
  QueryResponse,
  RoomTypeItem,
  ScatterPoint,
  SearchFilters,
  SortAlgorithm,
  SortCriterion,
} from "@/types/listing";

const DEFAULT_FILTERS: SearchFilters = {
  query: "",
  area: "All Districts",
  roomType: "All Types",
  minPrice: 0,
  maxPrice: 1000,
  minGuests: 1,
  minRating: 0,
  superhostOnly: false,
  instantOnly: false,
  greatValueOnly: false,
  requiredAmenities: [],
  maxDistanceKm: null,
  landmark: "Eiffel Tower",
};

const EMPTY_KPI: KpiData = {
  totalMatches: 0,
  pctTotal: 0,
  avgPrice: 0,
  diffPctVsParis: 0,
  avgRating: 0,
  ratedCount: 0,
  nearestKm: null,
};

const EMPTY_PAGINATION: PaginationInfo = {
  page: 1,
  pageSize: 12,
  totalItems: 0,
  totalPages: 1,
};

interface ListingsContextValue {
  totalListings: number;
  parisAvgPrice: number;
  allDistricts: string[];
  parisSubScores: number[];
  landmarks: Record<string, LandmarkInfo>;
  isLoading: boolean;
  isFetchingQuery: boolean;
  loadError: string | null;
  filters: SearchFilters;
  updateFilter: <K extends keyof SearchFilters>(
    key: K,
    value: SearchFilters[K]
  ) => void;
  sortCriterion: SortCriterion;
  setSortCriterion: (c: SortCriterion) => void;
  sortAlgorithm: SortAlgorithm;
  setSortAlgorithm: (a: SortAlgorithm) => void;
  page: number;
  setPage: (p: number) => void;
  pageSize: number;
  pagination: PaginationInfo;
  topN: number;
  setTopN: (n: number) => void;
  clickedDistrict: string | null;
  toggleClickedDistrict: (district: string) => void;
  clickedPriceBucket: number | null;
  toggleClickedPriceBucket: (bucket: number) => void;
  clickedRoomType: string | null;
  toggleClickedRoomType: (roomType: string) => void;
  selectedListingId: number | null;
  setSelectedListingId: (id: number | null) => void;
  selectedListingDetail: ListingDetailResponse | null;
  isLoadingDetail: boolean;
  hoveredListingId: number | null;
  setHoveredListingId: (id: number | null) => void;
  favoriteItems: ListingWithDistance[];
  wishlistIds: number[];
  toggleWishlist: (id: number) => Promise<void>;
  undoLastFavorite: () => Promise<{ ok: boolean; message: string }>;
  showWishlistOnly: boolean;
  setShowWishlistOnly: (v: boolean) => void;
  kpi: KpiData;
  recommendations: ListingWithDistance[];
  mapPoints: MapPoint[];
  scatterData: {
    points: ScatterPoint[];
    unratedCount: number;
    medianPriceAll: number;
    medianPriceCapped: number;
  };
  districtChart: {
    filteredAvg: number;
    items: DistrictChartItem[];
  };
  priceDistribution: PriceBucketItem[];
  roomTypeDistribution: RoomTypeItem[];
  activeSubScores: number[];
  searchMetrics: { inspectedCount: number; elapsedMs: number };
  sortMetrics: { elapsedMs: number };
  resetChartFilters: () => void;
  resetAllFilters: () => void;
}

const ListingsContext = createContext<ListingsContextValue | null>(null);

export function ListingsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const { pushLoaded, pushNotice } = useAlgorithmToast();

  const [meta, setMeta] = useState<MetaResponse>({
    totalListings: 0,
    parisAvgPrice: 0,
    allDistricts: [],
    districtAverages: {},
    parisSubScores: [0, 0, 0, 0, 0, 0],
    landmarks: LANDMARKS,
  });
  const [queryData, setQueryData] = useState<QueryResponse>({
    kpi: EMPTY_KPI,
    pagination: EMPTY_PAGINATION,
    searchMetrics: { inspectedCount: 0, elapsedMs: 0 },
    sortMetrics: { elapsedMs: 0 },
    recommendations: [],
    mapPoints: [],
    scatterData: {
      points: [],
      unratedCount: 0,
      medianPriceAll: 0,
      medianPriceCapped: 0,
    },
    districtChart: { filteredAvg: 0, items: [] },
    priceDistribution: [],
    roomTypeDistribution: [],
    activeSubScores: [0, 0, 0, 0, 0, 0],
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isFetchingQuery, setIsFetchingQuery] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS);
  const [sortCriterion, setSortCriterionState] =
    useState<SortCriterion>("rating_desc");
  const [sortAlgorithm, setSortAlgorithmState] =
    useState<SortAlgorithm>("merge");
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(12);

  const [clickedDistrict, setClickedDistrict] = useState<string | null>(null);
  const [clickedPriceBucket, setClickedPriceBucket] = useState<number | null>(
    null
  );
  const [clickedRoomType, setClickedRoomType] = useState<string | null>(null);

  const [selectedListingId, setSelectedListingId] = useState<number | null>(
    null
  );
  const [selectedListingDetail, setSelectedListingDetail] =
    useState<ListingDetailResponse | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  const [hoveredListingId, setHoveredListingId] = useState<number | null>(null);
  const [favoriteItems, setFavoriteItems] = useState<ListingWithDistance[]>([]);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [showWishlistOnly, setShowWishlistOnlyState] = useState(false);

  const prevQueryRef = useRef(filters.query);
  const isFirstQueryRef = useRef(true);

  useEffect(() => {
    let active = true;
    fetch("/api/meta")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<MetaResponse>;
      })
      .then((data) => {
        if (active) {
          setMeta({
            ...data,
            landmarks: data.landmarks ?? LANDMARKS,
          });
          setLoadError(null);
        }
      })
      .catch(() => {
        if (active) {
          setLoadError(
            "Backend server is not running. Start `python app.py` and reload the page."
          );
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setFavoriteItems([]);
      setWishlistIds([]);
      return;
    }

    let active = true;
    fetch(
      `/api/favorites?username=${encodeURIComponent(user.username)}&landmark=${encodeURIComponent(filters.landmark)}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { items?: ListingWithDistance[]; ids?: number[] } | null) => {
        if (active && data) {
          setFavoriteItems(data.items ?? []);
          setWishlistIds(data.ids ?? []);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [user, filters.landmark]);

  useEffect(() => {
    const controller = new AbortController();
    const isTypingQuery = prevQueryRef.current !== filters.query;
    prevQueryRef.current = filters.query;
    const delayMs = isTypingQuery ? 140 : 0;

    const timer = setTimeout(() => {
      setIsFetchingQuery(true);
      fetch("/api/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          filters,
          sortCriterion,
          sortAlgorithm,
          topN: pageSize,
          page,
          pageSize,
          clickedDistrict,
          clickedPriceBucket,
          clickedRoomType,
          wishlistIds: showWishlistOnly ? wishlistIds : [],
          showWishlistOnly,
        }),
      })
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json() as Promise<QueryResponse>;
        })
        .then((data) => {
          setQueryData(data);
          if (!data.pagination) {
            setLoadError(
              "Backend server needs a restart. Restart `python app.py` and reload."
            );
          } else {
            setLoadError(null);
          }
          if (!isFirstQueryRef.current && typeof data.loadedMs === "number") {
            pushLoaded(data.loadedMs, "Search & Filter");
          }
          isFirstQueryRef.current = false;
          setIsLoading(false);
          setIsFetchingQuery(false);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === "AbortError") {
            return;
          }
          setLoadError(
            "Backend server is not running. Start `python app.py` and reload the page."
          );
          setIsLoading(false);
          setIsFetchingQuery(false);
        });
    }, delayMs);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    filters,
    sortCriterion,
    sortAlgorithm,
    page,
    pageSize,
    clickedDistrict,
    clickedPriceBucket,
    clickedRoomType,
    showWishlistOnly,
    wishlistIds,
    pushLoaded,
  ]);

  useEffect(() => {
    if (selectedListingId === null) {
      setSelectedListingDetail(null);
      return;
    }

    const controller = new AbortController();
    setIsLoadingDetail(true);

    fetch(`/api/listing/${selectedListingId}`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<ListingDetailResponse>;
      })
      .then((detail) => {
        setSelectedListingDetail(detail);
        setIsLoadingDetail(false);
        if (typeof detail.loadedMs === "number") {
          pushLoaded(detail.loadedMs, "Listing Details");
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setIsLoadingDetail(false);
      });

    return () => controller.abort();
  }, [selectedListingId, pushLoaded]);

  const toggleWishlist = useCallback(
    async (id: number) => {
      if (!user) {
        pushNotice(
          "Sign in required",
          "Please sign in to save stays to your favorites.",
          "error"
        );
        setSelectedListingId(null);
        router.push("/login?reason=favorites");
        return;
      }

      const uname = user.username;
      if (wishlistIds.includes(id)) {
        if (favoriteItems[0]?.id === id) {
          const res = await fetch("/api/favorites/pop", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username: uname }),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              items: ListingWithDistance[];
              ids: number[];
              loadedMs?: number;
            };
            setFavoriteItems(data.items ?? []);
            setWishlistIds(data.ids ?? []);
            pushLoaded(data.loadedMs, "Removed from Favorites", "success");
          }
        } else {
          pushNotice(
            "Saved in Favorites",
            "This stay is already in your Favorites list.",
            "info"
          );
        }
        return;
      }

      const res = await fetch("/api/favorites/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: uname, listingId: id }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          items: ListingWithDistance[];
          ids: number[];
          loadedMs?: number;
        };
        setFavoriteItems(data.items ?? []);
        setWishlistIds(data.ids ?? []);
        pushLoaded(data.loadedMs, "Added to Favorites", "success");
      } else {
        pushNotice(
          "Could not save favorite",
          "Failed to update your favorites list.",
          "error"
        );
      }
    },
    [user, wishlistIds, favoriteItems, pushLoaded, pushNotice, router]
  );

  const undoLastFavorite = useCallback(async () => {
    if (!user) {
      pushNotice(
        "Sign in required",
        "Please sign in to manage your favorites.",
        "error"
      );
      router.push("/login?reason=favorites");
      return { ok: false, message: "Please sign in first." };
    }

    const res = await fetch("/api/favorites/pop", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: user.username }),
    });
    const data = (await res.json()) as {
      ok: boolean;
      message: string;
      items: ListingWithDistance[];
      ids: number[];
      loadedMs?: number;
    };
    setFavoriteItems(data.items ?? []);
    setWishlistIds(data.ids ?? []);
    if (data.ok) {
      pushLoaded(data.loadedMs, "Undo Last Favorite", "success");
    } else {
      pushNotice("Favorites", data.message, "error");
    }
    return { ok: data.ok, message: data.message };
  }, [user, pushLoaded, pushNotice, router]);

  const updateFilter = useCallback(
    <K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
      setPage(1);
      if (key === "area" && value !== "All Districts") {
        setClickedDistrict(null);
      }
      if (key === "roomType" && value !== "All Types") {
        setClickedRoomType(null);
      }
    },
    []
  );

  const setSortCriterion = useCallback((c: SortCriterion) => {
    setSortCriterionState(c);
    setPage(1);
  }, []);

  const setSortAlgorithm = useCallback((a: SortAlgorithm) => {
    setSortAlgorithmState(a);
    setPage(1);
  }, []);

  const setTopN = useCallback((n: number) => {
    setPageSize(n);
    setPage(1);
  }, []);

  const toggleClickedDistrict = useCallback((district: string) => {
    setClickedDistrict((prev) => (prev === district ? null : district));
    setPage(1);
  }, []);

  const toggleClickedPriceBucket = useCallback((bucket: number) => {
    setClickedPriceBucket((prev) => (prev === bucket ? null : bucket));
    setPage(1);
  }, []);

  const toggleClickedRoomType = useCallback((rt: string) => {
    setClickedRoomType((prev) => (prev === rt ? null : rt));
    setPage(1);
  }, []);

  const setShowWishlistOnly = useCallback((v: boolean) => {
    setShowWishlistOnlyState(v);
    setPage(1);
  }, []);

  const resetChartFilters = useCallback(() => {
    setClickedDistrict(null);
    setClickedPriceBucket(null);
    setClickedRoomType(null);
    setPage(1);
  }, []);

  const resetAllFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setPageSize(12);
    setPage(1);
    setClickedDistrict(null);
    setClickedPriceBucket(null);
    setClickedRoomType(null);
    setShowWishlistOnlyState(false);
  }, []);

  const computedPagination: PaginationInfo = queryData.pagination ?? {
    page,
    pageSize,
    totalItems: queryData.kpi.totalMatches,
    totalPages: Math.max(1, Math.ceil(queryData.kpi.totalMatches / pageSize)),
  };

  const value: ListingsContextValue = {
    totalListings: meta.totalListings,
    parisAvgPrice: meta.parisAvgPrice,
    allDistricts: meta.allDistricts,
    parisSubScores: meta.parisSubScores,
    landmarks: meta.landmarks ?? LANDMARKS,
    isLoading,
    isFetchingQuery,
    loadError,
    filters,
    updateFilter,
    sortCriterion,
    setSortCriterion,
    sortAlgorithm,
    setSortAlgorithm,
    page,
    setPage,
    pageSize,
    pagination: computedPagination,
    topN: pageSize,
    setTopN,
    clickedDistrict,
    toggleClickedDistrict,
    clickedPriceBucket,
    toggleClickedPriceBucket,
    clickedRoomType,
    toggleClickedRoomType,
    selectedListingId,
    setSelectedListingId,
    selectedListingDetail,
    isLoadingDetail,
    hoveredListingId,
    setHoveredListingId,
    favoriteItems,
    wishlistIds,
    toggleWishlist,
    undoLastFavorite,
    showWishlistOnly,
    setShowWishlistOnly,
    kpi: queryData.kpi,
    recommendations: queryData.recommendations,
    mapPoints: queryData.mapPoints,
    scatterData: queryData.scatterData,
    districtChart: queryData.districtChart,
    priceDistribution: queryData.priceDistribution,
    roomTypeDistribution: queryData.roomTypeDistribution,
    activeSubScores: queryData.activeSubScores,
    searchMetrics: queryData.searchMetrics,
    sortMetrics: queryData.sortMetrics,
    resetChartFilters,
    resetAllFilters,
  };

  return (
    <ListingsContext.Provider value={value}>
      {children}
    </ListingsContext.Provider>
  );
}

export function useListings(): ListingsContextValue {
  const ctx = useContext(ListingsContext);
  if (!ctx) {
    throw new Error("useListings must be used inside ListingsProvider");
  }
  return ctx;
}
