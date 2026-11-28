import { apiRequest } from '../api/api'

export function getTripMembers(tripId) {
  return apiRequest(`/api/trips/${tripId}/members`)
}

export function getTripBalances(tripId) {
  return apiRequest(`/api/trips/${tripId}/balances`)
}

export function createTripExpense(tripId, expense) {
  return apiRequest(`/api/trips/${tripId}/expenses`, {
    method: 'POST',
    body: JSON.stringify(expense),
  })
}
