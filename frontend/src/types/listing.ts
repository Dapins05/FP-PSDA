export type LandmarkName = string;

export type RoomTypeOption = string;

export type SortCriterion =
  | "rating_desc"
  | "price_asc"
  | "price_desc"
  | "distance_asc"
  | "guests_desc";

export type SortAlgorithm = "merge" | "quick" | "insertion";

export type ValueTier = "Great Value" | "Fair Price" | "Premium";

export type UserRole = "user" | "admin";

export interface AuthUser {
  username: string;
  role: UserRole;
}

export interface AlgorithmTraceItem {
  name: string;
  bigO: string;
  elapsedMs: number;
  detail: string;
}

export interface LandmarkInfo {
  lat: number;
  lon: number;
  subtitle: string;
}

export interface Listing {
  id: number;
  name: string;
  neighbourhood: string;
  property_type: string;
  room_type: string;
  price: number;
  accommodates: number;
  bedrooms: number;
  minimum_nights: number;
  host_is_superhost: boolean;
  instant_bookable: boolean;
  amenities: string[];
  review_scores_rating: number;
  review_scores_accuracy: number;
  review_scores_cleanliness: number;
  review_scores_checkin: number;
  review_scores_communication: number;
  review_scores_location: number;
  review_scores_value: number;
  latitude: number;
  longitude: number;
  ratingStars?: number | null;
  savePct?: number;
  diffVsAreaPct?: number;
  valueTier?: ValueTier;
  valueConfidence?: number;
  valueReasons?: string[];
}

export interface ListingWithDistance extends Listing {
  jarak: number;
  etaMinutes?: number;
  etaMode?: string;
  etaShort?: string;
  etaLabel?: string;
}

export interface LandmarkEta {
  km: number;
  etaMinutes: number;
  etaMode: string;
  etaShort: string;
}

export interface SearchFilters {
  query: string;
  area: string;
  roomType: RoomTypeOption;
  minPrice: number;
  maxPrice: number;
  minGuests: number;
  minRating: number;
  superhostOnly: boolean;
  instantOnly: boolean;
  greatValueOnly: boolean;
  requiredAmenities: string[];
  maxDistanceKm: number | null;
  landmark: LandmarkName;
}

export interface KpiData {
  totalMatches: number;
  pctTotal: number;
  avgPrice: number;
  diffPctVsParis: number;
  avgRating: number;
  avgRatingStars?: number | null;
  ratedCount: number;
  greatValueCount?: number;
  nearestKm: number | null;
  nearestEtaShort?: string | null;
}

export interface MapPoint {
  id: number;
  name: string;
  neighbourhood: string;
  room_type: string;
  price: number;
  review_scores_rating: number;
  latitude: number;
  longitude: number;
  jarak: number;
  etaLabel?: string;
}

export interface ScatterPoint {
  id: number;
  name: string;
  neighbourhood: string;
  room_type: string;
  price: number;
  review_scores_rating: number;
  accommodates: number;
  host_is_superhost: boolean;
}

export interface DistrictChartItem {
  area: string;
  avg: number;
  diffVsParisPct?: number;
  count: number;
  boxplot: [number, number, number, number, number];
}

export interface PriceBucketItem {
  batas: number;
  label: string;
  jumlah: number;
}

export interface RoomTypeItem {
  roomType: string;
  count: number;
}

export interface MetaResponse {
  totalListings: number;
  parisAvgPrice: number;
  allDistricts: string[];
  districtAverages: Record<string, { avg: number; count: number }>;
  parisSubScores: number[];
  landmarks?: Record<string, LandmarkInfo>;
}

export interface PaginationInfo {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface QueryResponse {
  kpi: KpiData;
  pagination: PaginationInfo;
  searchMetrics: { inspectedCount: number; elapsedMs: number };
  sortMetrics: { elapsedMs: number };
  loadedMs?: number;
  algorithmTrace?: AlgorithmTraceItem[];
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
}

export interface ListingDetailResponse {
  listing: Listing;
  distances: Record<string, number>;
  landmarkEtas?: Record<string, LandmarkEta>;
  areaAvgPrice: number;
  diffVsAreaPct?: number;
  parisAvgPrice: number;
  loadedMs?: number;
  algorithmTrace?: AlgorithmTraceItem[];
}

export interface BenchmarkSortRow {
  size: number;
  filteredCount: number;
  quickSortMs: number;
  mergeSortMs: number;
  insertionSortMs: number;
  quickFilterSortMs: number;
  mergeFilterSortMs: number;
  insertionFilterSortMs: number;
}

export interface BenchmarkResponse {
  rows: BenchmarkSortRow[];
  searchComparison: {
    targetId: number;
    datasetSize: number;
    linearMs: number;
    linearSteps: number;
    binaryMs: number;
    binarySteps: number;
  };
  bigO: Record<string, { average: string; worst: string }>;
  sortKey: string;
  loadedMs?: number;
  algorithmTrace?: AlgorithmTraceItem[];
}

export interface DecisionTreeNode {
  nodeId: number;
  depth: number;
  isLeaf: boolean;
  samples: number;
  gini: number;
  prediction: ValueTier;
  confidence: number;
  classCounts: Record<string, number>;
  feature: string | null;
  featureLabel: string | null;
  threshold: number | null;
  giniGain: number;
  left: DecisionTreeNode | null;
  right: DecisionTreeNode | null;
}

export interface TreeFeatureImportance {
  feature: string;
  label: string;
  importancePct: number;
}

export interface TreeResponse {
  summary: {
    algorithm: string;
    height: number;
    totalNodes: number;
    leafCount: number;
    trainingSamples: number;
    accuracyPct: number;
    buildTimeMs: number;
    avgEvalUs: number;
    classDistribution: Record<string, number>;
  };
  featureImportance: TreeFeatureImportance[];
  tree: DecisionTreeNode | null;
  loadedMs?: number;
  algorithmTrace?: AlgorithmTraceItem[];
}
