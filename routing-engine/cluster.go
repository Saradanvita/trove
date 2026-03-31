package main

import "math"

const kMeansMaxIter = 100

// epsilonSq is squared centroid movement below which we treat positions as stable.
const epsilonSq = 1e-16

func dist2(lat1, lng1, lat2, lng2 float64) float64 {
	dLat := lat1 - lat2
	dLng := lng1 - lng2
	return dLat*dLat + dLng*dLng
}

// ClusterPlaces partitions places into `days` geographic clusters using k-means on Lat/Lng
// (Euclidean). Runs up to 100 iterations or until centroids stop moving. Empty clusters
// are relocated to the place whose minimum distance to all other centroids is largest.
func ClusterPlaces(places []Place, days int) [][]Place {
	if days <= 0 {
		return nil
	}
	if len(places) == 0 {
		out := make([][]Place, days)
		for i := range out {
			out[i] = []Place{}
		}
		return out
	}

	k := days
	n := len(places)

	centroidsLat := make([]float64, k)
	centroidsLng := make([]float64, k)
	for i := 0; i < k; i++ {
		p := places[i%n]
		centroidsLat[i] = p.Lat
		centroidsLng[i] = p.Lng
	}

	assign := make([]int, n)

	for iter := 0; iter < kMeansMaxIter; iter++ {
		prevLat := append([]float64(nil), centroidsLat...)
		prevLng := append([]float64(nil), centroidsLng...)

		// Assign each place to nearest centroid.
		for i := 0; i < n; i++ {
			best := 0
			bestD := dist2(places[i].Lat, places[i].Lng, centroidsLat[0], centroidsLng[0])
			for j := 1; j < k; j++ {
				d := dist2(places[i].Lat, places[i].Lng, centroidsLat[j], centroidsLng[j])
				if d < bestD {
					bestD = d
					best = j
				}
			}
			assign[i] = best
		}

		counts := make([]int, k)
		for _, c := range assign {
			counts[c]++
		}

		sumLat := make([]float64, k)
		sumLng := make([]float64, k)
		for i := 0; i < n; i++ {
			c := assign[i]
			sumLat[c] += places[i].Lat
			sumLng[c] += places[i].Lng
		}

		newLat := make([]float64, k)
		newLng := make([]float64, k)
		for j := 0; j < k; j++ {
			newLat[j] = centroidsLat[j]
			newLng[j] = centroidsLng[j]
			if counts[j] > 0 {
				inv := 1 / float64(counts[j])
				newLat[j] = sumLat[j] * inv
				newLng[j] = sumLng[j] * inv
			}
		}

		// Empty cluster: move centroid to the place furthest from all other centroids
		// (maximize over places of the minimum distance to each other centroid).
		for j := 0; j < k; j++ {
			if counts[j] != 0 {
				continue
			}
			bestIdx := 0
			bestMinD2 := -1.0
			for pi := 0; pi < n; pi++ {
				minD2 := math.Inf(1)
				for o := 0; o < k; o++ {
					if o == j {
						continue
					}
					d2 := dist2(places[pi].Lat, places[pi].Lng, newLat[o], newLng[o])
					if d2 < minD2 {
						minD2 = d2
					}
				}
				if minD2 > bestMinD2 {
					bestMinD2 = minD2
					bestIdx = pi
				}
			}
			newLat[j] = places[bestIdx].Lat
			newLng[j] = places[bestIdx].Lng
		}

		centroidsLat = newLat
		centroidsLng = newLng

		stable := true
		for j := 0; j < k; j++ {
			if dist2(centroidsLat[j], centroidsLng[j], prevLat[j], prevLng[j]) > epsilonSq {
				stable = false
				break
			}
		}
		if stable {
			break
		}
	}

	buckets := make([][]Place, k)
	for i := 0; i < n; i++ {
		c := assign[i]
		buckets[c] = append(buckets[c], places[i])
	}
	return buckets
}
