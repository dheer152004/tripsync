import { apiRequest } from '../api/api'

export function inviteTripMember(tripId, invitation) {
  return apiRequest(`/api/trips/${tripId}/invitations`, {
    method: 'POST',
    body: JSON.stringify(invitation),
  })
}

export function respondToTripInvitation(tripId, token, response) {
  return apiRequest(
    `/api/trips/${tripId}/invitations/${response}?token=${encodeURIComponent(token)}`,
    { method: 'POST' },
  )
}
