import { initialCompanies } from './companiesData'

export const contactStatuses = ['Active', 'New', 'Inactive']

const contactProfiles = [
  { firstName: 'Nia', lastName: 'Brooks', phone: '(555) 010-0101', status: 'Active', notes: 'Illustrative primary account contact.' },
  { firstName: 'Owen', lastName: 'Zhang', phone: '(555) 010-0102', status: 'New', notes: 'Illustrative operations stakeholder.' },
  { firstName: 'Elena', lastName: 'Park', phone: '(555) 010-0103', status: 'Active', notes: 'Illustrative business development contact.' },
  { firstName: 'Amara', lastName: 'Ellis', phone: '(555) 010-0104', status: 'Active', notes: 'Illustrative marketing stakeholder.' },
  { firstName: 'Theo', lastName: 'Martin', phone: '(555) 010-0105', status: 'Inactive', notes: 'Illustrative account contact.' },
  { firstName: 'Iris', lastName: 'Campbell', phone: '(555) 010-0106', status: 'New', notes: 'Illustrative practice lead.' },
  { firstName: 'Malik', lastName: 'Reed', phone: '(555) 010-0107', status: 'Active', notes: 'Illustrative company contact.' },
  { firstName: 'Sofia', lastName: 'Patel', phone: '(555) 010-0108', status: 'Active', notes: 'Illustrative company contact.' },
  { firstName: 'Lucas', lastName: 'Kim', phone: '(555) 010-0109', status: 'New', notes: 'Illustrative company contact.' },
  { firstName: 'Maya', lastName: 'Foster', phone: '(555) 010-0110', status: 'Active', notes: 'Illustrative company contact.' },
  { firstName: 'Evan', lastName: 'Price', phone: '(555) 010-0111', status: 'Inactive', notes: 'Illustrative company contact.' },
  { firstName: 'Zara', lastName: 'Cole', phone: '(555) 010-0112', status: 'Active', notes: 'Illustrative company contact.' },
]

// Generate one fictional contact per sample company; companyId is the relationship key.
export const initialContacts = initialCompanies.map((company, index) => {
  const profile = contactProfiles[index]
  const companyContact = company.contacts[0]
  return {
    id: companyContact?.id || `demo-contact-${String(index + 1).padStart(3, '0')}`,
    firstName: profile.firstName,
    lastName: profile.lastName,
    jobTitle: companyContact?.title || 'Business Contact',
    email: companyContact?.email || `${profile.firstName.toLowerCase()}.${profile.lastName.toLowerCase()}@${company.website.replace(/^https?:\/\//, '')}`,
    phone: profile.phone,
    companyId: company.id,
    location: company.location,
    status: profile.status,
    notes: profile.notes,
    lastActivity: company.lastActivity,
    interactions: [{ id: `${companyContact?.id || company.id}-interaction-1`, title: 'Illustrative account activity recorded', date: company.lastActivity }],
  }
})
