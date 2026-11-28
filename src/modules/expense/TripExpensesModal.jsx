import { useEffect, useState } from 'react'
import { Plus, RefreshCw, X } from 'lucide-react'
import { createTripExpense, getTripBalances, getTripMembers } from './expenseApi'

const categories = [
  'ACCOMMODATION',
  'TRANSPORT',
  'FOOD',
  'ACTIVITIES',
  'SHOPPING',
  'OTHER',
]

function todayAsLocalDate() {
  const date = new Date()
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 10)
}

function distributeAmount(amount, memberIds) {
  if (!memberIds.length || !Number.isFinite(Number(amount))) return {}

  const totalCents = Math.round(Number(amount) * 100)
  const baseCents = Math.floor(totalCents / memberIds.length)
  const extraCents = totalCents % memberIds.length

  return Object.fromEntries(memberIds.map((id, index) => [
    id,
    ((baseCents + (index < extraCents ? 1 : 0)) / 100).toFixed(2),
  ]))
}

function formatCurrency(amount) {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'INR',
  }).format(Number(amount) || 0)
}

export default function TripExpensesModal({ trip, onClose }) {
  const [members, setMembers] = useState([])
  const [balances, setBalances] = useState([])
  const [selectedMemberIds, setSelectedMemberIds] = useState([])
  const [shares, setShares] = useState({})
  const [loading, setLoading] = useState(true)
  const [balanceLoading, setBalanceLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'OTHER',
    amount: '',
    expenseDate: todayAsLocalDate(),
  })

  useEffect(() => {
    let active = true
    Promise.all([getTripMembers(trip.id), getTripBalances(trip.id)])
      .then(([memberData, balanceData]) => {
        if (!Array.isArray(memberData) || !Array.isArray(balanceData)) {
          throw new Error('The server returned an invalid expenses response.')
        }
        if (active) {
          const memberIds = memberData.map((member) => member.userId)
          setMembers(memberData)
          setSelectedMemberIds(memberIds)
          setShares(distributeAmount('', memberIds))
          setBalances(balanceData)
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
  }, [trip.id])

  const refreshBalances = async () => {
    setBalanceLoading(true)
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
      setBalanceLoading(false)
    }
  }

  const updateForm = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setSuccess('')
    if (name === 'amount') {
      setShares(distributeAmount(value, selectedMemberIds))
    }
  }

  const toggleMember = (userId) => {
    const nextMemberIds = selectedMemberIds.includes(userId)
      ? selectedMemberIds.filter((id) => id !== userId)
      : [...selectedMemberIds, userId]
    setSelectedMemberIds(nextMemberIds)
    setShares(distributeAmount(form.amount, nextMemberIds))
    setSuccess('')
  }

  const submitExpense = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    const amountCents = Math.round(Number(form.amount) * 100)
    const splitCents = selectedMemberIds.map((userId) => (
      Math.round(Number(shares[userId]) * 100)
    ))
    if (!Number.isFinite(amountCents) || amountCents < 1) {
      setError('Enter an expense amount greater than zero.')
      return
    }
    if (selectedMemberIds.length === 0) {
      setError('Select at least one member to split this expense.')
      return
    }
    if (splitCents.some((amount) => !Number.isFinite(amount)) || splitCents.reduce((sum, amount) => sum + amount, 0) !== amountCents) {
      setError('Member shares must add up to the expense amount.')
      return
    }

    setSubmitting(true)
    try {
      await createTripExpense(trip.id, {
        title: form.title,
        description: form.description,
        category: form.category,
        amount: Number((amountCents / 100).toFixed(2)),
        expenseDate: form.expenseDate,
        splits: selectedMemberIds.map((userId) => ({
          userId,
          shareAmount: Number((Math.round(Number(shares[userId]) * 100) / 100).toFixed(2)),
        })),
      })
      setForm((current) => ({ ...current, title: '', description: '', amount: '' }))
      setShares(distributeAmount('', selectedMemberIds))
      const balancesUpdated = await refreshBalances()
      setSuccess(
        balancesUpdated
          ? 'Expense added and balances updated.'
          : 'Expense added, but balances could not be refreshed.',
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
        className="trip-modal expenses-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="trip-expenses-title"
      >
        <div className="modal-header">
          <div>
            <p className="eyebrow">Shared costs</p>
            <h2 id="trip-expenses-title">{trip.title} expenses</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close expenses">
            <X size={20} />
          </button>
        </div>

        {error && <p className="expense-error" role="alert">{error}</p>}
        {success && <p className="expense-success" role="status">{success}</p>}

        {loading ? (
          <p className="expense-loading" role="status">Loading trip members and balances…</p>
        ) : (
          <>
            <section className="expense-balances" aria-labelledby="expense-balances-title">
              <div className="expense-section-heading">
                <div>
                  <p className="eyebrow">Trip summary</p>
                  <h3 id="expense-balances-title">Member balances</h3>
                </div>
                <button
                  type="button"
                  className="expense-refresh"
                  onClick={refreshBalances}
                  disabled={balanceLoading}
                >
                  <RefreshCw size={15} className={balanceLoading ? 'spinning' : ''} />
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
                        <th scope="col">Paid</th>
                        <th scope="col">Share</th>
                        <th scope="col">Net balance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {balances.map((balance) => (
                        <tr key={balance.userId}>
                          <th scope="row">{balance.fullName}</th>
                          <td>{formatCurrency(balance.totalPaid)}</td>
                          <td>{formatCurrency(balance.totalShare)}</td>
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

            <section className="expense-create-section" aria-labelledby="create-expense-title">
              <div className="expense-section-heading">
                <div>
                  <p className="eyebrow">Paid by you</p>
                  <h3 id="create-expense-title">Add an expense</h3>
                </div>
              </div>
              {members.length === 0 ? (
                <p className="expense-loading">Add trip members before creating a split expense.</p>
              ) : (
                <form onSubmit={submitExpense}>
                  <div className="expense-form-grid">
                    <label className="field">
                      <span>Title</span>
                      <input name="title" value={form.title} onChange={updateForm} maxLength={150} required />
                    </label>
                    <label className="field">
                      <span>Category</span>
                      <select name="category" value={form.category} onChange={updateForm} required>
                        {categories.map((category) => (
                          <option key={category} value={category}>
                            {category.charAt(0) + category.slice(1).toLowerCase().replace('_', ' ')}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field">
                      <span>Amount (INR)</span>
                      <input
                        name="amount"
                        type="number"
                        min="0.01"
                        max="9999999999.99"
                        step="0.01"
                        value={form.amount}
                        onChange={updateForm}
                        required
                      />
                    </label>
                    <label className="field">
                      <span>Date</span>
                      <input
                        name="expenseDate"
                        type="date"
                        value={form.expenseDate}
                        onChange={updateForm}
                        required
                      />
                    </label>
                  </div>

                  <label className="field">
                    <span>Description (optional)</span>
                    <textarea
                      name="description"
                      value={form.description}
                      onChange={updateForm}
                      maxLength={1000}
                      rows={2}
                    />
                  </label>

                  <fieldset className="expense-splits">
                    <legend>Split between members</legend>
                    {members.map((member) => {
                      const userId = member.userId
                      const selected = selectedMemberIds.includes(userId)
                      return (
                        <div className="expense-split-row" key={userId}>
                          <label>
                            <input
                              type="checkbox"
                              checked={selected}
                              onChange={() => toggleMember(userId)}
                            />
                            <span>{member.fullName}</span>
                          </label>
                          {selected && (
                            <label className="split-share-input">
                              <span className="visually-hidden">Share amount for {member.fullName}</span>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={shares[userId] ?? ''}
                                onChange={(event) => {
                                  setShares((current) => ({ ...current, [userId]: event.target.value }))
                                  setSuccess('')
                                }}
                                required
                              />
                            </label>
                          )}
                        </div>
                      )
                    })}
                    <p className="expense-split-hint">
                      Shares are divided equally by default; adjust them if needed. Their total must equal the expense amount.
                    </p>
                  </fieldset>

                  <div className="modal-actions">
                    <button type="submit" className="primary-button" disabled={submitting || balanceLoading}>
                      <Plus size={16} /> {submitting ? 'Saving…' : 'Add expense'}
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
