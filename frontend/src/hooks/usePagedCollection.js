import { useCallback, useEffect, useMemo, useState } from 'react'
import api from '../services/api'

export default function usePagedCollection(path, params, limit, refreshKey = 0, mapRecord = (record) => record) {
  const [page, setPage] = useState(1)
  const [data, setData] = useState([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [summary, setSummary] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const paramsKey = useMemo(() => JSON.stringify(params), [params])

  const reload = useCallback(() => setRevision((current) => current + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    const query = JSON.parse(paramsKey)
    setLoading(true)
    setError('')
    api.get(path, { params: { ...query, page, limit }, signal: controller.signal })
      .then(({ data: result }) => {
        if (controller.signal.aborted) return
        const nextTotalPages = Math.max(1, Number(result.totalPages) || 1)
        if (page > nextTotalPages) {
          setPage(nextTotalPages)
          return
        }
        setData(Array.isArray(result.data) ? result.data.map(mapRecord) : [])
        setTotal(Number(result.total) || 0)
        setTotalPages(nextTotalPages)
        setSummary(result.summary || {})
      })
      .catch((requestError) => {
        if (!['CanceledError', 'AbortError'].includes(requestError.name)) {
          setError(requestError.response?.data?.message || 'Records could not be loaded.')
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [path, paramsKey, page, limit, refreshKey, revision, mapRecord])

  const start = total ? (page - 1) * limit + 1 : 0
  const end = Math.min(page * limit, total)
  return { data, total, totalPages, summary, loading, error, page, setPage, reload, start, end }
}
