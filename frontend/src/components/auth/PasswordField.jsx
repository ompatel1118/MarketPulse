import { useState } from 'react'
import { Input } from '../UI'

export default function PasswordField({ label = 'Password', name = 'password', error, hint, autoComplete = 'current-password', value, onChange, required = true }) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="password-control">
      <Input
        label={label}
        name={name}
        type={visible ? 'text' : 'password'}
        required={required}
        autoComplete={autoComplete}
        value={value}
        onChange={onChange}
        error={error}
        hint={hint}
        className="password-field"
      />
      <button
        className="password-visibility"
        type="button"
        aria-controls={name}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        onClick={() => setVisible((shown) => !shown)}
      >{visible ? 'Hide' : 'Show'}</button>
    </div>
  )
}
