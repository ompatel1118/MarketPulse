import { useId } from 'react'
import { classNames } from '../utils/classNames'

export function Button({ children, variant = 'primary', className = '', type = 'button', ...props }) {
  return <button className={classNames('button', `button-${variant}`, className)} type={type} {...props}>{children}</button>
}

export function Input({ label, hint, error, className = '', id, ...props }) {
  const generatedId = useId()
  const inputId = id || props.name || generatedId
  const messageId = `${inputId}-message`
  return (
    <div className={classNames('field', className)}>
      {label && <label className="field-label" htmlFor={inputId}>{label}</label>}
      <input
        id={inputId}
        className={classNames('input', error && 'input-error')}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error || hint ? messageId : undefined}
        {...props}
      />
      {error ? <span className="field-error" id={messageId}>{error}</span> : hint && <span className="field-hint" id={messageId}>{hint}</span>}
    </div>
  )
}

export function Select({ label, hint, error, className = '', id, children, ...props }) {
  const generatedId = useId()
  const selectId = id || props.name || generatedId
  const messageId = `${selectId}-message`
  return (
    <div className={classNames('field', className)}>
      {label && <label className="field-label" htmlFor={selectId}>{label}</label>}
      <select
        id={selectId}
        className={classNames('input', 'select-input', error && 'input-error')}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error || hint ? messageId : undefined}
        {...props}
      >{children}</select>
      {error ? <span className="field-error" id={messageId}>{error}</span> : hint && <span className="field-hint" id={messageId}>{hint}</span>}
    </div>
  )
}

export function Badge({ children, tone = 'neutral' }) {
  const supportedTones = ['neutral', 'blue', 'green', 'amber', 'red']
  const safeTone = supportedTones.includes(tone) ? tone : 'neutral'
  return <span className={`badge badge-${safeTone}`}>{children}</span>
}

export function LoadingState({ label = 'Loading' }) {
  return <div className="state-panel" role="status" aria-live="polite"><span className="loading-spinner" aria-hidden="true" /><span>{label}</span></div>
}

export function EmptyState({ title = 'No records yet', children }) {
  return <div className="state-panel state-empty"><span className="state-icon" aria-hidden="true">—</span><h3>{title}</h3>{children && <p>{children}</p>}</div>
}

export function ErrorState({ title = 'Something went wrong', children }) {
  return <div className="state-panel state-error" role="alert"><h3>{title}</h3>{children && <p>{children}</p>}</div>
}

export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="page-header">
      <div className="page-heading">
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </div>
  )
}
