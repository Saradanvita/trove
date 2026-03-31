import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";

const DAY_COLORS = ["#e63946", "#457b9d", "#2a9d8f", "#e9c46a", "#8338ec"];

function teardownLayers(map, markersRef, layerIdsRef, sourceIdsRef) {
  if (!map) return;
  markersRef.current.forEach((m) => m.remove());
  markersRef.current = [];
  [...layerIdsRef.current].reverse().forEach((id) => {
    try {
      if (map.getLayer(id)) map.removeLayer(id);
    } catch {
      /* ignore */
    }
  });
  layerIdsRef.current = [];
  sourceIdsRef.current.forEach((id) => {
    try {
      if (map.getSource(id)) map.removeSource(id);
    } catch {
      /* ignore */
    }
  });
  sourceIdsRef.current = [];
}

export default function MapView({ tripPlan, onSkipPlace }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const layerIdsRef = useRef([]);
  const sourceIdsRef = useRef([]);
  const onSkipRef = useRef(onSkipPlace);
  onSkipRef.current = onSkipPlace;

  const lastFitTripRef = useRef(null);
  const [selectedDay, setSelectedDay] = useState("all");

  const token = import.meta.env.VITE_MAPBOX_TOKEN;

  useEffect(() => {
    if (!token || !containerRef.current) return;

    mapboxgl.accessToken = token;
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: "mapbox://styles/mapbox/streets-v12",
      center: [139.6917, 35.6895],
      zoom: 10,
    });

    mapRef.current = map;

    return () => {
      teardownLayers(map, markersRef, layerIdsRef, sourceIdsRef);
      map.remove();
      mapRef.current = null;
    };
  }, [token]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const cleanupData = () => {
      if (mapRef.current === map) {
        teardownLayers(map, markersRef, layerIdsRef, sourceIdsRef);
      }
    };

    if (!tripPlan?.days?.length) {
      cleanupData();
      return cleanupData;
    }

    const run = () => {
      teardownLayers(map, markersRef, layerIdsRef, sourceIdsRef);

      const bounds = new mapboxgl.LngLatBounds();
      for (const day of tripPlan.days) {
        for (const p of day.ordered_places || []) {
          bounds.extend([p.lng, p.lat]);
        }
      }

      const isVisible = (dayNumber) =>
        selectedDay === "all" || selectedDay === dayNumber;

      for (const day of tripPlan.days) {
        const dayNumber = day.day_number;
        const color = DAY_COLORS[(dayNumber - 1) % DAY_COLORS.length];
        const places = day.ordered_places || [];
        const coords = places.map((p) => [p.lng, p.lat]);
        const vis = isVisible(dayNumber) ? "visible" : "none";

        if (coords.length >= 2) {
          const srcId = `trove-route-${dayNumber}`;
          const layerId = `trove-line-${dayNumber}`;
          map.addSource(srcId, {
            type: "geojson",
            data: {
              type: "Feature",
              properties: {},
              geometry: { type: "LineString", coordinates: coords },
            },
          });
          sourceIdsRef.current.push(srcId);
          map.addLayer({
            id: layerId,
            type: "line",
            source: srcId,
            layout: {
              visibility: vis,
              "line-cap": "round",
              "line-join": "round",
            },
            paint: {
              "line-color": color,
              "line-width": 4,
            },
          });
          layerIdsRef.current.push(layerId);
        }

        places.forEach((place, idx) => {
          const el = document.createElement("div");
          el.style.width = "28px";
          el.style.height = "28px";
          el.style.borderRadius = "50%";
          el.style.background = color;
          el.style.color = "#fff";
          el.style.display = isVisible(dayNumber) ? "flex" : "none";
          el.style.alignItems = "center";
          el.style.justifyContent = "center";
          el.style.fontSize = "12px";
          el.style.fontWeight = "700";
          el.style.border = "2px solid #fff";
          el.style.boxSizing = "border-box";
          el.style.cursor = "pointer";
          el.textContent = String(idx + 1);

          const popup = new mapboxgl.Popup({
            offset: 20,
            closeButton: true,
            maxWidth: "240px",
          });

          const body = document.createElement("div");
          body.style.display = "flex";
          body.style.flexDirection = "column";
          body.style.gap = "8px";

          const title = document.createElement("div");
          title.textContent = place.name;
          title.style.fontWeight = "600";

          const skipBtn = document.createElement("button");
          skipBtn.type = "button";
          skipBtn.textContent = "Skip";
          skipBtn.style.cursor = "pointer";
          skipBtn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            onSkipRef.current?.(dayNumber, place.id, idx);
          };

          body.appendChild(title);
          body.appendChild(skipBtn);
          popup.setDOMContent(body);

          const marker = new mapboxgl.Marker({ element: el })
            .setLngLat([place.lng, place.lat])
            .setPopup(popup)
            .addTo(map);

          markersRef.current.push(marker);
        });
      }

      const shouldFit = lastFitTripRef.current !== tripPlan;
      if (shouldFit && !bounds.isEmpty()) {
        map.fitBounds(bounds, { padding: 64, maxZoom: 14, duration: 0 });
        lastFitTripRef.current = tripPlan;
      }
    };

    if (map.loaded()) {
      run();
    } else {
      map.once("load", run);
    }

    return () => {
      map.off("load", run);
      cleanupData();
    };
  }, [tripPlan, selectedDay]);

  const toolbar = {
    display: "flex",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 8,
    alignItems: "center",
  };
  const btnBase = {
    padding: "6px 12px",
    cursor: "pointer",
    border: "1px solid #ccc",
    background: "#fff",
    borderRadius: 4,
    fontSize: 13,
  };

  if (!token) {
    return (
      <div style={{ padding: 16, color: "#666" }}>
        Set <code>VITE_MAPBOX_TOKEN</code> to show the map.
      </div>
    );
  }

  const hasDays = Boolean(tripPlan?.days?.length);

  return (
    <div style={{ width: "100%" }}>
      {hasDays ? (
        <div style={toolbar}>
          <button
            type="button"
            style={{
              ...btnBase,
              fontWeight: selectedDay === "all" ? 700 : 400,
              borderColor: selectedDay === "all" ? "#333" : "#ccc",
            }}
            onClick={() => setSelectedDay("all")}
          >
            All days
          </button>
          {tripPlan.days.map((d) => (
            <button
              key={d.day_number}
              type="button"
              style={{
                ...btnBase,
                fontWeight: selectedDay === d.day_number ? 700 : 400,
                borderColor: selectedDay === d.day_number ? "#333" : "#ccc",
              }}
              onClick={() => setSelectedDay(d.day_number)}
            >
              Day {d.day_number}
            </button>
          ))}
        </div>
      ) : (
        <p style={{ margin: "0 0 8px", color: "#666", fontSize: 14 }}>
          No trip plan to display.
        </p>
      )}
      <div
        ref={containerRef}
        style={{ width: "100%", height: 420, borderRadius: 4, overflow: "hidden" }}
      />
    </div>
  );
}
