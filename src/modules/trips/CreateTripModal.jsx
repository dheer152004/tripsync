import { useState } from 'react'
import { CalendarDays, MapPin, X } from 'lucide-react'
import { apiRequest } from '../api/api'

export default function CreateTripModal({ onClose, onCreated }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    title: '',
    destination: '',
    startDate: '',
    endDate: '',
    description: '',
  })

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const submit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const trip = await apiRequest('/api/trips', {
        method: 'POST',
        body: JSON.stringify(form),
      })
      onCreated(trip)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="trip-modal" role="dialog" aria-modal="true" aria-labelledby="new-trip-title">
        <div className="modal-header">
          <div>
            <p className="eyebrow">New adventure</p>
            <h2 id="new-trip-title">Create a trip</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        <form onSubmit={submit}>
          <label className="field">
            <span>Trip name</span>
            <input name="title" value={form.title} onChange={updateField} placeholder="Summer in Bali" required />
          </label>
          <label className="field">
            <span>Destination</span>
            <div className="input-wrap plain"><MapPin size={18} /><input name="destination" value={form.destination} onChange={updateField} placeholder="Bali, Indonesia" required /></div>
          </label>
          <div className="date-grid">
            <label className="field">
              <span>Start date</span>
              <div className="input-wrap plain"><CalendarDays size={18} /><input name="startDate" type="date" value={form.startDate} onChange={updateField} required /></div>
            </label>
            <label className="field">
              <span>End date</span>
              <div className="input-wrap plain"><CalendarDays size={18} /><input name="endDate" type="date" value={form.endDate} onChange={updateField} required /></div>
            </label>
          </div>
          <label className="field">
            <span>Description</span>
            <textarea name="description" value={form.description} onChange={updateField} placeholder="What will you explore?" rows={3} />
          </label>
          {error && <div className="auth-message">{error}</div>}
          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
            <button type="submit" className="primary-button" disabled={loading}>{loading ? 'Creating...' : 'Create trip'}</button>
          </div>
        </form>
      </section>
    </div>
  )
}
