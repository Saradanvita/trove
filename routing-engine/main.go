package main

import (
	"encoding/json"
	"log"
	"net/http"
	"time"
)

func main() {
	mux := http.NewServeMux()
	mux.HandleFunc("/plan", withCORS(handlePlan))
	mux.HandleFunc("/reroute", withCORS(handleReroute))

	addr := ":8080"
	log.Printf("routing-engine listening on %s", addr)
	if err := http.ListenAndServe(addr, mux); err != nil {
		log.Fatal(err)
	}
}

func withCORS(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		next(w, r)
	}
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(v); err != nil {
		log.Printf("json encode: %v", err)
	}
}

func writeError(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}

func handlePlan(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}

	var req TripPlanRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON body")
		return
	}

	if req.DaysCount <= 0 {
		writeError(w, http.StatusBadRequest, "days_count must be positive")
		return
	}

	clusters := ClusterPlaces(req.Places, req.DaysCount)
	days := SolveAllDays(clusters)

	plan := TripPlan{
		Days:        days,
		Destination: "",
		GeneratedAt: time.Now().UTC(),
	}
	writeJSON(w, http.StatusOK, plan)
}

func handleReroute(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}

	var req RerouteRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON body")
		return
	}

	updated, solveMs := RerouteDay(req.Day, req.SkippedPlaceID, req.CurrentPosition)

	resp := RerouteResponse{
		DayNumber:            updated.DayNumber,
		OrderedPlaces:        updated.OrderedPlaces,
		TotalDurationMinutes: updated.TotalDurationMinutes,
		SolveTimeMS:          solveMs,
	}
	writeJSON(w, http.StatusOK, resp)
}
