"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { CustomDropdown, SurfaceCard } from "@/components/ui";
import { useListings } from "@/context/ListingsContext";
import type { LandmarkName, MapPoint } from "@/types/listing";

function getPriceColor(price: number): string {
  if (price <= 90) return "#18181B";
  if (price <= 160) return "#71717A";
  return "#FF385C";
}

export function ParisMapClient({
  heightClass = "h-[480px]",
}: {
  heightClass?: string;
}) {
  const {
    kpi,
    mapPoints,
    recommendations,
    landmarks,
    filters,
    updateFilter,
    hoveredListingId,
    setSelectedListingId,
  } = useListings();

  const [showRadius, setShowRadius] = useState(true);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const clusterLayerRef = useRef<L.LayerGroup | null>(null);
  const overlayLayerRef = useRef<L.LayerGroup | null>(null);
  const pillRefs = useRef<Map<number, L.Marker>>(new Map());
  const mapPointsRef = useRef<MapPoint[]>(mapPoints);
  mapPointsRef.current = mapPoints;

  const landmarkOptions = useMemo(
    () =>
      Object.keys(landmarks).map((lm) => ({
        value: lm as LandmarkName,
        label: lm,
      })),
    [landmarks]
  );

  // Render marker clustering berdasarkan grid piksel zoom saat ini
  const renderClusters = useCallback(() => {
    const map = mapRef.current;
    const clusterGroup = clusterLayerRef.current;
    if (!map || !clusterGroup) return;

    clusterGroup.clearLayers();
    const points = mapPointsRef.current;
    if (points.length === 0) return;

    const zoom = map.getZoom();
    const cellSize = zoom >= 14 ? 34 : 52;
    const cells = new Map<
      string,
      { sumLat: number; sumLon: number; items: MapPoint[] }
    >();

    for (let i = 0; i < points.length; i++) {
      const pt = points[i];
      const projected = map.project([pt.latitude, pt.longitude], zoom);
      const cellKey = `${Math.floor(projected.x / cellSize)}_${Math.floor(
        projected.y / cellSize
      )}`;
      let bucket = cells.get(cellKey);
      if (!bucket) {
        bucket = { sumLat: 0, sumLon: 0, items: [] };
        cells.set(cellKey, bucket);
      }
      bucket.sumLat += pt.latitude;
      bucket.sumLon += pt.longitude;
      bucket.items.push(pt);
    }

    cells.forEach((cell) => {
      const count = cell.items.length;
      if (count === 1) {
        const item = cell.items[0];
        const dot = L.circleMarker([item.latitude, item.longitude], {
          radius: 4.5,
          color: "#FFFFFF",
          weight: 1.2,
          fillColor: getPriceColor(item.price),
          fillOpacity: 0.78,
        });
        dot.bindTooltip(
          `<div style="font-weight:700;">${item.name}</div><div>€${item.price.toFixed(0)} / night · ${item.neighbourhood}</div>`,
          { direction: "top" }
        );
        dot.on("click", () => setSelectedListingId(item.id));
        dot.addTo(clusterGroup);
        return;
      }

      const avgLat = cell.sumLat / count;
      const avgLon = cell.sumLon / count;
      const size = count >= 40 ? 40 : count >= 12 ? 34 : 28;

      const clusterIcon = L.divIcon({
        className: "map-cluster-icon",
        html: `<div class="map-cluster-badge" style="width:${size}px;height:${size}px;">${count}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      const marker = L.marker([avgLat, avgLon], {
        icon: clusterIcon,
        zIndexOffset: 300,
      });
      marker.bindTooltip(
        `<b>${count} stays</b> in this area<br/><span style="font-size:11px;color:#FF385C;">Click to zoom in</span>`,
        { direction: "top" }
      );
      marker.on("click", () => {
        map.setView([avgLat, avgLon], Math.min(zoom + 2, 15), {
          animate: true,
        });
      });
      marker.addTo(clusterGroup);
    });
  }, [setSelectedListingId]);

  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el) return;

    const map = L.map(el, {
      center: [48.8566, 2.3522],
      zoom: 12,
      zoomControl: true,
      attributionControl: false,
    });

    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
      { maxZoom: 16 }
    ).addTo(map);
    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
      { maxZoom: 16 }
    ).addTo(map);

    const clusterGroup = L.layerGroup().addTo(map);
    const overlayGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    clusterLayerRef.current = clusterGroup;
    overlayLayerRef.current = overlayGroup;

    map.on("zoomend moveend", renderClusters);

    return () => {
      map.off("zoomend moveend", renderClusters);
      map.remove();
      mapRef.current = null;
      clusterLayerRef.current = null;
      overlayLayerRef.current = null;
    };
  }, [renderClusters]);

  useEffect(() => {
    const map = mapRef.current;
    const overlayGroup = overlayLayerRef.current;
    if (!map || !overlayGroup) return;

    overlayGroup.clearLayers();
    pillRefs.current.clear();

    const landmarkCoords =
      landmarks[filters.landmark] ?? Object.values(landmarks)[0];

    if (showRadius && landmarkCoords) {
      L.circle([landmarkCoords.lat, landmarkCoords.lon], {
        radius: 2000,
        color: "#FF385C",
        weight: 1.5,
        dashArray: "6 6",
        fillColor: "#FF385C",
        fillOpacity: 0.05,
        interactive: false,
      }).addTo(overlayGroup);
    }

    // Pin landmark kecil yang menyatu dengan peta (zIndex di bawah pill harga)
    Object.keys(landmarks).forEach((name) => {
      const lm = landmarks[name];
      const isActive = name === filters.landmark;
      const lmIcon = L.divIcon({
        className: "landmark-subtle-icon",
        html:
          `<div class="landmark-subtle-pin" style="opacity:${isActive ? 1 : 0.72}">` +
          `<span class="landmark-subtle-dot">★</span>` +
          `<span class="landmark-subtle-label">${name}</span>` +
          `</div>`,
        iconSize: [90, 32],
        iconAnchor: [45, 9],
      });
      L.marker([lm.lat, lm.lon], {
        icon: lmIcon,
        zIndexOffset: isActive ? 220 : 180,
      })
        .bindTooltip(`<b>${name}</b><br/>${lm.subtitle}`, { direction: "top" })
        .addTo(overlayGroup);
    });

    // Pill harga Airbnb untuk rekomendasi teratas
    const boundsPoints: Array<[number, number]> = [];
    for (let i = 0; i < recommendations.length; i++) {
      const item = recommendations[i];
      const rank = i + 1;
      const isBest = rank === 1;

      const icon = L.divIcon({
        className: "airbnb-pill-icon",
        html: `<div class="airbnb-pill ${isBest ? "airbnb-pill--best" : ""}" data-id="${item.id}">€${item.price.toFixed(0)}</div>`,
        iconSize: [54, 26],
        iconAnchor: [27, 13],
      });

      const marker = L.marker([item.latitude, item.longitude], {
        icon,
        zIndexOffset: isBest ? 900 : 700 - rank,
      });

      marker.bindTooltip(
        `<div style="font-weight:700;">${item.name}</div>` +
          `<div>${item.neighbourhood} · <b>€${item.price.toFixed(0)}</b> / night</div>` +
          `<div style="color:#52525B;font-size:11px;">${
            item.etaLabel ?? `${item.jarak.toFixed(1)} km to ${filters.landmark}`
          }</div>`,
        { direction: "top", offset: [0, -10] }
      );
      marker.on("click", () => setSelectedListingId(item.id));
      marker.addTo(overlayGroup);

      pillRefs.current.set(item.id, marker);
      boundsPoints.push([item.latitude, item.longitude]);
    }

    if (boundsPoints.length > 0) {
      map.fitBounds(boundsPoints, { padding: [45, 45], maxZoom: 14 });
    } else if (landmarkCoords) {
      map.setView([landmarkCoords.lat, landmarkCoords.lon], 12);
    }

    renderClusters();
  }, [
    mapPoints,
    recommendations,
    landmarks,
    filters.landmark,
    showRadius,
    setSelectedListingId,
    renderClusters,
  ]);

  // Sorot pin harga di peta saat kartu di-hover
  useEffect(() => {
    pillRefs.current.forEach((marker, id) => {
      const el = marker.getElement()?.querySelector(".airbnb-pill");
      if (!el) return;
      if (id === hoveredListingId) {
        el.classList.add("airbnb-pill--hover-highlight");
        marker.setZIndexOffset(2000);
      } else {
        el.classList.remove("airbnb-pill--hover-highlight");
      }
    });
  }, [hoveredListingId]);

  return (
    <SurfaceCard padding="sm" className="relative z-20 rounded-[24px]">
      <div className="relative z-20 mb-2 flex flex-wrap items-center justify-between gap-2 px-1.5 pt-0.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-ink">Location Map</span>
          <span className="rounded-full bg-well px-2 py-0.5 text-[11px] font-semibold text-muted">
            {kpi.totalMatches.toLocaleString("en-US")} stays
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <CustomDropdown
            value={filters.landmark}
            options={landmarkOptions}
            onChange={(val) => updateFilter("landmark", val)}
            prefix="To"
            size="sm"
            align="right"
            ariaLabel="Select landmark destination"
          />

          <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-ink">
            <input
              type="checkbox"
              checked={showRadius}
              onChange={(e) => setShowRadius(e.target.checked)}
              className="accent-coral"
            />
            <span>2 km Radius</span>
          </label>
        </div>
      </div>

      <div
        ref={mapContainerRef}
        className={`relative z-0 isolate w-full overflow-hidden rounded-[18px] border border-hairline ${heightClass}`}
      />

      <div className="mt-2 flex items-center justify-between px-1.5 text-[11px] text-muted">
        <span>Numbered circles = stay clusters (click to zoom)</span>
        <span>Hover a card to highlight its map pin</span>
      </div>
    </SurfaceCard>
  );
}
