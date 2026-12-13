import api from './api'

export { recordId, mapCompany, mapContact, mapLead, mapCampaign, mapAccount } from './collectionMappers'

export async function searchRecords(path, search, { signal, params = {}, limit = 10 } = {}) {
  const { data } = await api.get(path, { params: { ...params, search: search?.trim() || undefined, page: 1, limit }, signal })
  if (!Array.isArray(data.data)) throw new Error('The server returned an invalid collection response')
  return data.data
}
