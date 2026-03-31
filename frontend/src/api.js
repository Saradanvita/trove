const AI_URL = import.meta.env.VITE_AI_URL ?? "http://localhost:8000";
const ROUTING_URL = import.meta.env.VITE_ROUTING_URL ?? "http://localhost:8080";

function formatFetchError(status, data) {
  if (data == null) return status || "Request failed";
  if (typeof data.detail === "string") return data.detail;
  if (Array.isArray(data.detail)) {
    return data.detail
      .map((e) => (typeof e?.msg === "string" ? e.msg : JSON.stringify(e)))
      .join("; ");
  }
  if (typeof data.detail === "object" && data.detail !== null) {
    return JSON.stringify(data.detail);
  }
  if (typeof data.error === "string") return data.error;
  if (typeof data.message === "string") return data.message;
  return JSON.stringify(data);
}

async function readJsonResponse(res) {
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(text.slice(0, 200) || res.statusText);
    }
  }
  if (!res.ok) {
    throw new Error(formatFetchError(res.statusText, data));
  }
  return data;
}

/** Inclusive day span from ISO date strings (YYYY-MM-DD). */
function daysCountFromTripContext(tripContext) {
  const startRaw = String(tripContext.start_date).split("T")[0];
  const endRaw = String(tripContext.end_date).split("T")[0];
  const [sy, sm, sd] = startRaw.split("-").map(Number);
  const [ey, em, ed] = endRaw.split("-").map(Number);
  const t0 = Date.UTC(sy, sm - 1, sd);
  const t1 = Date.UTC(ey, em - 1, ed);
  const diffDays = Math.round((t1 - t0) / 86400000) + 1;
  return Math.max(1, diffDays);
}

/**
 * @param {string[]} messages
 * @returns {Promise<object>} TripContext
 */
export async function extractTrip(messages) {
  const res = await fetch(`${AI_URL}/extract`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
  });
  return readJsonResponse(res);
}

/**
 * @param {object} tripContext TripContext from /extract
 * @returns {Promise<object>} TripPlan
 */
export async function planTrip(tripContext) {
  const body = {
    days_count: daysCountFromTripContext(tripContext),
    places: tripContext.places ?? [],
  };
  const res = await fetch(`${ROUTING_URL}/plan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await readJsonResponse(res);
  if (tripContext.destination && !data.destination) {
    return { ...data, destination: tripContext.destination };
  }
  return data;
}

/**
 * @param {object} day RouteDay
 * @param {string} skippedPlaceId
 * @param {number} currentPosition
 * @returns {Promise<object>} RouteDay (without solve_time_ms)
 */
export async function rerouteDay(day, skippedPlaceId, currentPosition) {
  const res = await fetch(`${ROUTING_URL}/reroute`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      day,
      skipped_place_id: skippedPlaceId,
      current_position: currentPosition,
    }),
  });
  const data = await readJsonResponse(res);
  return {
    day_number: data.day_number,
    ordered_places: data.ordered_places,
    total_duration_minutes: data.total_duration_minutes,
  };
}
