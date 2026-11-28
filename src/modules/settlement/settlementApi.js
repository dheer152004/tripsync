import { apiRequest } from '../api/api'

export { getTripBalances, getTripMembers } from '../expense/expenseApi'

export function createTripSettlement(tripId, settlement) {
  return apiRequest(`/api/trips/${tripId}/settlements/settlements`, {
    method: 'POST',
    body: JSON.stringify(settlement),
  })
}
