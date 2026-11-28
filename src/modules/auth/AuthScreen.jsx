import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  MapPin,
  Plane,
  User,
} from 'lucide-react'
import { apiRequest, setToken } from '../api/api'

export default function AuthScreen({ onAuthenticated, invitationNotice = '' }) {
  const [mode, setMode] = useState('login')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
  })

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const submit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      if (mode === 'register') {
        const user = await apiRequest('/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            fullName: form.fullName,
            email: form.email,
            password: form.password,
          }),
        })
        localStorage.setItem('tripsync_user', JSON.stringify(user))
        setMode('login')
        setError('Account created. Sign in to continue.')
        setLoading(false)
        return
      }

      const response = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: form.email, password: form.password }),
      })

      const token =
        typeof response === 'string'
          ? response
          : response?.token || response?.accessToken || response?.jwt || response?.data?.token

      if (!token) {
        throw new Error('Login succeeded, but the server did not return a JWT token.')
      }

      setToken(token)
      localStorage.setItem(
        'tripsync_user',
        JSON.stringify(response?.user || { fullName: form.email.split('@')[0], email: form.email }),
      )
      onAuthenticated()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-story">
        <div className="story-top">
          <button className="brand" type="button" aria-label="TripSync home">
            <span className="brand-mark"><Plane size={19} /></span>
            <span>TripSync</span>
          </button>
          <span className="story-label">Travel together, simply</span>
        </div>

        <div className="story-copy">
          <div className="route-line" aria-hidden="true">
            <span className="route-dot start" />
            <span className="route-path" />
            <MapPin className="route-pin" size={24} />
          </div>
          <p className="eyebrow">Plan · Share · Explore</p>
          <h1>Every journey,<br /><em>better together.</em></h1>
          <p className="story-description">
            Organize trips, split expenses, and keep every detail in one beautiful place.
          </p>
        </div>

        <div className="story-footer">
          <div className="avatar-stack" aria-label="Trip members">
            <span className="avatar avatar-one">M</span>
            <span className="avatar avatar-two">J</span>
            <span className="avatar avatar-three">A</span>
          </div>
          <p><strong>12k+ travelers</strong><br />planning better trips</p>
        </div>
      </section>

      <section className="auth-panel">
        <button className="back-button" type="button" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
          <ArrowLeft size={18} />
          <span>{mode === 'login' ? 'Create account' : 'Back to sign in'}</span>
        </button>

        <div className="auth-card">
          <div className="auth-heading">
            <p className="eyebrow">{mode === 'login' ? 'Welcome back' : 'Join TripSync'}</p>
            <h2>{mode === 'login' ? 'Sign in to your account' : 'Create your account'}</h2>
            <p>{mode === 'login' ? 'Your next adventure is waiting.' : 'Start planning unforgettable trips.'}</p>
            {invitationNotice && <p className="invitation-auth-note">{invitationNotice}</p>}
          </div>

          <form onSubmit={submit} noValidate>
            {mode === 'register' && (
              <label className="field">
                <span>Full name</span>
                <div className="input-wrap">
                  <User size={18} />
                  <input name="fullName" value={form.fullName} onChange={updateField} placeholder="Alex Morgan" required />
                </div>
              </label>
            )}

            <label className="field">
              <span>Email address</span>
              <div className="input-wrap">
                <Mail size={18} />
                <input name="email" type="email" value={form.email} onChange={updateField} placeholder="you@example.com" required />
              </div>
            </label>

            <label className="field">
              <span>Password</span>
              <div className="input-wrap">
                <LockKeyhole size={18} />
                <input
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={updateField}
                  placeholder={mode === 'login' ? 'Enter your password' : 'At least 8 characters'}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            {mode === 'login' && (
              <div className="form-options">
                <label className="remember"><input type="checkbox" /> <span>Remember me</span></label>
                <button type="button" className="text-button">Forgot password?</button>
              </div>
            )}

            {error && <div className={`auth-message ${error.startsWith('Account created') ? 'success' : ''}`}>{error}</div>}

            <button className="primary-button" type="submit" disabled={loading}>
              <span>{loading ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}</span>
              <ArrowRight size={18} />
            </button>
          </form>

          <p className="switch-auth">
            {mode === 'login' ? 'New to TripSync?' : 'Already have an account?'}
            <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}>
              {mode === 'login' ? 'Create account' : 'Sign in'}
            </button>
          </p>
        </div>
      </section>
    </main>
  )
}
