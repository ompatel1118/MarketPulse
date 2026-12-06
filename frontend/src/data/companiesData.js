export const companyStatuses = ['Active', 'Prospect', 'Inactive']

export const companyIndustries = [
  'Energy',
  'Financial Services',
  'Healthcare',
  'Logistics',
  'Manufacturing',
  'Professional Services',
  'Retail',
  'Technology',
]

export const companySizes = ['1-10', '11-50', '51-200', '201-500', '501-1,000', '1,001+']

// Fictional local records for the Companies UI preview. Never treat these as customer data.
export const initialCompanies = [
  {
    id: 'demo-co-001', name: 'Northstar Systems', industry: 'Technology', website: 'https://northstar.example', location: 'Austin, TX', companySize: '201-500', status: 'Active', intentScore: 94, lastActivity: '2026-12-04T10:42:00Z', activityLabel: 'Pricing page viewed', description: 'Illustrative enterprise software account.',
    contacts: [{ id: 'demo-contact-001', name: 'Nia Brooks', title: 'Sales Director', email: 'nia.brooks@northstar.example' }],
    recentActivity: [{ id: 'demo-event-001', title: 'Pricing page viewed', date: '2026-12-04T10:42:00Z' }, { id: 'demo-event-002', title: 'Company profile reviewed', date: '2026-12-03T14:18:00Z' }],
  },
  {
    id: 'demo-co-002', name: 'Meridian Labs', industry: 'Healthcare', website: 'https://meridianlabs.example', location: 'Boston, MA', companySize: '51-200', status: 'Prospect', intentScore: 89, lastActivity: '2026-12-04T09:18:00Z', activityLabel: 'Product page viewed', description: 'Illustrative healthcare research organization.',
    contacts: [{ id: 'demo-contact-002', name: 'Owen Zhang', title: 'Operations Lead', email: 'owen.zhang@meridianlabs.example' }],
    recentActivity: [{ id: 'demo-event-003', title: 'Product page viewed', date: '2026-12-04T09:18:00Z' }, { id: 'demo-event-004', title: 'Campaign email opened', date: '2026-12-02T16:05:00Z' }],
  },
  {
    id: 'demo-co-003', name: 'Westline Group', industry: 'Manufacturing', website: 'https://westline.example', location: 'Denver, CO', companySize: '501-1,000', status: 'Prospect', intentScore: 84, lastActivity: '2026-12-03T16:06:00Z', activityLabel: 'Guide downloaded', description: 'Illustrative industrial manufacturing group.',
    contacts: [{ id: 'demo-contact-003', name: 'Elena Park', title: 'Business Development', email: 'elena.park@westline.example' }],
    recentActivity: [{ id: 'demo-event-005', title: 'Guide downloaded', date: '2026-12-03T16:06:00Z' }, { id: 'demo-event-006', title: 'Company profile viewed', date: '2026-12-01T11:24:00Z' }],
  },
  {
    id: 'demo-co-004', name: 'Cedar Peak Finance', industry: 'Financial Services', website: 'https://cedarpeak.example', location: 'Chicago, IL', companySize: '51-200', status: 'Active', intentScore: 81, lastActivity: '2026-12-03T11:05:00Z', activityLabel: 'Campaign response', description: 'Illustrative financial services firm.',
    contacts: [{ id: 'demo-contact-004', name: 'Amara Ellis', title: 'Marketing Manager', email: 'amara.ellis@cedarpeak.example' }],
    recentActivity: [{ id: 'demo-event-007', title: 'Campaign response recorded', date: '2026-12-03T11:05:00Z' }, { id: 'demo-event-008', title: 'Solution brief viewed', date: '2026-12-02T09:40:00Z' }],
  },
  {
    id: 'demo-co-005', name: 'Solstice Freight', industry: 'Logistics', website: 'https://solsticefreight.example', location: 'Dallas, TX', companySize: '201-500', status: 'Active', intentScore: 77, lastActivity: '2026-12-02T15:27:00Z', activityLabel: 'Case study viewed', description: 'Illustrative regional freight and logistics provider.',
    contacts: [{ id: 'demo-contact-005', name: 'Theo Martin', title: 'Account Executive', email: 'theo.martin@solsticefreight.example' }],
    recentActivity: [{ id: 'demo-event-009', title: 'Case study viewed', date: '2026-12-02T15:27:00Z' }],
  },
  {
    id: 'demo-co-006', name: 'Altitude Works', industry: 'Professional Services', website: 'https://altitudeworks.example', location: 'Portland, OR', companySize: '11-50', status: 'Prospect', intentScore: 72, lastActivity: '2026-12-02T12:31:00Z', activityLabel: 'Webinar registered', description: 'Illustrative business advisory practice.',
    contacts: [{ id: 'demo-contact-006', name: 'Iris Campbell', title: 'Practice Lead', email: 'iris.campbell@altitudeworks.example' }],
    recentActivity: [{ id: 'demo-event-010', title: 'Webinar registration started', date: '2026-12-02T12:31:00Z' }],
  },
  {
    id: 'demo-co-007', name: 'Blue Mesa Retail', industry: 'Retail', website: 'https://bluemesaretail.example', location: 'Phoenix, AZ', companySize: '51-200', status: 'Active', intentScore: 68, lastActivity: '2026-12-01T14:12:00Z', activityLabel: 'Newsletter clicked', description: 'Illustrative multi-location retail group.',
    contacts: [{ id: 'demo-contact-007', name: 'Jules Rivera', title: 'Digital Programs', email: 'jules.rivera@bluemesaretail.example' }],
    recentActivity: [{ id: 'demo-event-011', title: 'Newsletter link clicked', date: '2026-12-01T14:12:00Z' }],
  },
  {
    id: 'demo-co-008', name: 'Harborlight Energy', industry: 'Energy', website: 'https://harborlightenergy.example', location: 'Seattle, WA', companySize: '501-1,000', status: 'Inactive', intentScore: 58, lastActivity: '2026-11-29T08:54:00Z', activityLabel: 'Company page viewed', description: 'Illustrative clean energy services provider.',
    contacts: [{ id: 'demo-contact-008', name: 'Sam Patel', title: 'Commercial Lead', email: 'sam.patel@harborlightenergy.example' }],
    recentActivity: [{ id: 'demo-event-012', title: 'Company page viewed', date: '2026-11-29T08:54:00Z' }],
  },
  {
    id: 'demo-co-009', name: 'Alder and Finch', industry: 'Professional Services', website: 'https://alderfinch.example', location: 'New York, NY', companySize: '1-10', status: 'Prospect', intentScore: 54, lastActivity: '2026-11-28T13:20:00Z', activityLabel: 'Article viewed', description: 'Illustrative independent strategy consultancy.',
    contacts: [{ id: 'demo-contact-009', name: 'Maya Chen', title: 'Partner', email: 'maya.chen@alderfinch.example' }],
    recentActivity: [{ id: 'demo-event-013', title: 'Industry article viewed', date: '2026-11-28T13:20:00Z' }],
  },
  {
    id: 'demo-co-010', name: 'Juniper Ridge Manufacturing', industry: 'Manufacturing', website: 'https://juniperridge.example', location: 'Minneapolis, MN', companySize: '201-500', status: 'Active', intentScore: 49, lastActivity: '2026-11-27T10:15:00Z', activityLabel: 'Resource page viewed', description: 'Illustrative components manufacturing company.',
    contacts: [{ id: 'demo-contact-010', name: 'Drew Okafor', title: 'Sales Operations', email: 'drew.okafor@juniperridge.example' }],
    recentActivity: [{ id: 'demo-event-014', title: 'Resource page viewed', date: '2026-11-27T10:15:00Z' }],
  },
  {
    id: 'demo-co-011', name: 'Redfern Analytics', industry: 'Technology', website: 'https://redfernanalytics.example', location: 'Raleigh, NC', companySize: '51-200', status: 'Prospect', intentScore: 92, lastActivity: '2026-12-04T12:05:00Z', activityLabel: 'Demo request viewed', description: 'Illustrative data analytics software company.',
    contacts: [{ id: 'demo-contact-011', name: 'Avery Johnson', title: 'Growth Lead', email: 'avery.johnson@redfernanalytics.example' }],
    recentActivity: [{ id: 'demo-event-015', title: 'Demo request page viewed', date: '2026-12-04T12:05:00Z' }],
  },
  {
    id: 'demo-co-012', name: 'Silverline Bio', industry: 'Healthcare', website: 'https://silverlinebio.example', location: 'San Diego, CA', companySize: '11-50', status: 'Active', intentScore: 87, lastActivity: '2026-12-03T08:48:00Z', activityLabel: 'Research brief downloaded', description: 'Illustrative life sciences startup.',
    contacts: [{ id: 'demo-contact-012', name: 'Noor Williams', title: 'Research Partnerships', email: 'noor.williams@silverlinebio.example' }],
    recentActivity: [{ id: 'demo-event-016', title: 'Research brief downloaded', date: '2026-12-03T08:48:00Z' }],
  },
]

export const highIntentThreshold = 80
