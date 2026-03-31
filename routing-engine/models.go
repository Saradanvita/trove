package main

import "time"

type Place struct {
	ID              string  `json:"id"`
	Name            string  `json:"name"`
	Lat             float64 `json:"lat"`
	Lng             float64 `json:"lng"`
	Category        string  `json:"category"`
	DurationMinutes int     `json:"duration_minutes"`
	OpeningHour     int     `json:"opening_hour"`
	ClosingHour     int     `json:"closing_hour"`
}

type TripContext struct {
	Destination string   `json:"destination"`
	StartDate   string   `json:"start_date"`
	EndDate     string   `json:"end_date"`
	Places      []Place  `json:"places"`
	Vetoes      []string `json:"vetoes"`
	Notes       string   `json:"notes"`
}

type RouteDay struct {
	DayNumber            int     `json:"day_number"`
	OrderedPlaces        []Place `json:"ordered_places"`
	TotalDurationMinutes int     `json:"total_duration_minutes"`
}

type TripPlan struct {
	Days        []RouteDay `json:"days"`
	Destination string     `json:"destination"`
	GeneratedAt time.Time  `json:"generated_at"`
}

type TripPlanRequest struct {
	DaysCount int     `json:"days_count"`
	Places    []Place `json:"places"`
}

type RerouteRequest struct {
	Day             RouteDay `json:"day"`
	SkippedPlaceID  string   `json:"skipped_place_id"`
	CurrentPosition int      `json:"current_position"`
}

// RerouteResponse is the JSON body for POST /reroute (RouteDay fields + timing).
type RerouteResponse struct {
	DayNumber            int     `json:"day_number"`
	OrderedPlaces        []Place `json:"ordered_places"`
	TotalDurationMinutes int     `json:"total_duration_minutes"`
	SolveTimeMS          int64   `json:"solve_time_ms"`
}
