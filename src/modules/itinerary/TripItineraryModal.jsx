import { useEffect, useState } from 'react'
import { CalendarDays, Clock3, MapPin, Plus, X } from 'lucide-react'
import {
  createItineraryActivity,
  createTripItinerary,
  getItineraryActivities,
  getTripItineraries,
} from './itineraryApi'

const emptyActivity = {
  title: '',
  description: '',
  location: '',
  startTime: '',
  endTime: '',
  estimatedCost: '',
  displayOrder: '',
}

function formatDate(date) {
  if (!date) return 'Date not set'
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(`${date}T12:00:00`))
}

function formatCost(cost) {
  if (cost == null) return ''
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'INR',
  }).format(Number(cost) || 0)
}

export default function TripItineraryModal({ trip, onClose }) {
  const [itineraries, setItineraries] = useState([])
  const [loading, setLoading] = useState(true)
  const [creatingItinerary, setCreatingItinerary] = useState(false)
  const [creatingActivity, setCreatingActivity] = useState(false)
  const [activeItineraryId, setActiveItineraryId] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [itineraryForm, setItineraryForm] = useState({ date: '', note: '' })
  const [activityForm, setActivityForm] = useState(emptyActivity)

  useEffect(() => {
    let active = true
    const loadItineraries = async () => {
      try {
        const data = await getTripItineraries(trip.id)
        if (!Array.isArray(data)) {
          throw new Error('The server returned an invalid itinerary response.')
        }
        const daysWithActivities = await Promise.all(data.map(async (itinerary) => {
          const activities = await getItineraryActivities(trip.id, itinerary.id)
          if (!Array.isArray(activities)) {
            throw new Error('The server returned an invalid activities response.')
          }
          return { ...itinerary, activities }
        }))
        if (active) setItineraries(daysWithActivities)
      } catch (requestError) {
        if (active) setError(requestError.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadItineraries()
    return () => {
      active = false
    }
  }, [trip.id])

  const submitItinerary = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    setCreatingItinerary(true)
    try {
      const itinerary = await createTripItinerary(trip.id, {
        date: itineraryForm.date,
        note: itineraryForm.note.trim() || null,
      })
      if (String(itinerary?.tripId) !== String(trip.id) || !itinerary.id) {
        throw new Error('The server returned an invalid itinerary response.')
      }
      setItineraries((current) => [...current, {
        ...itinerary,
        activities: Array.isArray(itinerary.activities) ? itinerary.activities : [],
      }].sort((first, second) => first.date.localeCompare(second.date)))
      setItineraryForm({ date: '', note: '' })
      setSuccess('Itinerary day added.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setCreatingItinerary(false)
    }
  }

  const submitActivity = async (event, itinerary) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    if (activityForm.endTime <= activityForm.startTime) {
      setError('End time must be later than start time.')
      return
    }

    setCreatingActivity(true)
    try {
      const activity = await createItineraryActivity(trip.id, itinerary.id, {
        title: activityForm.title.trim(),
        description: activityForm.description.trim() || null,
        location: activityForm.location.trim() || null,
        startTime: activityForm.startTime,
        endTime: activityForm.endTime,
        estimatedCost: activityForm.estimatedCost === ''
          ? null
          : Number(activityForm.estimatedCost),
        displayOrder: activityForm.displayOrder === ''
          ? itinerary.activities.length
          : Number(activityForm.displayOrder),
      })
      if (!activity?.id || activity.title !== activityForm.title.trim()) {
        throw new Error('The server returned an invalid activity response.')
      }
      setItineraries((current) => current.map((day) => (
        day.id === itinerary.id
          ? {
            ...day,
            activities: [...day.activities, activity].sort(
              (first, second) => (first.displayOrder ?? 0) - (second.displayOrder ?? 0),
            ),
          }
          : day
      )))
      setActiveItineraryId(null)
      setActivityForm(emptyActivity)
      setSuccess(`Activity added to ${formatDate(itinerary.date)}.`)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setCreatingActivity(false)
    }
  }

  const openActivityForm = (itinerary) => {
    setError('')
    setSuccess('')
    setActivityForm({ ...emptyActivity, displayOrder: String(itinerary.activities.length) })
    setActiveItineraryId(itinerary.id)
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget
        && !creatingItinerary && !creatingActivity && onClose()}
    >
      <section
        className="trip-modal itinerary-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="trip-itinerary-title"
      >
        <div className="modal-header">
          <div>
            <p className="eyebrow">Plan the details</p>
            <h2 id="trip-itinerary-title">{trip.title} itinerary</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close itinerary"
            disabled={creatingItinerary || creatingActivity}
          >
            <X size={20} />
          </button>
        </div>

        {error && <p className="expense-error" role="alert">{error}</p>}
        {success && <p className="expense-success" role="status">{success}</p>}

        <section className="itinerary-create-section" aria-labelledby="add-itinerary-title">
          <div className="expense-section-heading">
            <div>
              <p className="eyebrow">Build your plan</p>
              <h3 id="add-itinerary-title">Add a day</h3>
            </div>
          </div>
          <form onSubmit={submitItinerary}>
            <div className="itinerary-day-form">
              <label className="field">
                <span>Date</span>
                <input
                  type="date"
                  value={itineraryForm.date}
                  onChange={(event) => setItineraryForm((current) => ({ ...current, date: event.target.value }))}
                  required
                />
              </label>
              <label className="field">
                <span>Notes (optional)</span>
                <input
                  value={itineraryForm.note}
                  onChange={(event) => setItineraryForm((current) => ({ ...current, note: event.target.value }))}
                  maxLength={1000}
                  placeholder="Ideas or reminders for the day"
                />
              </label>
              <button type="submit" className="primary-button" disabled={creatingItinerary}>
                <Plus size={16} /> {creatingItinerary ? 'Adding…' : 'Add day'}
              </button>
            </div>
          </form>
        </section>

        <section className="itinerary-days" aria-label="Trip itinerary days">
          {loading ? (
            <p className="expense-loading" role="status">Loading itinerary…</p>
          ) : itineraries.length === 0 ? (
            <p className="expense-loading">No itinerary days yet. Add a day to start planning.</p>
          ) : (
            itineraries.map((itinerary) => (
              <article className="itinerary-day" key={itinerary.id}>
                <div className="itinerary-day-heading">
                  <div>
                    <p className="eyebrow"><CalendarDays size={13} /> Trip day</p>
                    <h3>{formatDate(itinerary.date)}</h3>
                    {itinerary.notes && <p className="itinerary-day-note">{itinerary.notes}</p>}
                  </div>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => openActivityForm(itinerary)}
                    disabled={creatingActivity}
                  >
                    <Plus size={15} /> Add activity
                  </button>
                </div>

                {itinerary.activities.length === 0 ? (
                  <p className="expense-loading">No activities planned for this day.</p>
                ) : (
                  <ol className="itinerary-activities">
                    {itinerary.activities.map((activity) => (
                      <li key={activity.id} className="itinerary-activity">
                        <div className="itinerary-activity-time">
                          <Clock3 size={14} />
                          <span>{activity.startTime?.slice(0, 5)} – {activity.endTime?.slice(0, 5)}</span>
                        </div>
                        <div className="itinerary-activity-copy">
                          <h4>{activity.title}</h4>
                          {activity.location && <p className="itinerary-location"><MapPin size={13} /> {activity.location}</p>}
                          {activity.description && <p>{activity.description}</p>}
                        </div>
                        {activity.estimatedCost != null && (
                          <span className="itinerary-cost">{formatCost(activity.estimatedCost)}</span>
                        )}
                      </li>
                    ))}
                  </ol>
                )}

                {activeItineraryId === itinerary.id && (
                  <form className="itinerary-activity-form" onSubmit={(event) => submitActivity(event, itinerary)}>
                    <div className="expense-section-heading">
                      <div>
                        <p className="eyebrow">Plan this day</p>
                        <h3>New activity</h3>
                      </div>
                    </div>
                    <label className="field">
                      <span>Title</span>
                      <input
                        value={activityForm.title}
                        onChange={(event) => setActivityForm((current) => ({ ...current, title: event.target.value }))}
                        maxLength={150}
                        required
                      />
                    </label>
                    <div className="itinerary-activity-fields">
                      <label className="field">
                        <span>Start time</span>
                        <input
                          type="time"
                          value={activityForm.startTime}
                          onChange={(event) => setActivityForm((current) => ({ ...current, startTime: event.target.value }))}
                          required
                        />
                      </label>
                      <label className="field">
                        <span>End time</span>
                        <input
                          type="time"
                          value={activityForm.endTime}
                          onChange={(event) => setActivityForm((current) => ({ ...current, endTime: event.target.value }))}
                          required
                        />
                      </label>
                      <label className="field">
                        <span>Estimated cost (INR)</span>
                        <input
                          type="number"
                          min="0"
                          max="9999999999.99"
                          step="0.01"
                          value={activityForm.estimatedCost}
                          onChange={(event) => setActivityForm((current) => ({ ...current, estimatedCost: event.target.value }))}
                        />
                      </label>
                      <label className="field">
                        <span>Display order</span>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={activityForm.displayOrder}
                          onChange={(event) => setActivityForm((current) => ({ ...current, displayOrder: event.target.value }))}
                        />
                      </label>
                    </div>
                    <label className="field">
                      <span>Location (optional)</span>
                      <input
                        value={activityForm.location}
                        onChange={(event) => setActivityForm((current) => ({ ...current, location: event.target.value }))}
                        maxLength={200}
                      />
                    </label>
                    <label className="field">
                      <span>Description (optional)</span>
                      <textarea
                        value={activityForm.description}
                        onChange={(event) => setActivityForm((current) => ({ ...current, description: event.target.value }))}
                        maxLength={1000}
                        rows={2}
                      />
                    </label>
                    <div className="modal-actions">
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => setActiveItineraryId(null)}
                        disabled={creatingActivity}
                      >
                        Cancel
                      </button>
                      <button type="submit" className="primary-button" disabled={creatingActivity}>
                        <Plus size={16} /> {creatingActivity ? 'Saving…' : 'Add activity'}
                      </button>
                    </div>
                  </form>
                )}
              </article>
            ))
          )}
        </section>
      </section>
    </div>
  )
}
