import { useEffect, useState } from 'react'
import { CalendarDays, Clock3, MapPin, Pencil, Plus, Trash2, X } from 'lucide-react'
import {
  createItineraryActivity,
  createTripItinerary,
  deleteItineraryActivity,
  deleteTripItinerary,
  getItineraryActivities,
  getTripItinerary,
  getTripItineraries,
  updateItineraryActivity,
  updateTripItinerary,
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
  const [editingItineraryId, setEditingItineraryId] = useState(null)
  const [editingActivityId, setEditingActivityId] = useState(null)
  const [loadingItineraryId, setLoadingItineraryId] = useState(null)
  const [deletingItineraryId, setDeletingItineraryId] = useState(null)
  const [deletingActivityId, setDeletingActivityId] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [itineraryForm, setItineraryForm] = useState({ date: '', note: '' })
  const [itineraryEditForm, setItineraryEditForm] = useState({ date: '', note: '' })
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

  const openItineraryEditor = async (itinerary) => {
    setError('')
    setSuccess('')
    setLoadingItineraryId(itinerary.id)
    try {
      const details = await getTripItinerary(trip.id, itinerary.id)
      if (String(details?.id) !== String(itinerary.id) || String(details?.tripId) !== String(trip.id)) {
        throw new Error('The server returned an invalid itinerary response.')
      }
      setItineraryEditForm({ date: details.date, note: details.notes || '' })
      setEditingItineraryId(itinerary.id)
      setActiveItineraryId(null)
      setEditingActivityId(null)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoadingItineraryId(null)
    }
  }

  const submitItineraryUpdate = async (event, itinerary) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    setCreatingItinerary(true)
    try {
      const updatedItinerary = await updateTripItinerary(trip.id, itinerary.id, {
        date: itineraryEditForm.date,
        note: itineraryEditForm.note.trim() || null,
      })
      if (
        String(updatedItinerary?.id) !== String(itinerary.id)
        || String(updatedItinerary?.tripId) !== String(trip.id)
      ) {
        throw new Error('The server returned an invalid itinerary response.')
      }
      setItineraries((current) => current.map((day) => (
        day.id === itinerary.id
          ? { ...day, date: updatedItinerary.date, notes: updatedItinerary.notes }
          : day
      )).sort((first, second) => first.date.localeCompare(second.date)))
      setEditingItineraryId(null)
      setSuccess('Itinerary day updated.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setCreatingItinerary(false)
    }
  }

  const removeItinerary = async (itinerary) => {
    if (!window.confirm(`Delete the itinerary for ${formatDate(itinerary.date)} and all of its activities?`)) {
      return
    }
    setError('')
    setSuccess('')
    setDeletingItineraryId(itinerary.id)
    try {
      await deleteTripItinerary(trip.id, itinerary.id)
      setItineraries((current) => current.filter((day) => day.id !== itinerary.id))
      if (editingItineraryId === itinerary.id) setEditingItineraryId(null)
      if (activeItineraryId === itinerary.id) {
        setActiveItineraryId(null)
        setEditingActivityId(null)
        setActivityForm(emptyActivity)
      }
      setSuccess('Itinerary day deleted.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setDeletingItineraryId(null)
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
      const activityRequest = {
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
      }
      const activity = editingActivityId === null
        ? await createItineraryActivity(trip.id, itinerary.id, activityRequest)
        : await updateItineraryActivity(trip.id, itinerary.id, editingActivityId, activityRequest)
      if (!activity?.id || activity.title !== activityForm.title.trim()) {
        throw new Error('The server returned an invalid activity response.')
      }
      setItineraries((current) => current.map((day) => (
        day.id === itinerary.id
          ? {
            ...day,
            activities: (editingActivityId === null
              ? [...day.activities, activity]
              : day.activities.map((currentActivity) => (
                currentActivity.id === editingActivityId ? activity : currentActivity
              ))).sort(
              (first, second) => (first.displayOrder ?? 0) - (second.displayOrder ?? 0),
            ),
          }
          : day
      )))
      setActiveItineraryId(null)
      setEditingActivityId(null)
      setActivityForm(emptyActivity)
      setSuccess(editingActivityId === null
        ? `Activity added to ${formatDate(itinerary.date)}.`
        : `Activity updated for ${formatDate(itinerary.date)}.`)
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
    setEditingActivityId(null)
    setEditingItineraryId(null)
    setActiveItineraryId(itinerary.id)
  }

  const openActivityEditor = (itinerary, activity) => {
    setError('')
    setSuccess('')
    setActivityForm({
      title: activity.title,
      description: activity.description || '',
      location: activity.location || '',
      startTime: activity.startTime?.slice(0, 5) || '',
      endTime: activity.endTime?.slice(0, 5) || '',
      estimatedCost: activity.estimatedCost == null ? '' : String(activity.estimatedCost),
      displayOrder: String(activity.displayOrder ?? 0),
    })
    setEditingActivityId(activity.id)
    setEditingItineraryId(null)
    setActiveItineraryId(itinerary.id)
  }

  const removeActivity = async (itinerary, activity) => {
    if (!window.confirm(`Delete "${activity.title}" from this itinerary?`)) return
    setError('')
    setSuccess('')
    setDeletingActivityId(activity.id)
    try {
      await deleteItineraryActivity(trip.id, itinerary.id, activity.id)
      setItineraries((current) => current.map((day) => (
        day.id === itinerary.id
          ? { ...day, activities: day.activities.filter((item) => item.id !== activity.id) }
          : day
      )))
      if (editingActivityId === activity.id) {
        setActiveItineraryId(null)
        setEditingActivityId(null)
      }
      setSuccess('Activity deleted.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setDeletingActivityId(null)
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget
        && !creatingItinerary && !creatingActivity
        && deletingItineraryId === null && deletingActivityId === null
        && onClose()}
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
            disabled={creatingItinerary || creatingActivity || deletingItineraryId !== null || deletingActivityId !== null}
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
                  <div className="itinerary-day-actions">
                    <button
                      type="button"
                      className="itinerary-action-button"
                      onClick={() => openItineraryEditor(itinerary)}
                      disabled={loadingItineraryId !== null || creatingItinerary || creatingActivity || deletingItineraryId !== null || deletingActivityId !== null}
                      aria-label={`Edit itinerary for ${formatDate(itinerary.date)}`}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="itinerary-action-button delete"
                      onClick={() => removeItinerary(itinerary)}
                      disabled={loadingItineraryId !== null || creatingItinerary || creatingActivity || deletingItineraryId !== null || deletingActivityId !== null}
                      aria-label={`Delete itinerary for ${formatDate(itinerary.date)}`}
                    >
                      <Trash2 size={15} />
                    </button>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => openActivityForm(itinerary)}
                      disabled={creatingActivity || deletingItineraryId !== null || deletingActivityId !== null}
                    >
                      <Plus size={15} /> Add activity
                    </button>
                  </div>
                </div>

                {editingItineraryId === itinerary.id && (
                  <form
                    className="itinerary-edit-form"
                    onSubmit={(event) => submitItineraryUpdate(event, itinerary)}
                  >
                    <label className="field">
                      <span>Date</span>
                      <input
                        type="date"
                        value={itineraryEditForm.date}
                        onChange={(event) => setItineraryEditForm((current) => ({ ...current, date: event.target.value }))}
                        required
                      />
                    </label>
                    <label className="field">
                      <span>Notes (optional)</span>
                      <input
                        value={itineraryEditForm.note}
                        onChange={(event) => setItineraryEditForm((current) => ({ ...current, note: event.target.value }))}
                        maxLength={1000}
                      />
                    </label>
                    <div className="modal-actions">
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => setEditingItineraryId(null)}
                        disabled={creatingItinerary}
                      >
                        Cancel
                      </button>
                      <button type="submit" className="primary-button" disabled={creatingItinerary}>
                        {creatingItinerary ? 'Saving…' : 'Save day'}
                      </button>
                    </div>
                  </form>
                )}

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
                        <div className="itinerary-activity-actions">
                          <button
                            type="button"
                            className="itinerary-action-button"
                            onClick={() => openActivityEditor(itinerary, activity)}
                            disabled={creatingActivity || deletingItineraryId !== null || deletingActivityId !== null}
                            aria-label={`Edit ${activity.title}`}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="itinerary-action-button delete"
                            onClick={() => removeActivity(itinerary, activity)}
                            disabled={creatingActivity || deletingItineraryId !== null || deletingActivityId !== null}
                            aria-label={`Delete ${activity.title}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}

                {activeItineraryId === itinerary.id && (
                  <form className="itinerary-activity-form" onSubmit={(event) => submitActivity(event, itinerary)}>
                    <div className="expense-section-heading">
                      <div>
                        <p className="eyebrow">Plan this day</p>
                        <h3>{editingActivityId === null ? 'New activity' : 'Edit activity'}</h3>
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
                        disabled={creatingActivity || deletingActivityId !== null}
                      >
                        Cancel
                      </button>
                      <button type="submit" className="primary-button" disabled={creatingActivity}>
                        {creatingActivity
                          ? 'Saving…'
                          : editingActivityId === null
                            ? <><Plus size={16} /> Add activity</>
                            : 'Save activity'}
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
