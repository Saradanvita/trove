package main

import (
	"fmt"
	"time"
)

// RerouteDay removes skippedPlaceID, keeps ordered stops 0..currentPosition (inclusive)
// on the list after removal, and re-runs nearest-neighbour on the remaining suffix from the
// current time and position. Logs wall-clock solve time in milliseconds to stdout.
func RerouteDay(day RouteDay, skippedPlaceID string, currentPosition int) (result RouteDay, ms int64) {
	start := time.Now()
	defer func() {
		ms = time.Since(start).Milliseconds()
		fmt.Printf("reroute solve_time_ms=%d\n", ms)
	}()

	orig := append([]Place(nil), day.OrderedPlaces...)
	skipIdx := -1
	for i := range orig {
		if orig[i].ID == skippedPlaceID {
			skipIdx = i
			break
		}
	}
	if skipIdx < 0 {
		result = day
		return
	}

	afterSkip := append(orig[:skipIdx], orig[skipIdx+1:]...)

	if currentPosition < 0 || currentPosition >= len(afterSkip) {
		result = day
		return
	}

	prefix := append([]Place(nil), afterSkip[:currentPosition+1]...)
	suffixInput := append([]Place(nil), afterSkip[currentPosition+1:]...)

	posLat, posLng, t := simulateEndState(prefix)
	newSuffix := solveFromState(suffixInput, posLat, posLng, t)

	ordered := append(prefix, newSuffix...)
	total := simulateElapsedMinutes(ordered)

	result = RouteDay{
		DayNumber:            day.DayNumber,
		OrderedPlaces:        ordered,
		TotalDurationMinutes: total,
	}
	return
}
