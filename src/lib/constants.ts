import type { LandmarkInfo, Listing } from "@/types/listing";

export const AMENITY_OPTIONS = [
  "Wifi",
  "Kitchen",
  "Washer",
  "TV",
  "Elevator",
  "Dedicated workspace",
  "Heating",
];

export const AMENITY_LABELS: Record<string, string> = {
  Wifi: "Wifi",
  Kitchen: "Kitchen",
  Washer: "Washer",
  TV: "TV",
  Elevator: "Elevator",
  "Dedicated workspace": "Workspace",
  Heating: "Heating",
};

export function formatAmenity(amenity: string): string {
  return AMENITY_LABELS[amenity] ?? amenity;
}

export const ROOM_TYPE_LABELS: Record<string, string> = {
  "Entire place": "Entire place",
  "Private room": "Private room",
  "Hotel room": "Hotel room",
  "Shared room": "Shared room",
};

export function formatRoomType(roomType: string): string {
  return ROOM_TYPE_LABELS[roomType] ?? roomType;
}

export const LANDMARKS: Record<string, LandmarkInfo> = {
  "Eiffel Tower": {
    lat: 48.8584,
    lon: 2.2945,
    subtitle: "Champ de Mars, 7th Arrondissement",
  },
  "Louvre Museum": {
    lat: 48.8606,
    lon: 2.3376,
    subtitle: "Rue de Rivoli, 1st Arrondissement",
  },
  "Notre-Dame": {
    lat: 48.853,
    lon: 2.3499,
    subtitle: "Île de la Cité, 4th Arrondissement",
  },
};

export const ROOM_TYPE_COLORS: Record<string, string> = {
  "Entire place": "#FF385C",
  "Private room": "#18181B",
  "Hotel room": "#FB7185",
  "Shared room": "#A1A1AA",
};

export const SUBSCORE_FIELDS: Array<{
  key: keyof Pick<
    Listing,
    | "review_scores_cleanliness"
    | "review_scores_location"
    | "review_scores_value"
    | "review_scores_accuracy"
    | "review_scores_communication"
    | "review_scores_checkin"
  >;
  label: string;
}> = [
  { key: "review_scores_cleanliness", label: "Cleanliness" },
  { key: "review_scores_location", label: "Location" },
  { key: "review_scores_value", label: "Value" },
  { key: "review_scores_accuracy", label: "Accuracy" },
  { key: "review_scores_communication", label: "Communication" },
  { key: "review_scores_checkin", label: "Check-in" },
];

const ENTIRE_PHOTOS = [
  "/images/stays/entire-1.jpg",
  "/images/stays/entire-2.jpg",
  "/images/stays/entire-3.jpg",
];

export function getListingPhoto(roomType: string, id: number): string {
  if (roomType === "Private room") return "/images/stays/private-1.jpg";
  if (roomType === "Hotel room") return "/images/stays/hotel-1.jpg";
  if (roomType === "Shared room") return "/images/stays/shared-1.jpg";
  return ENTIRE_PHOTOS[Math.abs(id) % ENTIRE_PHOTOS.length];
}
