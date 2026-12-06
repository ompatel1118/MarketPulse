import { initialCompanies } from './companiesData'
import { initialContacts } from './contactsData'
import { calculateIllustrativeIntentScore, intentActivityLabels } from '../utils/leadUtils'

const leadProfiles = [
  { name: 'Northstar Platform Evaluation', status: 'New', source: 'Website', assignedRep: 'Jordan Lee', expectedValue: 48000, notes: 'Illustrative enterprise evaluation.', events: [['homepage_visit', 4], ['product_visit', 3], ['pricing_visit', 2], ['repeated_visit', 1]] },
  { name: 'Meridian Research Expansion', status: 'Contacted', source: 'Campaign', assignedRep: 'Casey Morgan', expectedValue: 72000, notes: 'Illustrative research-team opportunity.', events: [['brochure_download', 5], ['pricing_visit', 3], ['contact_form_submission', 2], ['repeated_visit', 1]] },
  { name: 'Westline Operations Suite', status: 'Qualified', source: 'Manual', assignedRep: 'Riley Chen', expectedValue: 96000, notes: 'Illustrative multi-site evaluation.', events: [['homepage_visit', 5], ['contact_form_submission', 3], ['repeated_visit', 2], ['pricing_visit', 1]] },
  { name: 'Cedar Peak Analytics Review', status: 'Proposal', source: 'Website', assignedRep: 'Avery Patel', expectedValue: 64000, notes: 'Illustrative analytics proposal.', events: [['pricing_visit', 4], ['brochure_download', 3], ['repeated_visit', 2]] },
  { name: 'Solstice Routing Pilot', status: 'New', source: 'Manual', assignedRep: 'Jordan Lee', expectedValue: 28500, notes: 'Illustrative routing pilot.', events: [['homepage_visit', 3], ['product_visit', 2]] },
  { name: 'Altitude Advisory Renewal', status: 'Negotiation', source: 'Campaign', assignedRep: 'Casey Morgan', expectedValue: 52000, notes: 'Illustrative advisory renewal.', events: [['contact_form_submission', 3], ['product_visit', 2], ['repeated_visit', 1]] },
  { name: 'Blue Mesa Retail Rollout', status: 'Converted', source: 'Website', assignedRep: 'Riley Chen', expectedValue: 112000, notes: 'Illustrative converted rollout.', events: [['homepage_visit', 6], ['product_visit', 5], ['brochure_download', 4], ['pricing_visit', 3], ['repeated_visit', 2], ['repeated_visit', 1]] },
  { name: 'Harborlight Market Review', status: 'Qualified', source: 'Campaign', assignedRep: 'Avery Patel', expectedValue: 37500, notes: 'Illustrative market review.', events: [['product_visit', 4], ['pricing_visit', 3], ['contact_form_submission', 2], ['repeated_visit', 1]] },
  { name: 'Alder Finch Workspace', status: 'Lost', source: 'Manual', assignedRep: 'Jordan Lee', expectedValue: 18000, notes: 'Illustrative opportunity marked lost.', events: [['homepage_visit', 4], ['brochure_download', 3], ['repeated_visit', 2], ['repeated_visit', 1]] },
  { name: 'Juniper Ridge Modernization', status: 'Contacted', source: 'Website', assignedRep: 'Casey Morgan', expectedValue: 83500, notes: 'Illustrative modernization discussion.', events: [] },
  { name: 'Redfern Data Program', status: 'Proposal', source: 'Campaign', assignedRep: 'Riley Chen', expectedValue: 127500, notes: 'Illustrative data-program proposal.', events: [['homepage_visit', 7], ['product_visit', 6], ['pricing_visit', 5], ['brochure_download', 4], ['contact_form_submission', 3], ['repeated_visit', 2], ['repeated_visit', 1]] },
  { name: 'Silverline Care Network', status: 'Converted', source: 'Manual', assignedRep: 'Avery Patel', expectedValue: 89500, notes: 'Illustrative care-network conversion.', events: [['brochure_download', 5], ['pricing_visit', 4], ['contact_form_submission', 3]] },
]

function dateDaysBefore(value, daysBefore) {
  const date = new Date(value)
  date.setUTCDate(date.getUTCDate() - daysBefore)
  return date.toISOString()
}

// Fictional preview leads reference shared sample IDs. Their score is derived
// only from these illustrative events and is never live tracking data.
export const initialLeads = leadProfiles.map((profile, index) => {
  const company = initialCompanies[index]
  const contact = initialContacts.find((item) => item.companyId === company.id)
  const baseDate = company.lastActivity
  const activityHistory = profile.events.map(([eventType, daysBefore], eventIndex) => ({
    id: `demo-lead-${String(index + 1).padStart(3, '0')}-activity-${eventIndex + 1}`,
    eventType,
    title: intentActivityLabels[eventType] || 'Illustrative activity',
    date: dateDaysBefore(baseDate, daysBefore),
  })).sort((first, second) => Date.parse(second.date) - Date.parse(first.date))
  const statusHistory = [{
    id: `demo-lead-${String(index + 1).padStart(3, '0')}-status-current`,
    status: profile.status,
    date: baseDate,
    title: `Illustrative lead status: ${profile.status}`,
  }]
  if (profile.status !== 'New') {
    statusHistory.push({
      id: `demo-lead-${String(index + 1).padStart(3, '0')}-status-prior`,
      status: 'New',
      date: dateDaysBefore(baseDate, 7),
      title: 'Illustrative lead created as New',
    })
  }

  return {
    id: `demo-lead-${String(index + 1).padStart(3, '0')}`,
    name: profile.name,
    companyId: company.id,
    contactId: contact?.id || '',
    email: contact?.email || '',
    phone: contact?.phone || '',
    source: profile.source,
    status: profile.status,
    assignedRep: profile.assignedRep,
    intentScore: calculateIllustrativeIntentScore(activityHistory),
    expectedValue: profile.expectedValue,
    notes: profile.notes,
    lastActivity: activityHistory[0]?.date || null,
    activityHistory,
    statusHistory: statusHistory.sort((first, second) => Date.parse(second.date) - Date.parse(first.date)),
  }
})
