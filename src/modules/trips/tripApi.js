import { apiRequest } from '../api/api'

export function deleteTrip(tripId) {
  return apiRequest(`/api/trips/${tripId}`, {
    method: 'DELETE',
  })
}

export function getTrip(tripId) {
  return apiRequest(`/api/trips/${tripId}`)
}

export function updateTrip(tripId, trip) {
  return apiRequest(`/api/trips/${tripId}`, {
    method: 'PATCH',
    body: JSON.stringify(trip),
  })
}
