import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import ConfirmationDialog from '../components/ConfirmationDialog'
import Icon from '../components/Icon'
import CampaignForm from '../components/campaigns/CampaignForm'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import SearchBar from '../components/SearchBar'
import Table from '../components/Table'
import Toast from '../components/Toast'
import { Badge, Button, PageHeader, Select } from '../components/UI'
import { campaignStatuses } from '../data/campaignOptions'
import { campaignStatusTone, formatCampaignDate, getCampaignAccountCount, getCampaignSummary, getVisibleCampaigns, paginateCampaigns } from '../utils/campaignUtils'

const PAGE_SIZE = 5

function SummaryCard({ label, value, description, icon, tone }) {
  return (
    <article className="campaign-summary-card">
      <div className="campaign-summary-heading"><span>{label}</span><span className={`campaign-summary-icon campaign-icon-${tone}`} aria-hidden="true"><Icon name={icon} size={17} /></span></div>
      <strong>{value}</strong>
      <p>{description}</p>
    </article>
  )
}

function getDateRange(campaign) {
  if (!campaign.startDate && !campaign.endDate) return 'Not scheduled'
  return `${formatCampaignDate(campaign.startDate)} – ${formatCampaignDate(campaign.endDate)}`
}

export default function CampaignsPage() {
  const {
    campaigns, campaignAccounts, companies,
    addCampaign, updateCampaign, updateCampaignStatus, removeCampaign,
  } = useOutletContext()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [industry, setIndustry] = useState('all')
  const [sort, setSort] = useState('name-asc')
  const [page, setPage] = useState(1)
  const [formMode, setFormMode] = useState(null)
  const [selectedCampaign, setSelectedCampaign] = useState(null)
  const [campaignToDelete, setCampaignToDelete] = useState(null)
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)

  const visibleCampaigns = useMemo(
    () => getVisibleCampaigns(campaigns, campaignAccounts, companies, { search, status, industry, sort }),
    [campaigns, campaignAccounts, companies, search, status, industry, sort]
  )
  const pageData = paginateCampaigns(visibleCampaigns, page, PAGE_SIZE)
  const summary = getCampaignSummary(campaigns, campaignAccounts, companies)
  const industries = useMemo(() => [...new Set([
    ...companies.map((company) => company.industry),
    ...campaigns.map((campaign) => campaign.targetIndustry),
  ].filter(Boolean))].sort(), [companies, campaigns])
  const filtersActive = Boolean(search.trim()) || status !== 'all' || industry !== 'all' || sort !== 'name-asc'

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  const notify = (message, tone = 'success') => {
    window.clearTimeout(toastTimer.current)
    setToast({ message, tone })
    toastTimer.current = window.setTimeout(() => setToast(null), 4500)
  }

  const resetFilters = () => {
    setSearch('')
    setStatus('all')
    setIndustry('all')
    setSort('name-asc')
    setPage(1)
  }

  const openEdit = (campaign) => {
    setSelectedCampaign(campaign)
    setFormMode('edit')
  }

  const saveCampaign = async (details) => {
    try {
    if (formMode === 'edit' && selectedCampaign) {
      if (!await updateCampaign(selectedCampaign.id, details)) {
        notify('The campaign could not be updated. Check its status and company links.', 'error')
        return
      }
      notify(`${details.name} was updated.`)
    } else {
      const created = await addCampaign(details)
      if (!created) {
        notify('Choose a valid campaign status.', 'error')
        return
      }
      resetFilters()
      setSearch(details.name)
      notify('Campaign saved. It has not been launched or sent.')
    }
    setFormMode(null)
    setSelectedCampaign(null)
    } catch (error) { notify(error.response?.data?.message || 'Campaign could not be saved.', 'error') }
  }

  const changeCampaignStatus = (campaign, nextStatus) => {
    updateCampaignStatus(campaign.id, nextStatus).then(() => notify(`${campaign.name} status changed to ${nextStatus}. No campaign was launched.`)).catch((error) => notify(error.response?.data?.message || 'Campaign status could not be updated.', 'error'))
  }

  const confirmDelete = () => {
    if (!campaignToDelete) return
    const name = campaignToDelete.name
    const nextPageCount = Math.max(1, Math.ceil((visibleCampaigns.length - 1) / PAGE_SIZE))
    removeCampaign(campaignToDelete.id).then(() => notify(`${name} and its account links were deleted.`)).catch((error) => notify(error.response?.data?.message || 'Campaign could not be deleted.', 'error'))
    setPage((current) => Math.min(current, nextPageCount))
    setCampaignToDelete(null)
  }

  const columns = [
    { key: 'name', label: 'Campaign', render: (campaign) => <div className="campaign-name-cell"><Link className="companies-name-link" to={`/campaigns/${campaign.id}`}>{campaign.name}</Link><span>{campaign.description || 'No description'}</span></div> },
    { key: 'targetIndustry', label: 'Audience', render: (campaign) => <div className="campaign-audience-cell"><strong>{campaign.targetIndustry || 'All industries'}</strong><span>{campaign.targetLocation || 'All locations'} · min score {campaign.minIntentScore}</span></div> },
    { key: 'dates', label: 'Campaign dates', render: (campaign) => <span className="campaign-date-range">{getDateRange(campaign)}</span> },
    { key: 'accounts', label: 'Target accounts', className: 'numeric-cell', render: (campaign) => <strong>{getCampaignAccountCount(campaign.id, campaignAccounts, companies)}</strong> },
    { key: 'status', label: 'Status', render: (campaign) => (
      <div className="campaign-status-control">
        <Badge tone={campaignStatusTone(campaign.status)}>{campaign.status}</Badge>
        <Select className="campaign-status-select-field" aria-label={`Change status for ${campaign.name}`} value={campaign.status} onChange={(event) => changeCampaignStatus(campaign, event.target.value)}>
          {campaignStatuses.map((item) => <option key={item} value={item}>{item}</option>)}
        </Select>
      </div>
    ) },
    { key: 'actions', label: 'Actions', render: (campaign) => (
      <div className="company-row-actions" role="group" aria-label={`Actions for ${campaign.name}`}>
        <Link className="button button-quiet button-small" to={`/campaigns/${campaign.id}`}>View</Link>
        <Button variant="secondary" className="button-small" aria-label={`Edit ${campaign.name}`} onClick={() => openEdit(campaign)}>Edit</Button>
        <Button variant="danger" className="button-small" aria-label={`Delete ${campaign.name}`} onClick={() => setCampaignToDelete(campaign)}>Delete</Button>
      </div>
    ) },
  ]

  return (
    <div className="campaigns-page">
      <PageHeader eyebrow="Marketing · Campaigns" title="Campaigns" description="Plan campaign audiences and coordinate the company accounts associated with each one." actions={<Button onClick={() => { setSelectedCampaign(null); setFormMode('add') }}><span aria-hidden="true">+</span> Create campaign</Button>} />
      <p className="companies-demo-note" role="note"><span>Campaign plans and account associations are loaded from the connected workspace. Saving or changing a status does not send campaign messages.</span></p>

      {toast && <div className="companies-toast"><Toast message={toast.message} tone={toast.tone} /></div>}

      <section className="campaign-summary-grid" aria-label="Illustrative campaign summary">
        <SummaryCard label="Total Campaigns" value={summary.total} description="All sample campaign plans" icon="campaign" tone="blue" />
        <SummaryCard label="Active Campaigns" value={summary.active} description="Status: Active" icon="chart" tone="green" />
        <SummaryCard label="Completed Campaigns" value={summary.completed} description="Status: Completed" icon="check" tone="navy" />
        <SummaryCard label="Draft Campaigns" value={summary.drafts} description="Status: Draft" icon="target" tone="amber" />
        <SummaryCard label="Unique Target Accounts" value={summary.targetedAccounts} description="Existing companies linked to campaigns" icon="building" tone="blue" />
      </section>

      <section className="company-list-panel" aria-labelledby="campaign-list-title">
        <header className="company-list-heading"><div><h2 id="campaign-list-title">Campaign workspace</h2><p>Review campaign plans, audience criteria, account links, and local status.</p></div><Badge tone="neutral">{visibleCampaigns.length} {visibleCampaigns.length === 1 ? 'campaign' : 'campaigns'}</Badge></header>
        <div className="campaign-filter-bar">
          <SearchBar className="campaign-search" label="Search campaigns" placeholder="Campaign name, description, or audience" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} />
          <Select label="Status" aria-label="Filter campaigns by status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}><option value="all">All statuses</option>{campaignStatuses.map((item) => <option key={item} value={item}>{item}</option>)}</Select>
          <Select label="Target industry" aria-label="Filter campaigns by target industry" value={industry} onChange={(event) => { setIndustry(event.target.value); setPage(1) }}><option value="all">All industries</option>{industries.map((item) => <option key={item} value={item}>{item}</option>)}</Select>
          <Select label="Sort by" aria-label="Sort campaigns" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1) }}><option value="name-asc">Name: A to Z</option><option value="name-desc">Name: Z to A</option><option value="start-asc">Start date: oldest</option><option value="start-desc">Start date: newest</option><option value="accounts-desc">Most target accounts</option></Select>
          <Button variant="secondary" className="company-reset-button" onClick={resetFilters} disabled={!filtersActive}>Reset</Button>
        </div>

        <div className="company-results-caption" aria-live="polite"><span>Showing {pageData.start}–{pageData.end} of {visibleCampaigns.length} illustrative campaigns</span><span>Sorted by {sort === 'name-asc' ? 'name A to Z' : sort === 'name-desc' ? 'name Z to A' : sort === 'start-asc' ? 'oldest start date' : sort === 'start-desc' ? 'newest start date' : 'target account count'}</span></div>
        <div className="campaign-table-wrap"><Table columns={columns} rows={pageData.rows} caption="Illustrative campaigns with target audience, dates, associated company count, status, and actions." emptyMessage="No campaigns match these search and filter settings. Reset filters or try another search." /></div>
        <Pagination page={pageData.page} totalPages={pageData.pageCount} onChange={setPage} />
        <p className="campaign-results-footnote">Known contacts at each associated company are shown on campaign details. The campaign-account links represent companies; no individual contact is treated as a campaign recipient.</p>
      </section>

      <Modal open={Boolean(formMode)} title={formMode === 'edit' ? 'Edit campaign' : 'Create campaign'} onClose={() => { setFormMode(null); setSelectedCampaign(null) }}>
        {formMode && <CampaignForm key={`${formMode}-${selectedCampaign?.id || 'new'}`} campaign={formMode === 'edit' ? selectedCampaign : null} companies={companies} targetCompanyIds={campaignAccounts.filter((account) => account.campaignId === selectedCampaign?.id).map((account) => account.companyId)} onSave={saveCampaign} onCancel={() => { setFormMode(null); setSelectedCampaign(null) }} />}
      </Modal>
      <ConfirmationDialog open={Boolean(campaignToDelete)} title="Delete campaign?" message={campaignToDelete ? `This removes ${campaignToDelete.name} and its campaign-account links from this browser session only. It does not change a database record.` : ''} confirmLabel="Delete campaign" destructive onConfirm={confirmDelete} onCancel={() => setCampaignToDelete(null)} />
    </div>
  )
}
