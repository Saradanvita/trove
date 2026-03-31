# Trove Mini

Trove Mini turns informal group-chat text into a multi-day place list and a day-by-day ordered route you can tweak on a map.

## Why this is interesting technically

- **AI intent extraction (Claude API + structured JSON)** — The pipeline asks Claude for a single JSON object matching a fixed `TripContext` schema (destination, dates, places with geo + dwell time, vetoes, notes). That keeps the UI and router decoupled from prompt wording and gives you validation boundaries when the model drifts.
- **k-means + TSPTW routing pipeline and latency** — Stops are clustered across days with k-means on lat/lng, then each day is sequenced with a nearest-neighbour heuristic under opening-hour time windows (travel time between stops is modeled as a fixed edge cost). The Go service is small and CPU-cheap; end-to-end latency is dominated by the extract call to Anthropic, not the solver.
- **Partial re-solve reroute strategy** — Skipping a place does not replan the whole trip: the server keeps the prefix of stops already “visited” in UI order, drops the skipped ID, and re-runs the same local ordering only on the suffix from the simulated time and position—fast enough for interactive use and easier to reason about than a global replan.

## Quick start

cp .env.example .env, add keys, docker compose up

## Architecture

```
  [ Browser ]
      |
      |  HTTP (Vite dev on :5173; calls APIs on host ports)
      v
 +------------+       +------------------+       +------------------+
 |  frontend  | ----> |   ai-pipeline    |       | routing-engine   |
 |  (React)   |       | FastAPI :8000    |       | Go net/http :8080|
 +------------+       | /extract         |       | /plan, /reroute  |
      |               +------------------+       +------------------+
      |                         ^                        ^
      |                         |                        |
      +-------------------------+------------------------+
              (no direct service-to-service calls;
               only the browser talks to both backends)
```

## What I'd build next

- **Accounts, persistence, and shareable trips** — Store extracted contexts and generated plans per user or group, with revision history so “what the chat said” stays tied to the map the group actually used.
- **Real leg geometry and time-of-day costs** — Replace straight-line / fixed-minute edges with a matrix from a routing engine (OSRM, Valhalla, or a commercial Directions API), optionally traffic-aware, so day boundaries and “can we still make it?” match reality.
- **Richer constraint solving on each day** — Hard breaks (lunch, hotel return), variable dwell, mandatory anchors, and cross-day dependencies (e.g. day-trip out and back) on top of the same cluster → per-day solve split, likely with a proper TSPTW / VRP formulation or solver library when heuristics stop being enough.
