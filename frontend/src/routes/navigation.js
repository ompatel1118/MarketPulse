export const navigationGroups = [
  {
    label: 'Overview',
    items: [
      { path: '/dashboard', label: 'Dashboard', icon: 'grid', subtitle: 'Saved account, pipeline, and follow-up activity.' },
    ],
  },
  {
    label: 'Sales',
    items: [
      { path: '/companies', label: 'Companies', icon: 'building', subtitle: 'Manage saved company accounts and review tracked intent signals.' },
      { path: '/contacts', label: 'Contacts', icon: 'users', subtitle: 'Manage saved contacts and their company relationships.' },
      { path: '/leads', label: 'Leads', icon: 'target', subtitle: 'Qualify opportunities, manage pipeline progress, and coordinate sales follow-up.' },
      { path: '/tasks', label: 'Tasks', icon: 'check', subtitle: 'Assign and track follow-up work.' },
    ],
  },
  {
    label: 'Marketing',
    items: [
      { path: '/campaigns', label: 'Campaigns', icon: 'campaign', subtitle: 'Coordinate campaign plans and the company accounts associated with them.' },
    ],
  },
  {
    label: 'Insights',
    items: [
      { path: '/analytics', label: 'Analytics', icon: 'chart', subtitle: 'Review reports built from saved workspace records.' },
    ],
  },
  {
    label: 'Workspace',
    items: [
      { path: '/notifications', label: 'Notifications', icon: 'bell', subtitle: 'Review and manage your notifications.' },
      { path: '/settings', label: 'Settings', icon: 'settings', subtitle: 'Update your profile, preferences, and password.' },
    ],
  },
]

export const routeMetaByPath = Object.fromEntries(
  navigationGroups.flatMap((group) => group.items.map((item) => [item.path, { ...item, group: group.label }]))
)

routeMetaByPath['/profile'] = {
  path: '/profile',
  label: 'My Profile',
  icon: 'user',
  group: 'Workspace',
  subtitle: 'Review your profile and account settings.',
}

routeMetaByPath['/design-system'] = {
  path: '/design-system',
  label: 'Design system',
  icon: 'grid',
  group: 'Preview',
  subtitle: 'MarketPulse reusable visual components.',
}
