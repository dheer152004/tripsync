import { useEffect, useState } from 'react'
import {
  Bell,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  FileText,
  Info,
  LayoutDashboard,
  Luggage,
  LogOut,
  Map,
  Plus,
  ReceiptText,
  Settings,
  Users,
  UserPlus,
  WalletCards,
  Trash2,
} from 'lucide-react'
import { apiRequest, clearSession } from '../api/api'
import ChangePasswordModal from '../auth/ChangePasswordModal'
import CreateTripModal from '../trips/CreateTripModal'
import TripDocumentsModal from '../tripdocument/TripDocumentsModal'
import TripExpensesModal from '../expense/TripExpensesModal'
import InviteMemberModal from '../invitation/InviteMemberModal'
import TripSettlementsModal from '../settlement/TripSettlementsModal'
import TripItineraryModal from '../itinerary/TripItineraryModal'
import TripMembersModal from '../members/TripMembersModal'
import { deleteTrip as deleteTripRequest } from '../trips/tripApi'
import TripDetailsModal from '../trips/TripDetailsModal'

const tripColors = ['sage', 'peach', 'blue', 'lilac']
const navItems = [
  [LayoutDashboard, 'Overview', '/overview'],
  [Luggage, 'My trips', '/trips'],
  [Users, 'Members', '/members'],
  [Map, 'Itinerary', '/itinerary'],
  [ReceiptText, 'Expenses', '/expenses'],
  [WalletCards, 'Settlements', '/settlements'],
]

const routeCopy = {
  '/overview': {
    eyebrow: 'Workspace overview',
    title: (name) => `Good to see you, ${name.split(' ')[0]}.`,
    description: 'A quick look at your trips and travel workspace.',
  },
  '/trips': {
    eyebrow: 'Your workspace',
    title: () => 'Your trips',
    description: 'Create trips, open their tools, and keep every plan together.',
  },
  '/members': {
    eyebrow: 'Travel crew',
    title: () => 'Trip members',
    description: 'See who is travelling and invite people to each trip.',
  },
  '/itinerary': {
    eyebrow: 'Day-by-day plans',
    title: () => 'Itineraries',
    description: 'Build daily plans and coordinate activities for each trip.',
  },
  '/expenses': {
    eyebrow: 'Shared costs',
    title: () => 'Trip expenses',
    description: 'Add shared expenses and review each traveller’s balances.',
  },
  '/settlements': {
    eyebrow: 'Payments between travellers',
    title: () => 'Settlements',
    description: 'Record payments and keep trip balances up to date.',
  },
}

function routeForPath(pathname) {
  const normalizedPath = pathname.replace(/\/+$/, '') || '/overview'
  return navItems.some(([, , path]) => path === normalizedPath) ? normalizedPath : '/overview'
}

