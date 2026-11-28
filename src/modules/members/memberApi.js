import { apiRequest } from '../api/api'

export function getTripMembers(tripId) {
  return apiRequest(`/api/trips/${tripId}/members`)
}

export function updateTripMemberRole(tripId, userId, role) {
  return apiRequest(`/api/trips/${tripId}/members/${userId}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  })
}

export function removeTripMember(tripId, userId) {
  return apiRequest(`/api/trips/${tripId}/members/${userId}`, {
    method: 'DELETE',
  })
}
