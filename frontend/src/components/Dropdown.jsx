import Icon from './Icon'
import { classNames } from '../utils/classNames'
import { useEffect, useRef } from 'react'

export default function Dropdown({ label, children, className = '' }) {
  const dropdownRef = useRef(null)

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key !== 'Escape' || !dropdownRef.current?.open) return
      dropdownRef.current.open = false
      dropdownRef.current.querySelector('summary')?.focus()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [])

  return (
    <details className={classNames('dropdown', className)} ref={dropdownRef}>
      <summary className="button button-secondary">{label}<Icon name="chevronDown" size={15} /></summary>
      <div className="dropdown-menu" onClick={(event) => {
        const item = event.target.closest('a, button')
        if (item && dropdownRef.current) {
          dropdownRef.current.open = false
          const hash = item instanceof HTMLAnchorElement ? new URL(item.href).hash : ''
          const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null
          if (target) {
            if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
            window.requestAnimationFrame(() => target.focus({ preventScroll: true }))
          } else {
            dropdownRef.current.querySelector('summary')?.focus()
          }
        }
      }}>{children}</div>
    </details>
  )
}
