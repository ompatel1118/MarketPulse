import { useRef, useState } from 'react'
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import ConfirmationDialog from '../components/ConfirmationDialog'
import CampaignForm from '../components/campaigns/CampaignForm'
import Modal from '../components/Modal'
import Table from '../components/Table'
import Toast from '../components/Toast'
import { Badge, Button, EmptyState, PageHeader, Select } from '../components/UI'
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
  const {
    campaigns, campaignAccounts, companies, contacts,
    updateCampaign, updateCampaignStatus, updateCampaignAccountStatus, removeCampaign,
  } = useOutletContext()
  const campaign = campaigns.find((item) => item.id === campaignId)
  const [isEditing, setIsEditing] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)
  const [accountStatusMessage, setAccountStatusMessage] = useState('')
  const accounts = campaignAccounts.filter((account) => account.campaignId === campaignId)
  const accountCount = campaign ? getCampaignAccountCount(campaign.id, campaignAccounts, companies) : 0
  const contactCount = campaign ? getCampaignContactCount(campaign.id, campaignAccounts, contacts) : 0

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
    } catch (error) { notify(error.response?.data?.message || 'Campaign could not be deleted.', 'error') }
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
        <Select aria-label={`Change account status for ${account.company?.name || 'unavailable company'}`} value={account.status} onChange={(event) => changeAccountStatus(account.id, event.target.value)}>
          {campaignAccountStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
        </Select>
      </div>
    ) },
  ]

  return (
    <div className="campaign-detail-page">
      <PageHeader
        eyebrow="Marketing · Campaigns"
        title={campaign.name}
        description="Saved campaign plan and associated company accounts."
        actions={<div className="campaign-detail-actions"><Link className="button button-secondary" to="/campaigns">Back to campaigns</Link><Button variant="secondary" onClick={() => setIsEditing(true)}>Edit</Button><Button variant="danger" onClick={() => setIsDeleteOpen(true)}>Delete</Button></div>}
      />
      <p className="companies-demo-note" role="note"><span>Campaign details are saved. Status changes do not launch or send messages.</span></p>
      {toast && <div className="companies-toast"><Toast message={toast.message} tone={toast.tone} /></div>}

      <section className="campaign-detail-summary" aria-label="Illustrative campaign summary">
        <article><span>Campaign status</span><Badge tone={campaignStatusTone(campaign.status)}>{campaign.status}</Badge><Select label="Change local status" aria-label="Change campaign status" value={campaign.status} onChange={(event) => changeStatus(event.target.value)}><option value="Draft">Draft</option><option value="Active">Active</option><option value="Completed">Completed</option></Select></article>
        <article><span>Associated company accounts</span><strong>{accountCount}</strong></article>
        <article><span>Known contacts at these accounts</span><strong>{contactCount}</strong></article>
        <article><span>Campaign dates</span><strong>{formatCampaignDate(campaign.startDate)} – {formatCampaignDate(campaign.endDate)}</strong></article>
      </section>

      <section className="company-detail-panel campaign-overview-panel" aria-labelledby="campaign-overview-title">
        <div className="company-detail-panel-heading"><div><h2 id="campaign-overview-title">Campaign overview</h2><p>Audience criteria follow the existing campaign schema.</p></div><Badge tone="neutral">Campaign plan</Badge></div>
        <dl className="campaign-detail-fields">
          <div><dt>Description</dt><dd>{campaign.description || 'No illustrative description provided.'}</dd></div>
          <div><dt>Campaign owner</dt><dd>{campaign.ownerLabel || 'Owner unavailable'} <small>(illustrative label)</small></dd></div>
          <div><dt>Target industry</dt><dd>{campaign.targetIndustry || 'Any industry'}</dd></div>
          <div><dt>Target location</dt><dd>{campaign.targetLocation || 'All locations'}</dd></div>
          <div><dt>Target company sizes</dt><dd>{getAudienceSizeLabel(campaign)}</dd></div>
          <div><dt>Minimum intent score</dt><dd>{campaign.minIntentScore ?? 0} / 100</dd></div>
          <div><dt>Created</dt><dd>{formatCampaignTimestamp(campaign.createdAt)}</dd></div>
          <div><dt>Last updated</dt><dd>{formatCampaignTimestamp(campaign.updatedAt)}</dd></div>
        </dl>
      </section>

      <section className="company-detail-panel campaign-account-panel" aria-labelledby="campaign-accounts-title">
        <div className="company-detail-panel-heading"><div><h2 id="campaign-accounts-title">Target company accounts</h2><p>CampaignAccount-style links point to existing company IDs. Known contacts are shown for context, not as recipients.</p></div><Badge tone="neutral">{accounts.length} {accounts.length === 1 ? 'link' : 'links'}</Badge></div>
        <p className="campaign-account-feedback" aria-live="polite">{accountStatusMessage}</p>
        <div className="campaign-table-wrap"><Table columns={accountColumns} rows={accountRows} caption="Company accounts associated with the campaign, known contacts, and illustrative account status." emptyMessage="No companies are associated with this campaign yet. Use Edit to select existing companies." /></div>
      </section>

      <div className="campaign-history-grid">
        <section className="company-detail-panel" aria-labelledby="campaign-status-history-title">
          <div className="company-detail-panel-heading"><div><h2 id="campaign-status-history-title">Status history</h2><p>Illustrative local workflow changes.</p></div></div>
          {campaign.statusHistory?.length ? <ol className="campaign-history-list">{campaign.statusHistory.map((item) => <li key={item.id}><span className="campaign-history-marker" aria-hidden="true" /><div><strong>{item.title}</strong><Badge tone={campaignStatusTone(item.status)}>{item.status}</Badge><time>{formatCampaignTimestamp(item.date)}</time></div></li>)}</ol> : <EmptyState title="No status history">No sample status changes are listed.</EmptyState>}
        </section>
        <section className="company-detail-panel" aria-labelledby="campaign-activity-title">
          <div className="company-detail-panel-heading"><div><h2 id="campaign-activity-title">Campaign activity</h2><p>Sample record activity only; it does not reflect messages sent.</p></div></div>
          {campaign.activityHistory?.length ? <ol className="company-detail-activity-list">{campaign.activityHistory.map((item) => <li key={item.id}><strong>{item.title}</strong><time>{formatCampaignTimestamp(item.date)}</time></li>)}</ol> : <EmptyState title="No illustrative activity">No sample campaign activity is available.</EmptyState>}
        </section>
      </div>

      <Modal open={isEditing} title="Edit campaign" onClose={() => setIsEditing(false)}>
        {isEditing && <CampaignForm key={campaign.id} campaign={campaign} companies={companies} targetCompanyIds={accounts.filter((account) => companies.some((company) => company.id === account.companyId)).map((account) => account.companyId)} onSave={saveCampaign} onCancel={() => setIsEditing(false)} />}
      </Modal>
      <ConfirmationDialog open={isDeleteOpen} title="Delete campaign?" message={`This removes ${campaign.name} and its local account links from the current browser session only.`} confirmLabel="Delete campaign" destructive onConfirm={confirmDelete} onCancel={() => setIsDeleteOpen(false)} />
    </div>
  )
}
