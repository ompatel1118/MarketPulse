import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import ConfirmationDialog from '../components/ConfirmationDialog'
import CampaignForm from '../components/campaigns/CampaignForm'
import Modal from '../components/Modal'
import Table from '../components/Table'
import Toast from '../components/Toast'
import { Badge, Button, EmptyState, PageHeader, Select } from '../components/UI'
import useAuth from '../context/useAuth'
import api from '../services/api'
import { campaignAccountStatuses } from '../data/campaignOptions'
import {
  campaignAccountStatusTone, campaignStatusTone, formatCampaignDate, formatCampaignTimestamp,
  getCampaignAccountCount, getCampaignContactCount,
} from '../utils/campaignUtils'

function getAudienceSizeLabel(campaign) {
  return campaign.targetSizes?.length ? campaign.targetSizes.join(', ') : 'Any size'
}

export default function CampaignDetailPage() {
  const { campaignId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const canManage = ['admin', 'marketing_manager'].includes(user?.role)
  const {
    campaigns, campaignAccounts, companies, contacts,
    updateCampaign, updateCampaignStatus, updateCampaignAccountStatus, launchCampaign, removeCampaign,
  } = useOutletContext()
  const campaign = campaigns.find((item) => item.id === campaignId)
  const [isEditing, setIsEditing] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [launching, setLaunching] = useState(false)
  const [analyticsState, setAnalyticsState] = useState({ campaignId: null, data: null, error: '', loading: false })
  const [analyticsReload, setAnalyticsReload] = useState(0)
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)
  const [accountStatusMessage, setAccountStatusMessage] = useState('')
  const currentCampaignId = campaign?.id
  const accounts = campaignAccounts.filter((account) => account.campaignId === campaignId)
  const accountCount = campaign ? getCampaignAccountCount(campaign.id, campaignAccounts, companies) : 0
  const contactCount = campaign ? getCampaignContactCount(campaign.id, campaignAccounts, contacts) : 0

  useEffect(() => {
    if (!currentCampaignId) return undefined
    const controller = new AbortController()
    api.get(`/api/campaigns/${currentCampaignId}/analytics`, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setAnalyticsState({ campaignId: currentCampaignId, data, error: '', loading: false })
      })
      .catch((error) => {
        if (!controller.signal.aborted && error.name !== 'CanceledError' && error.name !== 'AbortError') setAnalyticsState({ campaignId: currentCampaignId, data: null, error: error.response?.data?.message || 'Campaign metrics could not be loaded.', loading: false })
      })
    return () => controller.abort()
  }, [currentCampaignId, analyticsReload])

  const analytics = analyticsState.campaignId === currentCampaignId ? analyticsState.data : null
  const analyticsError = analyticsState.campaignId === currentCampaignId ? analyticsState.error : ''
  const analyticsLoading = Boolean(currentCampaignId) && (analyticsState.campaignId !== currentCampaignId || analyticsState.loading)
  const retryAnalytics = () => {
    setAnalyticsState({ campaignId: currentCampaignId, data: null, error: '', loading: true })
    setAnalyticsReload((value) => value + 1)
  }

  const notify = (message, tone = 'success') => {
    window.clearTimeout(toastTimer.current)
    setToast({ message, tone })
    toastTimer.current = window.setTimeout(() => setToast(null), 4500)
  }

  if (!campaign) {
    return (
      <div className="campaign-detail-page">
        <PageHeader eyebrow="Marketing · Campaigns" title="Campaign not found" description="This saved campaign is not available." actions={<Link className="button button-secondary" to="/campaigns">Back to campaigns</Link>} />
        <EmptyState title="Campaign unavailable">It may have been archived or removed.</EmptyState>
      </div>
    )
  }

  const saveCampaign = async (details) => {
    try { await updateCampaign(campaign.id, details)
    setIsEditing(false)
    notify(`${details.name} was updated.`)
    } catch (error) { notify(error.response?.data?.message || 'The campaign could not be updated.', 'error') }
  }

  const changeStatus = async (nextStatus) => {
    try { await updateCampaignStatus(campaign.id, nextStatus); notify(`Status changed to ${nextStatus}. No campaign was launched.`) }
    catch (error) { notify(error.response?.data?.message || 'Campaign status could not be updated.', 'error') }
  }

  const changeAccountStatus = async (accountId, status) => {
    try { await updateCampaignAccountStatus(accountId, status); setAccountStatusMessage('Company account status updated.') }
    catch (error) { setAccountStatusMessage(error.response?.data?.message || 'The account status could not be updated.') }
  }

  const confirmDelete = async () => {
    try { await removeCampaign(campaign.id)
    setIsDeleteOpen(false)
    navigate('/campaigns', { replace: true })
    } catch (error) { notify(error.response?.data?.message || 'Campaign could not be archived.', 'error') }
  }

  const handleLaunch = async () => {
    setLaunching(true)
    try {
      const result = await launchCampaign(campaign.id)
      notify(`Matched ${result.totalMatched} target accounts (${result.created} newly added).`)
    } catch (error) {
      notify(error.response?.data?.message || 'Could not match target accounts.', 'error')
    } finally {
      setLaunching(false)
    }
  }

  const accountRows = accounts.map((account) => ({
    ...account,
    company: companies.find((item) => item.id === account.companyId),
    contactCount: contacts.filter((contact) => contact.companyId === account.companyId).length,
  }))

  const accountColumns = [
    { key: 'company', label: 'Company account', render: (account) => account.company
      ? <Link className="companies-name-link" to={`/companies/${account.company.id}`}>{account.company.name}</Link>
      : <span className="campaign-unavailable">Company unavailable</span> },
    { key: 'industry', label: 'Industry', render: (account) => account.company?.industry || 'Not available' },
    { key: 'location', label: 'Location', render: (account) => account.company?.location || 'Not available' },
    { key: 'contactCount', label: 'Known contacts', className: 'numeric-cell' },
    { key: 'status', label: 'Account status', render: (account) => (
      <div className="campaign-account-status-control">
        <Badge tone={campaignAccountStatusTone(account.status)}>{account.status}</Badge>
        {canManage && (
          <Select aria-label={`Change account status for ${account.company?.name || 'unavailable company'}`} value={account.status} onChange={(event) => changeAccountStatus(account.id, event.target.value)}>
            {campaignAccountStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
          </Select>
        )}
      </div>
    ) },
  ]

  return (
    <div className="campaign-detail-page">
      <PageHeader
        eyebrow="Marketing · Campaigns"
        title={campaign.name}
        description="Saved campaign plan and associated company accounts."
        actions={<div className="campaign-detail-actions"><Link className="button button-secondary" to="/campaigns">Back to campaigns</Link>{canManage && <Button variant="secondary" onClick={handleLaunch} disabled={launching}>{launching ? 'Matching…' : 'Match target accounts'}</Button>}{canManage && <Button variant="secondary" onClick={() => setIsEditing(true)}>Edit</Button>}{canManage && <Button variant="danger" onClick={() => setIsDeleteOpen(true)}>Archive</Button>}</div>}
      />
      {toast && <div className="companies-toast"><Toast message={toast.message} tone={toast.tone} /></div>}

      <section className="campaign-detail-summary" aria-label="Campaign summary">
        <article><span>Campaign status</span><Badge tone={campaignStatusTone(campaign.status)}>{campaign.status}</Badge>{canManage && <Select label="Update status" aria-label="Change campaign status" value={campaign.status} onChange={(event) => changeStatus(event.target.value)}><option value="Draft">Draft</option><option value="Active">Active</option><option value="Completed">Completed</option></Select>}</article>
        <article><span>Associated company accounts</span><strong>{accountCount}</strong></article>
        <article><span>Known contacts at these accounts</span><strong>{contactCount}</strong></article>
        <article><span>Campaign dates</span><strong>{formatCampaignDate(campaign.startDate)} – {formatCampaignDate(campaign.endDate)}</strong></article>
        {analytics && (
          <>
            <article><span>Website enquiries</span><strong>{analytics.enquiries ?? 0}</strong></article>
            <article><span>Converted leads</span><strong>{analytics.convertedLeads ?? 0}</strong></article>
            <article><span>Account conversion rate</span><strong>{analytics.conversionRate ?? 0}%</strong></article>
          </>
        )}
        {analyticsError && <div className="auth-notice" role="alert"><span>{analyticsError}</span><Button variant="secondary" onClick={retryAnalytics}>Retry metrics</Button></div>}
        {analyticsLoading && <p className="field-hint" role="status">Loading campaign metrics</p>}
      </section>

      <section className="company-detail-panel campaign-overview-panel" aria-labelledby="campaign-overview-title">
        <div className="company-detail-panel-heading"><div><h2 id="campaign-overview-title">Campaign overview</h2><p>Audience criteria saved for this campaign.</p></div><Badge tone="neutral">Campaign plan</Badge></div>
        <dl className="campaign-detail-fields">
          <div><dt>Description</dt><dd>{campaign.description || 'No description provided.'}</dd></div>
          <div><dt>Campaign owner</dt><dd>{campaign.ownerLabel || 'Owner unavailable'}</dd></div>
          <div><dt>Target industry</dt><dd>{campaign.targetIndustry || 'Any industry'}</dd></div>
          <div><dt>Target location</dt><dd>{campaign.targetLocation || 'All locations'}</dd></div>
          <div><dt>Target company sizes</dt><dd>{getAudienceSizeLabel(campaign)}</dd></div>
          <div><dt>Minimum intent score</dt><dd>{campaign.minIntentScore ?? 0} / 100</dd></div>
          <div><dt>Created</dt><dd>{formatCampaignTimestamp(campaign.createdAt)}</dd></div>
          <div><dt>Last updated</dt><dd>{formatCampaignTimestamp(campaign.updatedAt)}</dd></div>
        </dl>
      </section>

      <section className="company-detail-panel campaign-account-panel" aria-labelledby="campaign-accounts-title">
        <div className="company-detail-panel-heading"><div><h2 id="campaign-accounts-title">Target company accounts</h2><p>Linked company accounts and known contacts for context.</p></div><Badge tone="neutral">{accounts.length} {accounts.length === 1 ? 'link' : 'links'}</Badge></div>
        <p className="campaign-account-feedback" aria-live="polite">{accountStatusMessage}</p>
        <div className="campaign-table-wrap"><Table columns={accountColumns} rows={accountRows} caption="Company accounts associated with the campaign, known contacts, and account status." emptyMessage="No companies are associated with this campaign yet. Use Edit or Match target accounts to associate companies." /></div>
      </section>

      <div className="campaign-history-grid">
        <section className="company-detail-panel" aria-labelledby="campaign-status-history-title">
          <div className="company-detail-panel-heading"><div><h2 id="campaign-status-history-title">Status history</h2><p>Recorded campaign workflow changes.</p></div></div>
          {campaign.statusHistory?.length ? <ol className="campaign-history-list">{campaign.statusHistory.map((item) => <li key={item.id}><span className="campaign-history-marker" aria-hidden="true" /><div><strong>{item.title}</strong><Badge tone={campaignStatusTone(item.status)}>{item.status}</Badge><time>{formatCampaignTimestamp(item.date)}</time></div></li>)}</ol> : <EmptyState title="No status history">No status changes are recorded yet.</EmptyState>}
        </section>
        <section className="company-detail-panel" aria-labelledby="campaign-activity-title">
          <div className="company-detail-panel-heading"><div><h2 id="campaign-activity-title">Campaign activity</h2><p>Recorded updates to this campaign plan.</p></div></div>
          {campaign.activityHistory?.length ? <ol className="campaign-detail-activity-list">{campaign.activityHistory.map((item) => <li key={item.id}><strong>{item.title}</strong><time>{formatCampaignTimestamp(item.date)}</time></li>)}</ol> : <EmptyState title="No campaign activity">No campaign activity is available.</EmptyState>}
        </section>
      </div>

      <Modal open={isEditing} title="Edit campaign" onClose={() => setIsEditing(false)}>
        {isEditing && <CampaignForm key={campaign.id} campaign={campaign} companies={companies} targetCompanyIds={accounts.filter((account) => companies.some((company) => company.id === account.companyId)).map((account) => account.companyId)} onSave={saveCampaign} onCancel={() => setIsEditing(false)} />}
      </Modal>
      <ConfirmationDialog open={isDeleteOpen} title="Archive campaign?" message={`Archive ${campaign.name}? Archived campaigns are hidden from the active workspace.`} confirmLabel="Archive campaign" destructive onConfirm={confirmDelete} onCancel={() => setIsDeleteOpen(false)} />
    </div>
  )
}
