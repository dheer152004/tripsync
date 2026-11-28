import { useEffect, useState } from 'react'
import { CalendarDays, MapPin, Pencil, X } from 'lucide-react'
import { getTrip, updateTrip } from './tripApi'

const emptyForm = {
  title: '',
  description: '',
  destination: '',
  startDate: '',
  endDate: '',
}

function getTripForm(trip) {
  return {
    title: trip.title || '',
    description: trip.description || '',
    destination: trip.destination || '',
    startDate: trip.startDate || '',
    endDate: trip.endDate || '',
  }
}

function formatDate(date) {
  if (!date) return 'Not set'
  return new Intl.DateTimeFormat(undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(`${date}T12:00:00`))
}

export default function TripDetailsModal({ trip, onClose, onUpdated }) {
  const [details, setDetails] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true
    getTrip(trip.id)
      .then((data) => {
        if (String(data?.id) !== String(trip.id)) {
          throw new Error('The server returned an invalid trip response.')
        }
        if (active) {
          setDetails(data)
          setForm(getTripForm(data))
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

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const updatedTrip = await updateTrip(trip.id, form)
      if (String(updatedTrip?.id) !== String(trip.id)) {
        throw new Error('The server returned an invalid trip response.')
      }
      setDetails(updatedTrip)
      setForm(getTripForm(updatedTrip))
      onUpdated(updatedTrip)
      setEditing(false)
      setSuccess('Trip details updated.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && !saving && onClose()}
    >
      <section
        className="trip-modal trip-details-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="trip-details-title"
      >
        <div className="modal-header">
          <div>
            <p className="eyebrow">Trip details</p>
            <h2 id="trip-details-title">{details?.title || trip.title}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close trip details" disabled={saving}>
            <X size={20} />
          </button>
        </div>

        {error && <p className="expense-error" role="alert">{error}</p>}
        {success && <p className="expense-success" role="status">{success}</p>}
        {loading ? (
          <p className="expense-loading" role="status">Loading trip details…</p>
        ) : details && (
          editing ? (
            <form onSubmit={submit}>
              <label className="field">
                <span>Trip name</span>
                <input
                  value={form.title}
                  onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                  maxLength={150}
                  required
                />
              </label>
              <label className="field">
                <span>Destination</span>
                <input
                  value={form.destination}
                  onChange={(event) => setForm((current) => ({ ...current, destination: event.target.value }))}
                  maxLength={200}
                  required
                />
              </label>
              <div className="date-grid">
                <label className="field">
                  <span>Start date</span>
                  <input
                    type="date"
                    value={form.startDate}
                    onChange={(event) => setForm((current) => ({ ...current, startDate: event.target.value }))}
                    required
                  />
                </label>
                <label className="field">
                  <span>End date</span>
                  <input
                    type="date"
                    value={form.endDate}
                    onChange={(event) => setForm((current) => ({ ...current, endDate: event.target.value }))}
                    required
                  />
                </label>
              </div>
              <label className="field">
                <span>Description (optional)</span>
                <textarea
                  value={form.description}
                  onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                  maxLength={1000}
                  rows={3}
                />
              </label>
              <div className="modal-actions">
                <button type="button" className="secondary-button" onClick={() => setEditing(false)} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className="primary-button" disabled={saving}>
                  {saving ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </form>
          ) : (
            <div className="trip-details-content">
              <div className="trip-details-destination"><MapPin size={17} /> {details.destination}</div>
              <p className="trip-details-dates">
                <CalendarDays size={16} /> {formatDate(details.startDate)} – {formatDate(details.endDate)}
              </p>
              <p className="trip-details-description">{details.description || 'No trip description added.'}</p>
              <p className="trip-details-owner">Organized by {details.ownerName}</p>
              <div className="modal-actions">
                <button type="button" className="secondary-button" onClick={onClose}>Close</button>
                <button type="button" className="primary-button" onClick={() => setEditing(true)}>
                  <Pencil size={16} /> Edit trip
                </button>
              </div>
            </div>
          )
        )}
      </section>
    </div>
  )
}
