import { useEffect, useState } from 'react'
import {
  Bell,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  LayoutDashboard,
  Luggage,
  Map,
  Plus,
  ReceiptText,
  Settings,
  Users,
  WalletCards,
} from 'lucide-react'
import { apiRequest, clearSession } from '../api/api'
import CreateTripModal from '../trips/CreateTripModal'

const tripColors = ['sage', 'peach', 'blue', 'lilac']

export default function Dashboard({ onLogout }) {
  const [trips, setTrips] = useState([])
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [activeNav, setActiveNav] = useState('Overview')
  const storedUser = JSON.parse(localStorage.getItem('tripsync_user') || '{}')
  const displayName = storedUser.fullName || storedUser.email?.split('@')[0] || 'Traveler'
  const initials = displayName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()

  useEffect(() => {
    Promise.all([
      apiRequest('/api/trips'),
      apiRequest('/api/notifications').catch(() => []),
    ]).then(([tripData, notificationData]) => {
      setTrips(Array.isArray(tripData) ? tripData : [])
      setNotifications(Array.isArray(notificationData) ? notificationData : [])
    }).catch((requestError) => {
      setError(requestError.message)
    }).finally(() => setLoading(false))
  }, [])

  const logout = () => {
    clearSession()
    onLogout()
  }

  const navItems = [
    [LayoutDashboard, 'Overview'],
    [Luggage, 'My trips'],
    [Users, 'Members'],
    [Map, 'Itinerary'],
    [ReceiptText, 'Expenses'],
    [WalletCards, 'Settlements'],
  ]

  const formatDate = (date) => {
    if (!date) return 'Dates to be planned'
    return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(`${date}T12:00:00`))
  }

  return (
    <main className="dashboard-shell">
      <aside className="sidebar">
        <button className="brand dashboard-brand" type="button" aria-label="TripSync home">
          <span className="brand-mark"><Luggage size={19} /></span>
          <span>TripSync</span>
        </button>

        <nav className="side-nav" aria-label="Main navigation">
          <p>Workspace</p>
          {navItems.map(([Icon, label]) => (
            <button
              type="button"
              key={label}
              className={activeNav === label ? 'active' : ''}
              onClick={() => setActiveNav(label)}
            >
              <Icon size={19} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button type="button"><CircleHelp size={19} /><span>Help center</span></button>
          <button type="button"><Settings size={19} /><span>Settings</span></button>
          <div className="profile-row">
            <span className="profile-avatar">{initials}</span>
            <div><strong>{displayName}</strong><span>Traveler</span></div>
            <button type="button" className="profile-menu" onClick={logout} title="Sign out"><ChevronDown size={16} /></button>
          </div>
        </div>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <p className="eyebrow">My workspace</p>
            <h1>{activeNav}</h1>
          </div>
          <div className="header-actions">
            <button type="button" className="notification-button" aria-label={`${notifications.length} notifications`}>
              <Bell size={20} />
              {notifications.some((item) => !item.read) && <span />}
            </button>
            <button type="button" className="primary-button compact" onClick={() => setShowModal(true)}>
              <Plus size={18} /> <span>New trip</span>
            </button>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="welcome-row">
            <div>
              <p className="eyebrow">Good to see you</p>
              <h2>Where to next, {displayName.split(' ')[0]}?</h2>
            </div>
            <div className="date-chip"><CalendarDays size={17} /> <span>{new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date())}</span></div>
          </section>

          {error && <div className="dashboard-error">{error}</div>}

          {loading ? (
            <div className="loading-grid"><span /><span /><span /></div>
          ) : trips.length === 0 ? (
            <section className="empty-trips">
              <div className="empty-art">
                <Map size={34} />
                <span className="map-route" />
              </div>
              <div>
                <p className="eyebrow">Start your journey</p>
                <h3>No trips yet</h3>
                <p>Create your first trip and invite your travel crew.</p>
              </div>
              <button type="button" className="primary-button" onClick={() => setShowModal(true)}><Plus size={18} /> Create trip</button>
            </section>
          ) : (
            <section className="trip-section">
              <div className="section-heading">
                <div><p className="eyebrow">Upcoming</p><h3>Your trips</h3></div>
                <button type="button" className="text-button" onClick={() => setActiveNav('My trips')}>View all</button>
              </div>
              <div className="trip-grid">
                {trips.map((trip, index) => (
                  <article className={`trip-card ${tripColors[index % tripColors.length]}`} key={trip.id}>
                    <div className="trip-card-top">
                      <span className="trip-status">Planned</span>
                      <button type="button" aria-label="Trip options">•••</button>
                    </div>
                    <div className="trip-card-art">
                      <Map size={30} />
                      <span />
                    </div>
                    <div className="trip-card-copy">
                      <h3>{trip.title}</h3>
                      <p>{trip.destination}</p>
                      <div className="trip-meta">
                        <span><CalendarDays size={15} /> {formatDate(trip.startDate)} – {formatDate(trip.endDate)}</span>
                        <span className="mini-avatar">YO</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      </section>

      {showModal && (
        <CreateTripModal
          onClose={() => setShowModal(false)}
          onCreated={(trip) => {
            setTrips((current) => [trip, ...current])
            setShowModal(false)
          }}
        />
      )}
    </main>
  )
}
