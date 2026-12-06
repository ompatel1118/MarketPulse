import api from './api'

export async function fetchAllRecords(path, params = {}, signal) {
  const records = []
  let page = 1
  let totalPages = 1
  do {
    const { data } = await api.get(path, { params: { ...params, page, limit: 100 }, signal })
    if (!Array.isArray(data.data)) throw new Error('The server returned an invalid collection response')
    records.push(...data.data)
    totalPages = Math.max(Number(data.totalPages) || 1, 1)
    page += 1
    if (page > 101) throw new Error('The collection is too large to load in one view. Refine the server-side filters.')
  } while (page <= totalPages)
  return records
}

export const recordId = (value) => String(value?._id || value?.id || value || '')
