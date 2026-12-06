import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Input } from '../../components/UI'
import PasswordField from '../../components/auth/PasswordField'
import useAuth from '../../context/useAuth'
import { getPasswordStrength, validateEmail } from '../../utils/authValidation'

export default function RegisterPage() {
  const [values, setValues] = useState({ firstName: '', lastName: '', email: '', company: '', password: '', confirmPassword: '', terms: false })
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState('')
  const [checking, setChecking] = useState(false)
  const strength = getPasswordStrength(values.password)
  const { register } = useAuth()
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
    for (const [name, label] of [['firstName', 'first name'], ['lastName', 'last name'], ['email', 'work email'], ['company', 'company name'], ['password', 'password'], ['confirmPassword', 'password confirmation']]) {
      if (!values[name].trim()) nextErrors[name] = `Enter your ${label}.`
    }
    if (values.email.trim() && !validateEmail(values.email)) nextErrors.email = 'Enter a valid email address.'
    if (values.password && values.password.length < 8) nextErrors.password = 'Use at least 8 characters.'
    if (values.password && values.confirmPassword && values.password !== values.confirmPassword) nextErrors.confirmPassword = 'Passwords do not match.'
    if (!values.terms) nextErrors.terms = 'Accept the terms to continue.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    setChecking(true)
    try {
      await register({ firstName: values.firstName.trim(), lastName: values.lastName.trim(), email: values.email.trim(), company: values.company.trim(), password: values.password })
      navigate('/dashboard', { replace: true })
    } catch (error) {
      setNotice(error.response?.data?.message || 'Account creation failed. Try again.')
    } finally { setChecking(false) }
  }

  return (
    <div className="auth-form-wrap auth-register-wrap">
      <span className="auth-eyebrow">Get started</span>
      <h2>Create your account</h2>
      <p className="auth-intro">Set up your MarketPulse workspace access.</p>
      <form className="auth-form auth-register-form" noValidate onSubmit={submit}>
        <div className="auth-field-grid">
          <Input label="First name" name="firstName" autoComplete="given-name" placeholder="Jane" required value={values.firstName} onChange={update} error={errors.firstName} />
          <Input label="Last name" name="lastName" autoComplete="family-name" placeholder="Smith" required value={values.lastName} onChange={update} error={errors.lastName} />
        </div>
        <Input label="Work email" name="email" type="email" autoComplete="email" placeholder="you@company.com" required value={values.email} onChange={update} error={errors.email} />
        <Input label="Company name" name="company" autoComplete="organization" placeholder="Your company" required value={values.company} onChange={update} error={errors.company} />
        <PasswordField label="Password" name="password" autoComplete="new-password" value={values.password} onChange={update} error={errors.password} hint="At least 8 characters. A mix of letters, numbers and symbols is stronger." />
        {values.password && <div className="password-strength" aria-live="polite"><span>Password strength: {strength.label}</span><span className="strength-meter" aria-label={`${strength.score} of 4 strength indicators`}><i style={{ width: `${strength.score * 25}%` }} /></span></div>}
        <PasswordField label="Confirm password" name="confirmPassword" autoComplete="new-password" value={values.confirmPassword} onChange={update} error={errors.confirmPassword} />
        <div className="auth-terms-field">
          <label className="auth-checkbox"><input name="terms" type="checkbox" checked={values.terms} onChange={update} required aria-invalid={errors.terms ? 'true' : undefined} aria-describedby={errors.terms ? 'terms-error' : undefined} /> <span>I agree to the MarketPulse terms and privacy policy.</span></label>
          {errors.terms && <span id="terms-error" className="field-error">{errors.terms}</span>}
        </div>
        {notice && <p className="auth-notice" role="alert">{notice}</p>}
        <Button className="auth-submit" type="submit" disabled={checking} aria-busy={checking}>{checking ? 'Creating account…' : 'Create account'}</Button>
      </form>
      <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
    </div>
  )
}
