"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { RiMap2Line, RiCompass3Line } from "react-icons/ri";

const completedLocations = [
  {
    name: "সেক্টর নং-১৫/ই, রোড নং-৪/এ, প্লট নং-৩১, উত্তরা",
    coords: [23.8728, 90.3857] as [number, number],
    desc: "MEP Coordination, 3D modeling, and BNBC building code compliance design.",
  },
  {
    name: "Bashundhara River View",
    coords: [23.6682, 90.4300] as [number, number],
    desc: "Luxury interior design layout and project construction supervision.",
  },
  {
    name: "Malibag Baganbari",
    coords: [23.7535, 90.4185] as [number, number],
    desc: "Architectural planning, structural design, and modern interior implementation.",
  },
  {
    name: "Shibchor Madaripur",
    coords: [23.3547, 90.1633] as [number, number],
    desc: "Structural engineering consultancy, residential planning, and site supervision.",
  },
];

export default function CompletedWorksMap() {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const [mapMode, setMapMode] = useState<"street" | "satellite">("street");

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapRef.current) {
      const bounds = L.latLngBounds(completedLocations.map((l) => l.coords));
      const map = L.map(mapContainerRef.current, {
        zoomControl: false,
        scrollWheelZoom: false, // default off
        dragging: true,
      }).fitBounds(bounds, { padding: [50, 50], maxZoom: 12 });

      // Ctrl key zoom behavior
      const container = map.getContainer();
      const wheelHandler = (e: WheelEvent) => {
        if (e.ctrlKey) {
          map.scrollWheelZoom.enable();
        } else {
          map.scrollWheelZoom.disable();
        }
      };
      container.addEventListener("wheel", wheelHandler);

      // Save reference to clean up
      (map as unknown as Record<string, unknown>)._wheelHandler = wheelHandler;

      const initialLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        subdomains: "abc",
        maxZoom: 19,
      }).addTo(map);

      tileLayerRef.current = initialLayer;

      L.control.zoom({ position: "bottomright" }).addTo(map);
      mapRef.current = map;

      const createPulsingIcon = (color: string, pingColor: string) => {
        return L.divIcon({
          html: `
            <div style="position: relative; display: flex; align-items: center; justify-content: center; width: 32px; height: 32px;">
              <div class="animate-ping" style="position: absolute; width: 32px; height: 32px; border-radius: 9999px; background-color: ${pingColor}; opacity: 0.8; pointer-events: none;"></div>
              <div style="position: relative; width: 16px; height: 16px; border-radius: 9999px; background-color: ${color}; border: 2.5px solid white; box-shadow: 0 0 10px rgba(0,0,0,0.5);"></div>
            </div>
          `,
          className: "custom-leaflet-marker",
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });
      };

      const icon = createPulsingIcon("#f43f5e", "rgba(244, 63, 94, 0.5)"); // Rose gold pulsing marker

      completedLocations.forEach((loc) => {
        L.marker(loc.coords, { icon })
          .addTo(map)
          .bindPopup(
            `<div style="font-family: inherit; font-size: 13px; color: #18181b; line-height: 1.5; padding: 2px; min-width: 220px; max-width: 280px;">
              <h4 style="font-weight: 700; margin: 0; color: #0f172a; font-size: 14px; display: flex; align-items: center; gap: 6px; white-space: nowrap;">
                <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background-color: #f43f5e; flex-shrink: 0;"></span>
                ${loc.name}
              </h4>
              <p style="margin: 6px 0 0 0; color: #4b5563; font-size: 12px; font-weight: 500; line-height: 1.45;">${loc.desc}</p>
              <span style="display: inline-block; margin-top: 6px; font-size: 10px; font-family: monospace; font-weight: bold; color: #f43f5e; background-color: rgba(244,63,94,0.1); padding: 2px 6px; border-radius: 4px; border: 1px solid rgba(244,63,94,0.2);">COMPLETED WORK</span>
            </div>`,
            {
              minWidth: 220,
              maxWidth: 280,
            }
          );
      });
    }

    return () => {
      if (mapRef.current) {
        const container = mapRef.current.getContainer();
        const handler = (mapRef.current as unknown as Record<string, EventListener>)._wheelHandler;
        if (handler) {
          container.removeEventListener("wheel", handler);
        }
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Sync Map Mode Tile Layer dynamically
  useEffect(() => {
    if (!mapRef.current) return;

    if (tileLayerRef.current) {
      mapRef.current.removeLayer(tileLayerRef.current);
    }

    let url = "";
    let attribution = "";
    
    if (mapMode === "satellite") {
      url = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
      attribution = "Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community";
    } else {
      url = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
      attribution = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
    }

    const newLayer = L.tileLayer(url, {
      attribution,
      subdomains: "abc",
      maxZoom: 19,
    }).addTo(mapRef.current);

    tileLayerRef.current = newLayer;
  }, [mapMode]);

  return (
    <div className="relative w-full h-full">
      {/* Map Mode Switcher Control */}
      <div className="absolute top-4 left-4 z-[1000] flex gap-1 bg-background/90 backdrop-blur-md p-1.5 rounded-xl shadow-lg border border-border">
        <button
          type="button"
          onClick={() => setMapMode("street")}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
            mapMode === "street"
              ? "bg-primary text-primary-foreground scale-105 shadow-sm"
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
        >
          <RiMap2Line className="text-sm" /> Street Map
        </button>
        <button
          type="button"
          onClick={() => setMapMode("satellite")}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
            mapMode === "satellite"
              ? "bg-primary text-primary-foreground scale-105 shadow-sm"
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
        >
          <RiCompass3Line className="text-sm" /> Satellite
        </button>
      </div>

      <style jsx global>{`
        .leaflet-popup-content-wrapper {
          border-radius: 14px;
          background-color: white !important;
          color: #0f172a !important;
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.15), 0 4px 6px -2px rgba(0, 0, 0, 0.1);
          border: 1px solid #e2e8f0;
          padding: 2px;
        }
        .leaflet-popup-content {
          margin: 10px 14px !important;
          min-width: 220px !important;
          max-width: 280px !important;
          line-height: 1.5 !important;
        }
        .leaflet-popup-tip {
          background-color: white !important;
        }
        .leaflet-container {
          font-family: inherit;
          background-color: #f1f5f9 !important;
        }
        .leaflet-popup-close-button {
          color: #94a3b8 !important;
          padding: 8px !important;
        }
      `}</style>
      <div ref={mapContainerRef} className="w-full h-full" />
    </div>
  );
}
