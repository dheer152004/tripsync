import { useState } from 'react'
import { ArrowLeft, Check, X } from 'lucide-react'
import { respondToTripInvitation } from './invitationApi'

export default function InvitationLanding({ tripId, token, onComplete, onSignOut }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [response, setResponse] = useState(null)

  const respond = async (action) => {
    setLoading(true)
    setError('')
    try {
      const result = await respondToTripInvitation(tripId, token, action)
      const expectedStatus = action === 'accept' ? 'ACCEPTED' : 'REJECTED'
      if (
        String(result?.tripId) !== String(tripId)
        || result?.status !== expectedStatus
        || !result?.inviteeEmail
        || !result?.proposedRole
      ) {
        throw new Error('The server returned an invalid invitation response.')
      }
      setResponse(result)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  const statusText = response?.status === 'ACCEPTED'
    ? 'You joined the trip.'
    : response?.status === 'REJECTED'
      ? 'You declined the trip invitation.'
      : 'Your invitation has been processed.'

  return (
    <main className="invitation-page">
      <section className="invitation-card">
        <p className="eyebrow">TripSync invitation</p>
        {response ? (
          <>
            <h1>{statusText}</h1>
            <p className="invitation-page-description">
              Invitation for <strong>{response.inviteeEmail}</strong> · {response.proposedRole.toLowerCase()}
            </p>
            <button type="button" className="primary-button" onClick={onComplete}>
              Go to TripSync
            </button>
          </>
        ) : (
          <>
            <h1>You’re invited</h1>
            <p className="invitation-page-description">
              Sign in using the invited email address to accept or decline this trip invitation.
            </p>
            {error && <p className="invitation-error" role="alert">{error}</p>}
            <div className="invitation-response-actions">
              <button
                type="button"
                className="primary-button"
                onClick={() => respond('accept')}
                disabled={loading}
              >
                <Check size={17} /> {loading ? 'Please wait…' : 'Accept invitation'}
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() => respond('reject')}
                disabled={loading}
              >
                <X size={17} /> Decline
              </button>
            </div>
            <button type="button" className="invitation-signout" onClick={onSignOut}>
              <ArrowLeft size={15} /> Sign in with another account
            </button>
          </>
        )}
      </section>
    </main>
  )
}
