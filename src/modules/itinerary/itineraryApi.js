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

export function getTripItinerary(tripId, itineraryId) {
  return apiRequest(`/api/trips/${tripId}/itineraries/${itineraryId}`)
}

export function updateTripItinerary(tripId, itineraryId, itinerary) {
  return apiRequest(`/api/trips/${tripId}/itineraries/${itineraryId}`, {
    method: 'PUT',
    body: JSON.stringify(itinerary),
  })
}

export function deleteTripItinerary(tripId, itineraryId) {
  return apiRequest(`/api/trips/${tripId}/itineraries/${itineraryId}`, {
    method: 'DELETE',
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

export function updateItineraryActivity(tripId, itineraryId, activityId, activity) {
  return apiRequest(`/api/trips/${tripId}/itineraries/${itineraryId}/activities/${activityId}`, {
    method: 'PUT',
    body: JSON.stringify(activity),
  })
}

export function deleteItineraryActivity(tripId, itineraryId, activityId) {
  return apiRequest(`/api/trips/${tripId}/itineraries/${itineraryId}/activities/${activityId}`, {
    method: 'DELETE',
  })
}
