import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Input } from '../../components/UI'
import api from '../../services/api'
import { validateEmail } from '../../utils/authValidation'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [resetUrl, setResetUrl] = useState('')
  const [checking, setChecking] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    if (!validateEmail(email)) {
      setError(email.trim() ? 'Enter a valid email address.' : 'Enter your work email.')
      return
    }
    setChecking(true)
    setError('')
    try {
      const { data } = await api.post('/api/auth/forgot-password', { email: email.trim() })
      setNotice(data.message)
      setResetUrl(data.developmentResetUrl || '')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not submit the reset request. Try again later.')
    } finally { setChecking(false) }
  }

  return (
    <div className="auth-form-wrap">
      <span className="auth-eyebrow">Account recovery</span>
      <h2>Reset your password</h2>
      <p className="auth-intro">Enter the work email associated with your account.</p>
      <form className="auth-form" noValidate onSubmit={submit}>
        <Input label="Work email" name="email" type="email" autoComplete="email" placeholder="you@company.com" required value={email} onChange={(event) => { setEmail(event.target.value); setError(''); setNotice(''); setResetUrl('') }} error={error} />
        {notice && <p className="auth-notice" role="status">{notice}</p>}
        {resetUrl && <p className="auth-notice">Local development reset link: <a href={resetUrl}>Continue to set a new password</a></p>}
        <Button className="auth-submit" type="submit" disabled={checking} aria-busy={checking}>{checking ? 'Sending request…' : 'Send reset instructions'}</Button>
      </form>
      <Link className="auth-return-link" to="/login">Return to sign in</Link>
    </div>
  )
}
