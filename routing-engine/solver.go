package main

import "sort"

const (
	dayStartHour    = 9
	travelMinutes   = 15
	dayStartMinutes = dayStartHour * 60
)

func canVisitAt(p Place, arrivalMinutes int) bool {
	open := p.OpeningHour * 60
	close := p.ClosingHour * 60
	return arrivalMinutes >= open && arrivalMinutes < close
}

// solveDayCluster runs nearest-neighbour ordering with time windows. Returns visit order
// and elapsed minutes from 9:00 through the end of the last completed stop (dwell + travel).
func solveDayCluster(places []Place) (ordered []Place, totalDurationMinutes int) {
	if len(places) == 0 {
		return nil, 0
	}

	n := len(places)
	remaining := make([]bool, n)
	for i := range remaining {
		remaining[i] = true
	}

	t := dayStartMinutes
	posLat := places[0].Lat
	posLng := places[0].Lng

	// Hotel anchor: optional first visit at 9:00 with no inbound travel.
	if remaining[0] && canVisitAt(places[0], t) {
		ordered = append(ordered, places[0])
		t += places[0].DurationMinutes
		remaining[0] = false
	}

	for {
		var cands []int
		for i := 0; i < n; i++ {
			if remaining[i] {
				cands = append(cands, i)
			}
		}
		if len(cands) == 0 {
			break
		}

		sort.Slice(cands, func(a, b int) bool {
			ia, ib := cands[a], cands[b]
			return dist2(posLat, posLng, places[ia].Lat, places[ia].Lng) < dist2(posLat, posLng, places[ib].Lat, places[ib].Lng)
		})

		next := -1
		for _, i := range cands {
			if canVisitAt(places[i], t+travelMinutes) {
				next = i
				break
			}
		}
		if next < 0 {
			break
		}

		t += travelMinutes
		ordered = append(ordered, places[next])
		t += places[next].DurationMinutes
		posLat = places[next].Lat
		posLng = places[next].Lng
		remaining[next] = false
	}

	return ordered, t - dayStartMinutes
}

// simulateEndState returns position and clock time after visiting `ordered` in sequence,
// using the same first-stop and travel rules as solveDayCluster.
func simulateEndState(ordered []Place) (posLat, posLng float64, t int) {
	t = dayStartMinutes
	if len(ordered) == 0 {
		return 0, 0, t
	}
	posLat = ordered[0].Lat
	posLng = ordered[0].Lng

	if canVisitAt(ordered[0], t) {
		t += ordered[0].DurationMinutes
	} else {
		t += travelMinutes
		t += ordered[0].DurationMinutes
	}

	for i := 1; i < len(ordered); i++ {
		t += travelMinutes
		t += ordered[i].DurationMinutes
		posLat, posLng = ordered[i].Lat, ordered[i].Lng
	}
	return posLat, posLng, t
}

// simulateElapsedMinutes is minutes from 9:00 through the end of the last visit in order.
func simulateElapsedMinutes(ordered []Place) int {
	_, _, t := simulateEndState(ordered)
	return t - dayStartMinutes
}

// solveFromState runs nearest-neighbour on places, starting at startLat/startLng and startTime
// (minutes since midnight). Each leg pays travelMinutes before a stop; no free inbound leg.
func solveFromState(places []Place, startLat, startLng float64, startTime int) []Place {
	if len(places) == 0 {
		return nil
	}
	n := len(places)
	remaining := make([]bool, n)
	for i := range remaining {
		remaining[i] = true
	}

	t := startTime
	posLat, posLng := startLat, startLng
	var ordered []Place

	for {
		var cands []int
		for i := 0; i < n; i++ {
			if remaining[i] {
				cands = append(cands, i)
			}
		}
		if len(cands) == 0 {
			break
		}

		sort.Slice(cands, func(a, b int) bool {
			ia, ib := cands[a], cands[b]
			return dist2(posLat, posLng, places[ia].Lat, places[ia].Lng) < dist2(posLat, posLng, places[ib].Lat, places[ib].Lng)
		})

		next := -1
		for _, i := range cands {
			if canVisitAt(places[i], t+travelMinutes) {
				next = i
				break
			}
		}
		if next < 0 {
			break
		}

		t += travelMinutes
		ordered = append(ordered, places[next])
		t += places[next].DurationMinutes
		posLat, posLng = places[next].Lat, places[next].Lng
		remaining[next] = false
	}

	return ordered
}

// SolveDay orders one day's cluster with nearest-neighbour from the first place (anchor),
// 15-minute legs, 9am start, skipping stops that are closed at estimated arrival.
func SolveDay(places []Place) []Place {
	o, _ := solveDayCluster(places)
	return o
}

// SolveAllDays runs SolveDay on each cluster and builds RouteDay entries (1-based day_number).
func SolveAllDays(days [][]Place) []RouteDay {
	out := make([]RouteDay, 0, len(days))
	for i, cluster := range days {
		ordered, total := solveDayCluster(cluster)
		out = append(out, RouteDay{
			DayNumber:            i + 1,
			OrderedPlaces:        ordered,
			TotalDurationMinutes: total,
		})
	}
	return out
}
