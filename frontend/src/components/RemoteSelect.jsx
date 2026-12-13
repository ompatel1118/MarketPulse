import { useEffect, useId, useMemo, useState } from 'react'
import api from '../services/api'
import useDebounce from '../hooks/useDebounce'
import { ErrorState } from './UI'

const idOf = (row) => String(row?._id || row?.id || '')
const labelOf = (row, labelField) => String(row?.[labelField] || row?.name || row?.title || row?.email || '')

export default function RemoteSelect({ label, endpoint, value, onChange, params = {}, labelField = 'name', selectedOption, error, hint, includeAll = false, allLabel = 'All options', disabled = false }) {
  const inputId = useId()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(selectedOption || null)
  const [options, setOptions] = useState([])
  const [loading, setLoading] = useState(false)
  const [requestError, setRequestError] = useState('')
  const debouncedQuery = useDebounce(query, 250)
  const paramsKey = useMemo(() => JSON.stringify(params), [params])

  useEffect(() => {
    if (selectedOption && idOf(selectedOption) === String(value || '')) setSelected(selectedOption)
  }, [selectedOption, value])

  useEffect(() => {
    if (!value || (selected && idOf(selected) === String(value))) return
    const controller = new AbortController()
    api.get(`${endpoint}/${value}`, { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setSelected(data.data)
    }).catch(() => {
      if (!controller.signal.aborted) setSelected({ _id: value, [labelField]: 'Saved selection' })
    })
    return () => controller.abort()
  }, [endpoint, labelField, selected, value])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setRequestError('')
    api.get(endpoint, { params: { ...JSON.parse(paramsKey), search: debouncedQuery.trim() || undefined, page: 1, limit: 10 }, signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setOptions(Array.isArray(data.data) ? data.data : []) })
      .catch((requestErrorValue) => {
        if (!['CanceledError', 'AbortError'].includes(requestErrorValue.name)) {
          setRequestError(requestErrorValue.response?.data?.message || 'Options could not be loaded.')
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [endpoint, paramsKey, debouncedQuery])

  const selectOption = (option) => {
    setSelected(option)
    setQuery('')
    onChange({ target: { value: idOf(option) }, option })
  }

  const clearSelection = () => {
    setSelected(null)
    setQuery('')
    onChange({ target: { value: '' } })
  }

  return (
    <div className="field remote-select">
      {label && <label className="field-label" htmlFor={inputId}>{label}</label>}
      <input
        id={inputId}
        className={`input${error ? ' input-error' : ''}`}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={Boolean(query)}
        aria-controls={`${inputId}-options`}
        aria-invalid={error ? 'true' : undefined}
        aria-label={label}
        autoComplete="off"
        disabled={disabled}
        value={query || (selected && idOf(selected) === String(value || '') ? labelOf(selected, labelField) : '')}
        placeholder={selected && idOf(selected) === String(value || '') ? '' : 'Type to search'}
        onFocus={() => setQuery((current) => current)}
        onChange={(event) => setQuery(event.target.value)}
      />
      {query !== '' && (
        <div id={`${inputId}-options`} className="remote-select-options" role="listbox" aria-label={`${label} search results`}>
          {includeAll && <button type="button" role="option" aria-selected={!value} onClick={clearSelection}>{allLabel}</button>}
          {loading && <span role="status">Searching…</span>}
          {!loading && !requestError && options.filter((option) => labelOf(option, labelField).toLocaleLowerCase().includes(debouncedQuery.toLocaleLowerCase())).map((option) => (
            <button type="button" role="option" aria-selected={idOf(option) === String(value || '')} key={idOf(option)} onClick={() => selectOption(option)}>{labelOf(option, labelField)}</button>
          ))}
          {!loading && !requestError && !options.length && <span>No matching options.</span>}
          {requestError && <ErrorState title="Options unavailable">{requestError}</ErrorState>}
        </div>
      )}
      {error ? <span className="field-error">{error}</span> : hint && <span className="field-hint">{hint}</span>}
    </div>
  )
}
