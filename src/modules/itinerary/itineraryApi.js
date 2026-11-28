import { apiRequest } from '../api/api'

export function getTripItineraries(tripId) {
  return apiRequest(`/api/trips/${tripId}/itineraries`)
}

export function createTripItinerary(tripId, itinerary) {
  return apiRequest(`/api/trips/${tripId}/itineraries`, {
    method: 'POST',
    body: JSON.stringify(itinerary),
  })
}

export function getItineraryActivities(tripId, itineraryId) {
  return apiRequest(`/api/trips/${tripId}/itineraries/${itineraryId}/activities`)
}

export function createItineraryActivity(tripId, itineraryId, activity) {
  return apiRequest(`/api/trips/${tripId}/itineraries/${itineraryId}/activities`, {
    method: 'POST',
    body: JSON.stringify(activity),
  })
}
