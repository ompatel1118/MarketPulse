import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '../../components/UI'
import PasswordField from '../../components/auth/PasswordField'
import api from '../../services/api'

export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const token = params.get('token') || ''
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    if (password.length < 8 || password.length > 128) return setError('Use a password between 8 and 128 characters.')
    if (password !== confirmation) return setError('Passwords do not match.')
    if (!token) return setError('This password reset link is invalid or expired.')
    setSaving(true)
    setError('')
    try {
      await api.post('/api/auth/reset-password', { token, password })
      navigate('/login', { replace: true, state: { message: 'Password reset. Sign in with your new password.' } })
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'This password reset link is invalid or expired.')
    } finally { setSaving(false) }
  }

  return (
    <div className="auth-form-wrap">
      <span className="auth-eyebrow">Secure account recovery</span>
      <h2>Choose a new password</h2>
      <p className="auth-intro">Reset links expire after one hour and can be used once.</p>
      <form className="auth-form" noValidate onSubmit={submit}>
        <PasswordField label="New password" name="new-password" autoComplete="new-password" value={password} onChange={(event) => { setPassword(event.target.value); setError('') }} />
        <PasswordField label="Confirm new password" name="confirm-password" autoComplete="new-password" value={confirmation} onChange={(event) => { setConfirmation(event.target.value); setError('') }} />
        {error && <p className="auth-notice" role="alert">{error}</p>}
        <Button className="auth-submit" type="submit" disabled={saving} aria-busy={saving}>{saving ? 'Updating password…' : 'Set new password'}</Button>
      </form>
      <Link className="auth-return-link" to="/login">Return to sign in</Link>
    </div>
  )
}
