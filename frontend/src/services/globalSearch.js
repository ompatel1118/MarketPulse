const searchSources = [
  {
    type: 'Company',
    endpoint: '/api/companies',
    map: (record) => ({
      label: record.name,
      detail: [record.industry, record.location].filter(Boolean).join(' · '),
      path: `/companies/${record._id || record.id}`
    })
  },
  {
    type: 'Contact',
    endpoint: '/api/contacts',
    map: (record) => ({
      label: `${record.firstName || ''} ${record.lastName || ''}`.trim(),
      detail: [record.jobTitle || record.designation, record.companyId?.name].filter(Boolean).join(' · '),
      path: `/contacts/${record._id || record.id}`
    })
  },
  {
    type: 'Lead',
    endpoint: '/api/leads',
    map: (record) => ({
      label: record.title,
      detail: [record.status, record.companyId?.name].filter(Boolean).join(' · '),
      path: `/leads/${record._id || record.id}`
    })
  },
  {
    type: 'Campaign',
    endpoint: '/api/campaigns',
    map: (record) => ({
      label: record.name,
      detail: record.status ? `Campaign · ${record.status}` : 'Campaign',
      path: `/campaigns/${record._id || record.id}`
    })
  }
];

export async function searchWorkspace(api, search, signal) {
  const query = search.trim().slice(0, 100);
  if (query.length < 2) return { results: [], hasFailures: false };

  const responses = await Promise.allSettled(searchSources.map(({ endpoint }) => (
    api.get(endpoint, { params: { search: query, limit: 2, page: 1 }, signal })
  )));
  const results = [];

  responses.forEach((response, index) => {
    if (response.status !== 'fulfilled') return;
    const source = searchSources[index];
    const records = response.value.data?.data;
    if (!Array.isArray(records)) return;
    records.forEach((record) => {
      const recordId = record._id || record.id;
      if (!recordId) return;
      const result = source.map(record);
      if (result.label && result.path) {
        results.push({ ...result, type: source.type, id: `${source.type}-${recordId}` });
      }
    });
  });

  return {
    results: results.slice(0, 8),
    hasFailures: responses.some((response) => response.status === 'rejected')
  };
}
