import { useState } from 'react'
import { X } from 'lucide-react'
import { inviteTripMember } from './invitationApi'

function formatExpiry(date) {
  const parsedDate = new Date(date)
  if (Number.isNaN(parsedDate.getTime())) return ''
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsedDate)
}

export default function InviteMemberModal({ trip, onClose }) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('VIEWER')
  const [invitation, setInvitation] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const invitationExpiry = invitation ? formatExpiry(invitation.expiresAt) : ''

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setInvitation(null)
    setLoading(true)
    try {
      const response = await inviteTripMember(trip.id, { email, role })
      if (String(response?.tripId) !== String(trip.id) || response?.status !== 'PENDING') {
        throw new Error('The server returned an invalid invitation response.')
      }
      setInvitation(response)
      setEmail('')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && !loading && onClose()}
    >
      <section
        className="trip-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="invite-member-title"
      >
        <div className="modal-header">
          <div>
            <p className="eyebrow">Grow your travel crew</p>
            <h2 id="invite-member-title">Invite to {trip.title}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close invite">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={submit}>
          <label className="field">
            <span>Email address</span>
            <input
              type="email"
              name="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              maxLength={150}
              placeholder="friend@example.com"
              autoComplete="email"
              required
            />
          </label>
          <label className="field">
            <span>Trip role</span>
            <select value={role} onChange={(event) => setRole(event.target.value)}>
              <option value="VIEWER">Viewer</option>
              <option value="EDITOR">Editor</option>
            </select>
          </label>
          <p className="invitation-note">
            Owners can invite editors or viewers. The invitation expires after 48 hours.
          </p>
          {error && <p className="invitation-error" role="alert">{error}</p>}
          {invitation && (
            <p className="invitation-success" role="status">
              Invitation sent to {invitation.inviteeEmail}.
              {invitationExpiry && ` Expires ${invitationExpiry}.`}
            </p>
          )}
          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={onClose} disabled={loading}>
              Close
            </button>
            <button type="submit" className="primary-button" disabled={loading}>
              {loading ? 'Sending…' : 'Send invitation'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
