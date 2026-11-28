import { useEffect, useState } from 'react'
import { RefreshCw, WalletCards, X } from 'lucide-react'
import { createTripSettlement, getTripBalances, getTripMembers } from './settlementApi'

function formatCurrency(amount) {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'INR',
  }).format(Number(amount) || 0)
}

function isCurrentMember(member, userId, userEmail) {
  return (
    (userId != null && String(member.userId) === String(userId))
    || (userEmail && member.email?.toLowerCase() === userEmail)
  )
}

export default function TripSettlementsModal({ trip, onClose }) {
  const [members, setMembers] = useState([])
  const [balances, setBalances] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [form, setForm] = useState({ payeeId: '', amount: '', note: '' })
  const storedUser = JSON.parse(localStorage.getItem('tripsync_user') || '{}')

  const currentUserId = storedUser.id
  const currentUserEmail = storedUser.email?.trim().toLowerCase()
  const payees = members.filter((member) => (
    !isCurrentMember(member, currentUserId, currentUserEmail)
  ))

  useEffect(() => {
    let active = true
    Promise.all([getTripMembers(trip.id), getTripBalances(trip.id)])
      .then(([memberData, balanceData]) => {
        if (!Array.isArray(memberData) || !Array.isArray(balanceData)) {
          throw new Error('The server returned an invalid settlements response.')
        }
        if (active) {
          setMembers(memberData)
          setBalances(balanceData)
          const firstPayee = memberData.find((member) => (
            !isCurrentMember(member, currentUserId, currentUserEmail)
          ))
          setForm((current) => ({
            ...current,
            payeeId: firstPayee ? String(firstPayee.userId) : '',
          }))
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [trip.id, currentUserEmail, currentUserId])

  const refreshBalances = async () => {
    setRefreshing(true)
    setError('')
    try {
      const data = await getTripBalances(trip.id)
      if (!Array.isArray(data)) {
        throw new Error('The server returned an invalid balances response.')
      }
      setBalances(data)
      return true
    } catch (requestError) {
      setError(requestError.message)
      return false
    } finally {
      setRefreshing(false)
    }
  }

  const submitSettlement = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    const amountCents = Math.round(Number(form.amount) * 100)
    if (!form.payeeId || !Number.isFinite(amountCents) || amountCents < 1) {
      setError('Choose a trip member and enter an amount greater than zero.')
      return
    }

    setSubmitting(true)
    try {
      await createTripSettlement(trip.id, {
        payeeId: Number(form.payeeId),
        amount: Number((amountCents / 100).toFixed(2)),
        note: form.note.trim() || null,
      })
      setForm((current) => ({ ...current, amount: '', note: '' }))
      const balancesUpdated = await refreshBalances()
      setSuccess(
        balancesUpdated
          ? 'Settlement recorded and balances updated.'
          : 'Settlement recorded, but balances could not be refreshed.',
      )
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && !submitting && onClose()}
    >
      <section
        className="trip-modal settlements-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="trip-settlements-title"
      >
        <div className="modal-header">
          <div>
            <p className="eyebrow">Shared costs</p>
            <h2 id="trip-settlements-title">{trip.title} settlements</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close settlements">
            <X size={20} />
          </button>
        </div>

        {error && <p className="expense-error" role="alert">{error}</p>}
        {success && <p className="expense-success" role="status">{success}</p>}

        {loading ? (
          <p className="expense-loading" role="status">Loading members and balances…</p>
        ) : (
          <>
            <section className="expense-balances" aria-labelledby="settlement-balances-title">
              <div className="expense-section-heading">
                <div>
                  <p className="eyebrow">Trip summary</p>
                  <h3 id="settlement-balances-title">Member balances</h3>
                </div>
                <button
                  type="button"
                  className="expense-refresh"
                  onClick={refreshBalances}
                  disabled={refreshing}
                >
                  <RefreshCw size={15} className={refreshing ? 'spinning' : ''} />
                  Refresh
                </button>
              </div>
              {balances.length === 0 ? (
                <p className="expense-loading">No member balances available.</p>
              ) : (
                <div className="balance-table-wrap">
                  <table className="balance-table">
                    <thead>
                      <tr>
                        <th scope="col">Member</th>
                        <th scope="col">Net balance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {balances.map((balance) => (
                        <tr key={balance.userId}>
                          <th scope="row">{balance.fullName}</th>
                          <td className={Number(balance.netBalance) >= 0 ? 'balance-positive' : 'balance-negative'}>
                            {formatCurrency(balance.netBalance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="expense-create-section" aria-labelledby="record-settlement-title">
              <div className="expense-section-heading">
                <div>
                  <p className="eyebrow">Paid by you</p>
                  <h3 id="record-settlement-title">Record a settlement</h3>
                </div>
              </div>
              {payees.length === 0 ? (
                <p className="expense-loading">There are no other trip members to settle with.</p>
              ) : (
                <form onSubmit={submitSettlement}>
                  <label className="field">
                    <span>Paid to</span>
                    <select
                      value={form.payeeId}
                      onChange={(event) => setForm((current) => ({ ...current, payeeId: event.target.value }))}
                      required
                    >
                      <option value="" disabled>Select a trip member</option>
                      {payees.map((member) => (
                        <option key={member.userId} value={member.userId}>
                          {member.fullName}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>Amount (INR)</span>
                    <input
                      type="number"
                      min="0.01"
                      max="9999999999.99"
                      step="0.01"
                      value={form.amount}
                      onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))}
                      required
                    />
                  </label>
                  <label className="field">
                    <span>Note (optional)</span>
                    <textarea
                      value={form.note}
                      onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
                      maxLength={500}
                      rows={2}
                    />
                  </label>
                  <p className="settlement-hint">
                    Record a payment you have already made to another trip member.
                  </p>
                  <div className="modal-actions">
                    <button type="submit" className="primary-button" disabled={submitting || refreshing}>
                      <WalletCards size={16} /> {submitting ? 'Saving…' : 'Record settlement'}
                    </button>
                  </div>
                </form>
              )}
            </section>
          </>
        )}
      </section>
    </div>
  )
}