export default function Dashboard({ onLogout }) {
  const [trips, setTrips] = useState([])
  const [notifications, setNotifications] = useState([])
  const [notificationLoading, setNotificationLoading] = useState(true)
  const [notificationError, setNotificationError] = useState('')
  const [markingNotificationId, setMarkingNotificationId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tripActionNotice, setTripActionNotice] = useState('')
  const [deletingTripId, setDeletingTripId] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [selectedDocumentTrip, setSelectedDocumentTrip] = useState(null)
  const [selectedExpenseTrip, setSelectedExpenseTrip] = useState(null)
  const [selectedInviteTrip, setSelectedInviteTrip] = useState(null)
  const [selectedSettlementTrip, setSelectedSettlementTrip] = useState(null)
  const [selectedItineraryTrip, setSelectedItineraryTrip] = useState(null)
  const [selectedMemberTrip, setSelectedMemberTrip] = useState(null)
  const [selectedTripDetails, setSelectedTripDetails] = useState(null)
  const [showNotifications, setShowNotifications] = useState(false)
  const [activeRoute, setActiveRoute] = useState(() => routeForPath(window.location.pathname))
  const storedUser = JSON.parse(localStorage.getItem('tripsync_user') || '{}')
  const displayName = storedUser.fullName || storedUser.email?.split('@')[0] || 'Traveler'
  const initials = displayName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()

  useEffect(() => {
    const currentRoute = routeForPath(window.location.pathname)
    if (window.location.pathname !== currentRoute) {
      window.history.replaceState({}, '', currentRoute)
    }

    const syncRoute = () => {
      const path = routeForPath(window.location.pathname)
      if (window.location.pathname !== path) window.history.replaceState({}, '', path)
      setActiveRoute(path)
      setShowNotifications(false)
      setSelectedDocumentTrip(null)
      setSelectedExpenseTrip(null)
      setSelectedInviteTrip(null)
      setSelectedSettlementTrip(null)
      setSelectedItineraryTrip(null)
      setSelectedMemberTrip(null)
      setSelectedTripDetails(null)
    }
    window.addEventListener('popstate', syncRoute)
    return () => window.removeEventListener('popstate', syncRoute)
  }, [])

  const loadNotifications = async () => {
    try {
      const data = await apiRequest('/api/notifications')
      if (!Array.isArray(data)) {
        throw new Error('The server returned an invalid notifications response.')
      }
      setNotifications(data)
      setNotificationError('')
    } catch (requestError) {
      setNotificationError(requestError.message)
    } finally {
      setNotificationLoading(false)
    }
  }

  useEffect(() => {
    let active = true

    apiRequest('/api/trips')
      .then((tripData) => {
        if (!Array.isArray(tripData)) {
          throw new Error('The server returned an invalid trips response.')
        }
        if (active) setTrips(tripData)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    apiRequest('/api/notifications')
      .then((data) => {
        if (!Array.isArray(data)) {
          throw new Error('The server returned an invalid notifications response.')
        }
        if (active) {
          setNotifications(data)
          setNotificationError('')
        }
      })
      .catch((requestError) => {
        if (active) setNotificationError(requestError.message)
      })
      .finally(() => {
        if (active) setNotificationLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const markNotificationAsRead = async (notificationId) => {
    if (markingNotificationId !== null) return

    setMarkingNotificationId(notificationId)
    setNotificationError('')

    try {
      const updatedNotification = await apiRequest(
        `/api/notifications/${notificationId}/read`,
        { method: 'PATCH' },
      )
      if (updatedNotification?.id !== notificationId || updatedNotification.read !== true) {
        throw new Error('The server did not confirm that the notification was read.')
      }
      setNotifications((current) => current.map((notification) => (
        notification.id === notificationId ? updatedNotification : notification
      )))
    } catch (requestError) {
      setNotificationError(requestError.message)
    } finally {
      setMarkingNotificationId(null)
    }
  }

  const logout = () => {
    clearSession()
    onLogout()
  }

  const removeTrip = async (trip) => {
    if (!window.confirm(`Permanently delete "${trip.title}"? This cannot be undone.`)) return

    setDeletingTripId(trip.id)
    setError('')
    setTripActionNotice('')
    try {
      await deleteTripRequest(trip.id)
      setTrips((current) => current.filter((currentTrip) => currentTrip.id !== trip.id))
      setTripActionNotice(`"${trip.title}" was deleted.`)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setDeletingTripId(null)
    }
  }

  const navigate = (event, path) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path)
    }
    setActiveRoute(path)
    setShowNotifications(false)
    setSelectedDocumentTrip(null)
    setSelectedExpenseTrip(null)
    setSelectedInviteTrip(null)
    setSelectedSettlementTrip(null)
    setSelectedItineraryTrip(null)
    setSelectedMemberTrip(null)
    setSelectedTripDetails(null)
  }

  const formatDate = (date) => {
    if (!date) return 'Dates to be planned'
    return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(`${date}T12:00:00`))
  }

  const formatNotificationDate = (date) => {
    const parsedDate = new Date(date)
    if (Number.isNaN(parsedDate.getTime())) return ''
    return new Intl.DateTimeFormat('en', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(parsedDate)
  }

  const unreadCount = notifications.filter((notification) => !notification.read).length
  const activePage = navItems.find(([, , path]) => path === activeRoute) || navItems[0]
  const intro = routeCopy[activeRoute] || routeCopy['/overview']
  const workspaceRoutes = {
    '/members': {
      Icon: Users,
      action: 'View members',
      onSelect: (trip) => setSelectedMemberTrip(trip),
    },
    '/itinerary': {
      Icon: CalendarDays,
      action: 'Open itinerary',
      onSelect: (trip) => setSelectedItineraryTrip(trip),
    },
    '/expenses': {
      Icon: ReceiptText,
      action: 'Open expenses',
      onSelect: (trip) => setSelectedExpenseTrip(trip),
    },
    '/settlements': {
      Icon: WalletCards,
      action: 'Open settlements',
      onSelect: (trip) => setSelectedSettlementTrip(trip),
    },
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
          {navItems.map(([Icon, label, path]) => (
            <a
              href={path}
              key={path}
              className={activeRoute === path ? 'active' : ''}
              aria-current={activeRoute === path ? 'page' : undefined}
              onClick={(event) => navigate(event, path)}
            >
              <Icon size={19} />
              <span>{label}</span>
            </a>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button type="button"><CircleHelp size={19} /><span>Help center</span></button>
          <details className="account-menu">
            <summary aria-label={`Account options for ${displayName}`}>
              <span className="account-avatar">{initials}</span>
              <span className="account-name">{displayName}</span>
              <ChevronDown size={16} />
            </summary>
            <div className="account-menu-dropdown">
              <p>{displayName}</p>
              <button
                type="button"
                className="account-menu-settings"
                onClick={(event) => {
                  event.currentTarget.closest('details').open = false
                  setShowPasswordModal(true)
                }}
              >
                <Settings size={16} /> Change password
              </button>
              <button type="button" className="account-menu-signout" onClick={logout}>
                <LogOut size={16} /> Sign out
              </button>
            </div>
          </details>
        </div>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <p className="eyebrow">My workspace</p>
            <h1>{activePage[1]}</h1>
          </div>
          <div className="header-actions">
            <div className="notification-menu">
              <button
                type="button"
                className="notification-button"
                aria-label={`Notifications, ${unreadCount} unread`}
                aria-expanded={showNotifications}
                aria-controls="notification-panel"
                onClick={() => setShowNotifications((visible) => !visible)}
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="notification-count">{unreadCount > 9 ? '9+' : unreadCount}</span>
                )}
              </button>
              {showNotifications && (
                <section className="notification-panel" id="notification-panel" aria-label="Notifications">
                  <div className="notification-panel-header">
                    <div>
                      <h2>Notifications</h2>
                      <p>{unreadCount ? `${unreadCount} unread` : 'You’re all caught up'}</p>
                    </div>
                    <button
                      type="button"
                      className="notification-refresh"
                      onClick={() => {
                        setNotificationLoading(true)
                        setNotificationError('')
                        loadNotifications()
                      }}
                      disabled={notificationLoading}
                    >
                      {notificationLoading ? 'Loading…' : 'Refresh'}
                    </button>
                  </div>
                  {notificationError && (
                    <p className="notification-error" role="alert">{notificationError}</p>
                  )}
                  {notificationLoading ? (
                    <p className="notification-empty" role="status">Loading notifications…</p>
                  ) : notifications.length === 0 ? (
                    <p className="notification-empty">No notifications yet.</p>
                  ) : (
                    <div className="notification-list">
                      {notifications.map((notification) => {
                        const dateLabel = formatNotificationDate(notification.createdAt)
                        return (
                          <button
                            type="button"
                            key={notification.id}
                            className={`notification-item ${notification.read ? '' : 'unread'}`}
                            onClick={() => {
                              if (!notification.read) markNotificationAsRead(notification.id)
                            }}
                            disabled={notification.read || markingNotificationId !== null}
                          >
                            <span className="notification-item-heading">
                              <strong>{notification.title}</strong>
                              {!notification.read && <span className="notification-unread-dot" aria-label="Unread" />}
                            </span>
                            <span className="notification-message">{notification.message}</span>
                            {dateLabel && <time dateTime={notification.createdAt}>{dateLabel}</time>}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </section>
              )}
            </div>
            {(activeRoute === '/overview' || activeRoute === '/trips') && (
              <button type="button" className="primary-button compact" onClick={() => setShowModal(true)}>
                <Plus size={18} /> <span>New trip</span>
              </button>
            )}
          </div>
        </header>

        <div className="dashboard-content">
          <section className="welcome-row">
            <div>
              <p className="eyebrow">{intro.eyebrow}</p>
              <h2>{intro.title(displayName)}</h2>
              <p className="route-description">{intro.description}</p>
            </div>
            <div className="date-chip"><CalendarDays size={17} /> <span>{new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date())}</span></div>
          </section>

          {error && <div className="dashboard-error">{error}</div>}
          {tripActionNotice && <p className="trip-action-success" role="status">{tripActionNotice}</p>}

          {activeRoute === '/overview' ? (
            <section className="overview-page">
              <div className="overview-stats">
                <article className="overview-stat-card">
                  <p className="eyebrow">Your trips</p>
                  <strong>{loading ? '…' : trips.length}</strong>
                  <span>{trips.length === 1 ? 'trip in your workspace' : 'trips in your workspace'}</span>
                </article>
                <article className="overview-stat-card">
                  <p className="eyebrow">Unread notifications</p>
                  <strong>{notificationLoading ? '…' : unreadCount}</strong>
                  <span>{unreadCount === 1 ? 'update to review' : 'updates to review'}</span>
                </article>
                <article className="overview-stat-card overview-stat-highlight">
                  <p className="eyebrow">Ready to go?</p>
                  <strong>Plan together</strong>
                  <button type="button" onClick={() => setShowModal(true)}>
                    <Plus size={15} /> Create a trip
                  </button>
                </article>
              </div>
              <div className="overview-links-section">
                <div className="section-heading">
                  <div><p className="eyebrow">Workspace</p><h3>Jump back in</h3></div>
                </div>
                <div className="overview-links">
                  {navItems.slice(1).map(([Icon, label, path]) => (
                    <a
                      className="overview-link-card"
                      href={path}
                      key={path}
                      onClick={(event) => navigate(event, path)}
                    >
                      <span className="overview-link-icon"><Icon size={19} /></span>
                      <span><strong>{label}</strong><small>{routeCopy[path].description}</small></span>
                    </a>
                  ))}
                </div>
              </div>
            </section>
          ) : loading ? (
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
          ) : activeRoute === '/trips' ? (
            <section className="trip-section">
              <div className="section-heading">
                <div><p className="eyebrow">All adventures</p><h3>Your trips</h3></div>
                <button type="button" className="text-button" onClick={() => setShowModal(true)}>
                  <Plus size={15} /> New trip
                </button>
              </div>
              <div className="trip-grid">
                {trips.map((trip, index) => (
                  <article className={`trip-card ${tripColors[index % tripColors.length]}`} key={trip.id}>
                    <div className="trip-card-top">
                      <span className="trip-status">Planned</span>
                      <button
                        type="button"
                        className="trip-delete-button"
                        aria-label={`Delete ${trip.title}`}
                        title={`Delete ${trip.title}`}
                        onClick={() => removeTrip(trip)}
                        disabled={deletingTripId === trip.id}
                      >
                        <Trash2 size={16} />
                      </button>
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
                      <div className="trip-module-actions">
                        <button
                          type="button"
                          className="trip-module-button"
                          onClick={() => setSelectedTripDetails(trip)}
                        >
                          <Info size={15} /> Details & edit
                        </button>
                        <button
                          type="button"
                          className="trip-module-button"
                          onClick={() => setSelectedDocumentTrip(trip)}
                        >
                          <FileText size={15} /> Documents
                        </button>
                        <button
                          type="button"
                          className="trip-module-button"
                          onClick={() => setSelectedExpenseTrip(trip)}
                        >
                          <ReceiptText size={15} /> Expenses
                        </button>
                        <button
                          type="button"
                          className="trip-module-button"
                          onClick={() => setSelectedInviteTrip(trip)}
                        >
                          <UserPlus size={15} /> Invite
                        </button>
                        <button
                          type="button"
                          className="trip-module-button"
                          onClick={() => setSelectedSettlementTrip(trip)}
                        >
                          <WalletCards size={15} /> Settlements
                        </button>
                        <button
                          type="button"
                          className="trip-module-button"
                          onClick={() => setSelectedItineraryTrip(trip)}
                        >
                          <CalendarDays size={15} /> Itinerary
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : (
            <section className="trip-section">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">{activePage[1]} workspace</p>
                  <h3>Choose a trip</h3>
                </div>
              </div>
              <div className="trip-grid">
                {trips.map((trip, index) => {
                  const workspace = workspaceRoutes[activeRoute]
                  const Icon = workspace.Icon
                  return (
                    <article className={`trip-card ${tripColors[index % tripColors.length]}`} key={trip.id}>
                      <div className="trip-card-top">
                        <span className="trip-status">{activePage[1]}</span>
                      </div>
                      <div className="trip-card-art"><Icon size={30} /></div>
                      <div className="trip-card-copy">
                        <h3>{trip.title}</h3>
                        <p>{trip.destination}</p>
                        <div className="trip-meta">
                          <span><CalendarDays size={15} /> {formatDate(trip.startDate)} – {formatDate(trip.endDate)}</span>
                        </div>
                        <button
                          type="button"
                          className="primary-button workspace-open-button"
                          onClick={() => workspace.onSelect(trip)}
                        >
                          <Icon size={16} /> {workspace.action}
                        </button>
                      </div>
                    </article>
                  )
                })}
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
      {showPasswordModal && (
        <ChangePasswordModal onClose={() => setShowPasswordModal(false)} />
      )}
      {selectedTripDetails && (
        <TripDetailsModal
          trip={selectedTripDetails}
          onClose={() => setSelectedTripDetails(null)}
          onUpdated={(updatedTrip) => {
            setTrips((current) => current.map((item) => (
              item.id === updatedTrip.id ? updatedTrip : item
            )))
            setSelectedTripDetails(updatedTrip)
          }}
        />
      )}
      {selectedDocumentTrip && (
        <TripDocumentsModal
          trip={selectedDocumentTrip}
          onClose={() => setSelectedDocumentTrip(null)}
        />
      )}
      {selectedMemberTrip && (
        <TripMembersModal
          trip={selectedMemberTrip}
          onClose={() => setSelectedMemberTrip(null)}
          onInvite={() => setSelectedInviteTrip(selectedMemberTrip)}
        />
      )}
      {selectedExpenseTrip && (
        <TripExpensesModal
          trip={selectedExpenseTrip}
          onClose={() => setSelectedExpenseTrip(null)}
        />
      )}
      {selectedInviteTrip && (
        <InviteMemberModal
          trip={selectedInviteTrip}
          onClose={() => setSelectedInviteTrip(null)}
        />
      )}
      {selectedSettlementTrip && (
        <TripSettlementsModal
          trip={selectedSettlementTrip}
          onClose={() => setSelectedSettlementTrip(null)}
        />
      )}
      {selectedItineraryTrip && (
        <TripItineraryModal
          trip={selectedItineraryTrip}
          onClose={() => setSelectedItineraryTrip(null)}
        />
      )}
    </main>
  )
}
