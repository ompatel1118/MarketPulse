export const dashboardMetrics = [
  { label: 'Total Companies', value: '1,284', detail: 'Illustrative accounts', icon: 'building', tone: 'blue', path: '/companies' },
  { label: 'Total Contacts', value: '8,612', detail: 'Illustrative people', icon: 'users', tone: 'navy', path: '/contacts' },
  { label: 'Active Leads', value: '246', detail: 'Illustrative open leads', icon: 'target', tone: 'green', path: '/leads' },
  { label: 'High-Intent Accounts', value: '38', detail: 'Illustrative signal set', icon: 'chart', tone: 'amber', path: '/companies' },
  { label: 'Active Campaigns', value: '12', detail: 'Illustrative campaigns', icon: 'campaign', tone: 'blue', path: '/campaigns' },
  { label: 'Conversion Rate', value: '18.6%', detail: 'Illustrative sample rate', icon: 'check', tone: 'green', path: '/analytics' },
]

export const leadPipeline = [
  { status: 'New', leads: 84 },
  { status: 'Qualified', leads: 61 },
  { status: 'Discovery', leads: 43 },
  { status: 'Proposal', leads: 28 },
  { status: 'Won', leads: 17 },
]

export const leadGenerationByRange = {
  '30d': [
    { month: 'Wk 1', leads: 28 }, { month: 'Wk 2', leads: 34 }, { month: 'Wk 3', leads: 31 }, { month: 'Wk 4', leads: 42 },
  ],
  '90d': [
    { month: 'Apr', leads: 98 }, { month: 'May', leads: 112 }, { month: 'Jun', leads: 126 },
  ],
  '12m': [
    { month: 'Jan', leads: 74 }, { month: 'Feb', leads: 82 }, { month: 'Mar', leads: 91 }, { month: 'Apr', leads: 98 },
    { month: 'May', leads: 112 }, { month: 'Jun', leads: 126 }, { month: 'Jul', leads: 118 }, { month: 'Aug', leads: 139 },
    { month: 'Sep', leads: 144 }, { month: 'Oct', leads: 157 }, { month: 'Nov', leads: 163 }, { month: 'Dec', leads: 181 },
  ],
}

export const industryBreakdown = [
  { industry: 'Technology', companies: 32, color: 'var(--brand-blue)' },
  { industry: 'Manufacturing', companies: 25, color: 'var(--brand-navy-raised)' },
  { industry: 'Financial services', companies: 19, color: 'var(--status-success)' },
  { industry: 'Healthcare', companies: 14, color: 'var(--status-warning)' },
  { industry: 'Other', companies: 10, color: 'var(--border-strong)' },
]

export const campaignPerformance = [
  { campaign: 'Spring launch', leads: 48, engagements: 126 },
  { campaign: 'Product update', leads: 36, engagements: 98 },
  { campaign: 'Industry brief', leads: 29, engagements: 82 },
  { campaign: 'Partner series', leads: 21, engagements: 64 },
]

export const highIntentCompanies = [
  { id: 'demo-company-1', name: 'Northstar Systems', industry: 'Technology', location: 'Austin, TX', score: 94, status: 'Engaged', tone: 'green', activity: 'Pricing page viewed', path: '/companies' },
  { id: 'demo-company-2', name: 'Meridian Labs', industry: 'Healthcare', location: 'Boston, MA', score: 89, status: 'New', tone: 'blue', activity: 'Product page viewed', path: '/companies' },
  { id: 'demo-company-3', name: 'Westline Group', industry: 'Manufacturing', location: 'Denver, CO', score: 84, status: 'Review', tone: 'amber', activity: 'Guide downloaded', path: '/companies' },
  { id: 'demo-company-4', name: 'Cedar Peak Finance', industry: 'Financial services', location: 'Chicago, IL', score: 81, status: 'Engaged', tone: 'green', activity: 'Campaign response', path: '/companies' },
]

export const recentActivity = [
  { id: 'demo-activity-1', icon: 'building', title: 'Company page viewed', entity: 'Northstar Systems', time: 'Today · 10:42 AM', path: '/companies', tone: 'blue' },
  { id: 'demo-activity-2', icon: 'chart', title: 'Pricing page visited', entity: 'Meridian Labs', time: 'Today · 9:18 AM', path: '/companies', tone: 'green' },
  { id: 'demo-activity-3', icon: 'campaign', title: 'Brochure downloaded', entity: 'Westline Group', time: 'Yesterday · 4:06 PM', path: '/companies', tone: 'amber' },
  { id: 'demo-activity-4', icon: 'target', title: 'New lead created', entity: 'Sample lead', time: 'Yesterday · 2:31 PM', path: '/leads', tone: 'blue' },
  { id: 'demo-activity-5', icon: 'users', title: 'Campaign engagement recorded', entity: 'Cedar Peak Finance', time: 'Yesterday · 11:05 AM', path: '/campaigns', tone: 'navy' },
]
