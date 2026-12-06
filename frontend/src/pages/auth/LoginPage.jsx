import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Input } from '../../components/UI'
import PasswordField from '../../components/auth/PasswordField'
import useAuth from '../../context/useAuth'
import { validateEmail } from '../../utils/authValidation'

export default function LoginPage() {
  const [values, setValues] = useState({ email: '', password: '', remember: false })
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState('')
  const [checking, setChecking] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const update = (event) => {
    const { name, value, checked, type } = event.target
    setValues((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
    setErrors((current) => ({ ...current, [name]: '' }))
    setNotice('')
  }

  const submit = async (event) => {
    event.preventDefault()
    const nextErrors = {}
    if (!values.email.trim()) nextErrors.email = 'Enter your work email.'
    else if (!validateEmail(values.email)) nextErrors.email = 'Enter a valid email address.'
    if (!values.password) nextErrors.password = 'Enter your password.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    setChecking(true)
    try {
      await login(values.email.trim(), values.password, values.remember)
      navigate('/dashboard', { replace: true })
    } catch (error) {
      setNotice(error.response?.data?.message || 'Sign in failed. Check your details and try again.')
    } finally { setChecking(false) }
  }

  return (
    <div className="auth-form-wrap">
      <span className="auth-eyebrow">Welcome back</span>
      <h2>Sign in to MarketPulse</h2>
      <p className="auth-intro">Use your work account to continue to your workspace.</p>
      <form className="auth-form" noValidate onSubmit={submit}>
        <Input label="Work email" name="email" type="email" autoComplete="email" placeholder="you@company.com" required value={values.email} onChange={update} error={errors.email} />
        <PasswordField name="password" value={values.password} onChange={update} error={errors.password} required autoComplete="current-password" />
        <div className="auth-form-options">
          <label className="auth-checkbox"><input name="remember" type="checkbox" checked={values.remember} onChange={update} /> <span>Keep me signed in for 7 days</span></label>
          <Link to="/forgot-password">Forgot password?</Link>
        </div>
        {notice && <p className="auth-notice" role="alert">{notice}</p>}
        <Button className="auth-submit" type="submit" disabled={checking} aria-busy={checking}>{checking ? 'Signing in…' : 'Sign in'}</Button>
      </form>
      <p className="auth-switch">New to MarketPulse? <Link to="/register">Create an account</Link></p>
    </div>
  )
}
