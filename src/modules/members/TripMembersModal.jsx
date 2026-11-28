import { useEffect, useState } from 'react'
import { Trash2, UserPlus, Users, X } from 'lucide-react'
import { getTripMembers, removeTripMember, updateTripMemberRole } from './memberApi'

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
  const [savingMemberId, setSavingMemberId] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const currentUser = JSON.parse(localStorage.getItem('tripsync_user') || '{}')

  useEffect(() => {
    let active = true
    getTripMembers(trip.id)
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

  const currentMember = members.find((member) => (
    member.email?.toLowerCase() === currentUser.email?.toLowerCase()
  ))
  const canManageMembers = currentMember?.role === 'OWNER'

  const changeRole = async (member, role) => {
    setSavingMemberId(member.userId)
    setError('')
    setSuccess('')
    try {
      const updatedMember = await updateTripMemberRole(trip.id, member.userId, role)
      if (String(updatedMember?.userId) !== String(member.userId) || updatedMember.role !== role) {
        throw new Error('The server returned an invalid member response.')
      }
      setMembers((current) => current.map((item) => (
        item.userId === member.userId ? updatedMember : item
      )))
      setSuccess(`${member.fullName}'s role was updated.`)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSavingMemberId(null)
    }
  }

  const removeMember = async (member) => {
    if (!window.confirm(`Remove ${member.fullName} from "${trip.title}"?`)) return
    setSavingMemberId(member.userId)
    setError('')
    setSuccess('')
    try {
      await removeTripMember(trip.id, member.userId)
      setMembers((current) => current.filter((item) => item.userId !== member.userId))
      setSuccess(`${member.fullName} was removed from the trip.`)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSavingMemberId(null)
    }
  }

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
        {success && <p className="expense-success" role="status">{success}</p>}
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
                {canManageMembers && member.role !== 'OWNER' ? (
                  <select
                    className="member-role-select"
                    value={member.role}
                    onChange={(event) => changeRole(member, event.target.value)}
                    disabled={savingMemberId !== null}
                    aria-label={`Role for ${member.fullName}`}
                  >
                    <option value="EDITOR">Editor</option>
                    <option value="VIEWER">Viewer</option>
                  </select>
                ) : (
                  <span className="member-role">{member.role?.toLowerCase()}</span>
                )}
                {formatJoinedDate(member.joinedAt) && (
                  <time dateTime={member.joinedAt}>{formatJoinedDate(member.joinedAt)}</time>
                )}
                {canManageMembers && member.role !== 'OWNER' && (
                  <button
                    type="button"
                    className="member-remove-button"
                    onClick={() => removeMember(member)}
                    disabled={savingMemberId !== null}
                    aria-label={`Remove ${member.fullName}`}
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onClose}>Close</button>
          {canManageMembers && (
            <button type="button" className="primary-button" onClick={onInvite}>
              <UserPlus size={16} /> Invite member
            </button>
          )}
        </div>
      </section>
    </div>
  )
}
