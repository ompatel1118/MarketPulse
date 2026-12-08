import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Icon from './Icon'
import SearchBar from './SearchBar'
import api from '../services/api'
import { searchWorkspace } from '../services/globalSearch'

export default function GlobalSearch() {
  const navigate = useNavigate()
  const rootRef = useRef(null)
  const mobileToggleRef = useRef(null)
  const [query, setQuery] = useState('')
  const [searchState, setSearchState] = useState({ query: '', results: [], status: 'idle', hasFailures: false })
  const [activeIndex, setActiveIndex] = useState(0)
  const [isOpen, setIsOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const trimmedQuery = query.trim()
  const hasCurrentSearch = searchState.query === trimmedQuery
  const results = hasCurrentSearch ? searchState.results : []
  const status = trimmedQuery.length < 2 ? 'idle' : hasCurrentSearch ? searchState.status : 'loading'
  const hasFailures = hasCurrentSearch && searchState.hasFailures
  const showResults = isOpen && trimmedQuery.length >= 2

  useEffect(() => {
    if (trimmedQuery.length < 2) return undefined

    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      searchWorkspace(api, trimmedQuery, controller.signal)
        .then(({ results: nextResults, hasFailures: nextHasFailures }) => {
          if (controller.signal.aborted) return
          setSearchState({
            query: trimmedQuery,
            results: nextResults,
            hasFailures: nextHasFailures,
            status: nextHasFailures && !nextResults.length ? 'error' : nextResults.length ? 'ready' : 'empty'
          })
        })
        .catch(() => {
          if (!controller.signal.aborted) setSearchState({ query: trimmedQuery, results: [], hasFailures: true, status: 'error' })
        })
    }, 250)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [trimmedQuery])

  useEffect(() => {
    if (mobileOpen) document.getElementById('global-search-input')?.focus()
  }, [mobileOpen])

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        setIsOpen(false)
        setMobileOpen(false)
      }
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick)
  }, [])

  const openResult = (result) => {
    if (!result) return
    setIsOpen(false)
    setMobileOpen(false)
    setQuery('')
    navigate(result.path)
  }

  const submitSearch = (event) => {
    event.preventDefault()
    if (results.length) openResult(results[activeIndex] || results[0])
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      setIsOpen(false)
      setMobileOpen(false)
      if (mobileOpen) mobileToggleRef.current?.focus()
    } else if (event.key === 'ArrowDown' && results.length) {
      event.preventDefault()
      setActiveIndex((index) => (index + 1) % results.length)
    } else if (event.key === 'ArrowUp' && results.length) {
      event.preventDefault()
      setActiveIndex((index) => (index - 1 + results.length) % results.length)
    } else if (event.key === 'Enter' && showResults && results.length) {
      event.preventDefault()
      openResult(results[activeIndex] || results[0])
    }
  }

  const statusMessage = status === 'loading'
    ? 'Searching companies, contacts, leads, and campaigns…'
    : status === 'error'
      ? 'Search is unavailable. Try again shortly.'
      : status === 'empty' && hasFailures
        ? 'No matches in available records. Some results could not be loaded.'
        : status === 'empty'
          ? 'No matching records found.'
          : hasFailures
            ? 'Some record types could not be searched.'
            : ''

  return (
    <form
      ref={rootRef}
      className={`global-search-form${mobileOpen ? ' is-mobile-open' : ''}`}
      role="search"
      onSubmit={submitSearch}
    >
      <SearchBar
        className="topbar-search"
        label="Search companies, contacts, leads, and campaigns"
        placeholder="Search workspace…"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value)
          setSearchState({ query: '', results: [], status: 'idle', hasFailures: false })
          setIsOpen(true)
          setActiveIndex(0)
        }}
        onFocus={() => { if (trimmedQuery.length >= 2) setIsOpen(true) }}
        onKeyDown={handleKeyDown}
        id="global-search-input"
        maxLength={100}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showResults}
        aria-controls={showResults ? 'global-search-results' : undefined}
        aria-activedescendant={showResults && results[activeIndex] ? `global-search-option-${activeIndex}` : undefined}
      />
      <button
        className="global-search-mobile-toggle icon-button"
        ref={mobileToggleRef}
        type="button"
        aria-label={mobileOpen ? 'Close workspace search' : 'Open workspace search'}
        aria-controls="global-search-input"
        aria-expanded={mobileOpen}
        onClick={() => {
          const nextOpen = !mobileOpen
          setMobileOpen(nextOpen)
          setIsOpen(nextOpen)
        }}
      >
        <Icon name={mobileOpen ? 'close' : 'search'} />
      </button>
      {showResults && (
        <div className="global-search-results" id="global-search-results">
          {results.length > 0 && (
            <div role="listbox" aria-label="Workspace search results">
              {results.map((result, index) => (
                <Link
                  className="global-search-result"
                  id={`global-search-option-${index}`}
                  key={result.id}
                  to={result.path}
                  role="option"
                  aria-selected={index === activeIndex}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => { setIsOpen(false); setMobileOpen(false); setQuery('') }}
                >
                  <span className="global-search-result-type">{result.type}</span>
                  <span className="global-search-result-copy">
                    <strong>{result.label}</strong>
                    {result.detail && <small>{result.detail}</small>}
                  </span>
                </Link>
              ))}
            </div>
          )}
          {statusMessage && <p className="global-search-status" role="status">{statusMessage}</p>}
        </div>
      )}
    </form>
  )
}
