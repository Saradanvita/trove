import { useCallback, useState } from "react";
import ChatInput from "./ChatInput.jsx";
import MapView from "./MapView.jsx";
import { rerouteDay } from "./api.js";

export default function App() {
  const [tripPlan, setTripPlan] = useState(null);
  const [isRerouting, setIsRerouting] = useState(false);

  const handlePlanReady = useCallback((plan) => {
    setTripPlan(plan);
  }, []);

  const handleSkipPlace = useCallback(
    async (dayNumber, placeId, currentPosition) => {
      if (!tripPlan || isRerouting) return;
      const day = tripPlan.days.find((d) => d.day_number === dayNumber);
      if (!day) return;

      setIsRerouting(true);
      try {
        const updated = await rerouteDay(day, placeId, currentPosition);
        setTripPlan((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            days: prev.days.map((d) =>
              d.day_number === dayNumber ? { ...updated, day_number: d.day_number } : d
            ),
          };
        });
      } catch (e) {
        console.error(e);
      } finally {
        setIsRerouting(false);
      }
    },
    [tripPlan, isRerouting]
  );

  const shell = {
    display: "flex",
    minHeight: "100vh",
    position: "relative",
    fontFamily: "system-ui, sans-serif",
  };
  const left = {
    width: "40%",
    boxSizing: "border-box",
    padding: 16,
    borderRight: "1px solid #ddd",
    overflow: "auto",
  };
  const right = {
    width: "60%",
    boxSizing: "border-box",
    padding: 16,
    overflow: "auto",
  };
  const toast = {
    position: "fixed",
    top: 12,
    left: "50%",
    transform: "translateX(-50%)",
    zIndex: 1000,
    padding: "8px 16px",
    background: "#222",
    color: "#fff",
    borderRadius: 6,
    fontSize: 14,
    boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
  };
  const placeholder = {
    height: "100%",
    minHeight: 320,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#888",
    fontSize: 15,
    border: "1px dashed #ccc",
    borderRadius: 4,
  };

  return (
    <div style={shell}>
      {isRerouting ? <div style={toast}>Rerouting...</div> : null}
      <div style={left}>
        <ChatInput onPlanReady={handlePlanReady} />
      </div>
      <div style={right}>
        {tripPlan ? (
          <MapView tripPlan={tripPlan} onSkipPlace={handleSkipPlace} />
        ) : (
          <div style={placeholder}>Map preview appears after you build a plan.</div>
        )}
      </div>
    </div>
  );
}
