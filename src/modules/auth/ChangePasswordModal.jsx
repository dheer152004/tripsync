import { useState } from 'react'
import { X } from 'lucide-react'
import { apiRequest } from '../api/api'

export default function ChangePasswordModal({ onClose }) {
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(false)

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const submit = async (event) => {
    event.preventDefault()
    setError('')

    if (form.newPassword.length < 8 || form.newPassword.length > 72) {
      setError('New password must be between 8 and 72 characters.')
      return
    }
    if (form.newPassword !== form.confirmPassword) {
      setError('New password and confirmation do not match.')
      return
    }

    setLoading(true)
    try {
      await apiRequest('/auth/change-password', {
        method: 'PATCH',
        body: JSON.stringify({
          currentPassword: form.currentPassword,
          newPassword: form.newPassword,
        }),
      })
      setSaved(true)
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !loading) onClose()
    }}>
      <section
        className="trip-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="change-password-title"
      >
        <div className="modal-header">
          <div>
            <p className="eyebrow">Account security</p>
            <h2 id="change-password-title">Change password</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close change password"
            disabled={loading}
          >
            <X size={18} />
          </button>
        </div>

        {saved ? (
          <>
            <p className="password-success" role="status">Your password has been changed.</p>
            <div className="modal-actions">
              <button type="button" className="primary-button" onClick={onClose}>Done</button>
            </div>
          </>
        ) : (
          <form onSubmit={submit}>
            <label className="field">
              <span>Current password</span>
              <input
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                value={form.currentPassword}
                onChange={updateField}
                required
              />
            </label>
            <label className="field">
              <span>New password</span>
              <input
                name="newPassword"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                value={form.newPassword}
                onChange={updateField}
                required
              />
            </label>
            <label className="field">
              <span>Confirm new password</span>
              <input
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                value={form.confirmPassword}
                onChange={updateField}
                required
              />
            </label>

            {error && <p className="auth-message" role="alert">{error}</p>}

            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={onClose} disabled={loading}>
                Cancel
              </button>
              <button type="submit" className="primary-button" disabled={loading}>
                {loading ? 'Saving…' : 'Update password'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}
