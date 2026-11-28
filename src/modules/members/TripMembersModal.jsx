import { useEffect, useState } from 'react'
import { UserPlus, Users, X } from 'lucide-react'
import { apiRequest } from '../api/api'

function formatJoinedDate(date) {
  if (!date) return ''
  const parsedDate = new Date(date)
  if (Number.isNaN(parsedDate.getTime())) return ''
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsedDate)
}

export default function TripMembersModal({ trip, onClose, onInvite }) {
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    apiRequest(`/api/trips/${trip.id}/members`)
      .then((data) => {
        if (!Array.isArray(data)) {
          throw new Error('The server returned an invalid trip members response.')
        }
        if (active) setMembers(data)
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

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="trip-modal members-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="trip-members-title"
      >
        <div className="modal-header">
          <div>
            <p className="eyebrow">Travel crew</p>
            <h2 id="trip-members-title">{trip.title} members</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close members">
            <X size={20} />
          </button>
        </div>

        {error && <p className="expense-error" role="alert">{error}</p>}
        {loading ? (
          <p className="expense-loading" role="status">Loading trip members…</p>
        ) : members.length === 0 ? (
          <div className="members-empty">
            <Users size={24} />
            <p>No members found for this trip.</p>
          </div>
        ) : (
          <ul className="trip-members-list">
            {members.map((member) => (
              <li key={member.userId}>
                <span className="member-avatar" aria-hidden="true">
                  {member.fullName?.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()}
                </span>
                <span className="member-details">
                  <strong>{member.fullName}</strong>
                  <span>{member.email}</span>
                </span>
                <span className="member-role">{member.role?.toLowerCase()}</span>
                {formatJoinedDate(member.joinedAt) && (
                  <time dateTime={member.joinedAt}>{formatJoinedDate(member.joinedAt)}</time>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onClose}>Close</button>
          <button type="button" className="primary-button" onClick={onInvite}>
            <UserPlus size={16} /> Invite member
          </button>
        </div>
      </section>
    </div>
  )
}
