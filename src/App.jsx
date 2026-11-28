import { useState } from 'react'
import './App.css'
import AuthScreen from './modules/auth/AuthScreen'
import Dashboard from './modules/dashboard/Dashboard'
import { clearSession, getToken } from './modules/api/api'
import InvitationLanding from './modules/invitation/InvitationLanding'

function readInvitationLink() {
  if (window.location.pathname !== '/invitations/accept') return null

  const search = new URLSearchParams(window.location.search)
  const tripId = search.get('tripId')
  const token = search.get('token')
  if (!tripId || !/^\d+$/.test(tripId) || !token) {
    return { invalid: true }
  }
  return { tripId, token, invalid: false }
}

function App() {
  const [authenticated, setAuthenticated] = useState(Boolean(getToken()))
  const [invitationLink, setInvitationLink] = useState(readInvitationLink)

  const returnToDashboard = () => {
    window.history.replaceState({}, '', '/')
    setInvitationLink(null)
  }

  if (invitationLink) {
    if (invitationLink.invalid) {
      return (
        <main className="invitation-page">
          <section className="invitation-card">
            <p className="eyebrow">TripSync invitation</p>
            <h1>Invalid invitation link</h1>
            <p className="invitation-page-description">This link is missing its invitation details.</p>
            <button type="button" className="primary-button" onClick={returnToDashboard}>
              Go to TripSync
            </button>
          </section>
        </main>
      )
    }

    return authenticated
      ? (
        <InvitationLanding
          tripId={invitationLink.tripId}
          token={invitationLink.token}
          onComplete={returnToDashboard}
          onSignOut={() => {
            clearSession()
            setAuthenticated(false)
          }}
        />
      )
      : (
        <AuthScreen
          onAuthenticated={() => setAuthenticated(true)}
          invitationNotice="Sign in or create an account with the email address that received this invitation."
        />
      )
  }

  return authenticated
    ? <Dashboard onLogout={() => setAuthenticated(false)} />
    : <AuthScreen onAuthenticated={() => setAuthenticated(true)} />
}

export default App
