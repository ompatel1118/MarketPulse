import test from 'node:test'
import assert from 'node:assert/strict'
import React, { createElement as h } from 'react'
import { MemoryRouter, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { act, render, screen, waitFor, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { api, deferred, loadComponent } from './componentHarness.js'

const [GlobalSearchModule, DashboardModule, AnalyticsModule, CampaignModule, NotificationsModule, TasksModule, TaskDetailModule, AuthContextModule, AuthProviderModule, ProtectedRouteModule, LoginModule] = await Promise.all([
  loadComponent('/src/components/GlobalSearch.jsx'),
  loadComponent('/src/pages/DashboardPage.jsx'),
  loadComponent('/src/pages/AnalyticsPage.jsx'),
  loadComponent('/src/pages/CampaignDetailPage.jsx'),
  loadComponent('/src/pages/NotificationsPage.jsx'),
  loadComponent('/src/pages/TasksPage.jsx'),
  loadComponent('/src/pages/TaskDetailPage.jsx'),
  loadComponent('/src/context/authContext.js'),
  loadComponent('/src/context/AuthContext.jsx'),
  loadComponent('/src/routes/ProtectedRoute.jsx'),
  loadComponent('/src/pages/auth/LoginPage.jsx'),
])

const GlobalSearch = GlobalSearchModule.default
const DashboardPage = DashboardModule.default
const AnalyticsPage = AnalyticsModule.default
const CampaignDetailPage = CampaignModule.default
const NotificationsPage = NotificationsModule.default
const TasksPage = TasksModule.default
const TaskDetailPage = TaskDetailModule.default
const AuthContext = AuthContextModule.default
const AuthProvider = AuthProviderModule.AuthProvider
const ProtectedRoute = ProtectedRouteModule.default
const LoginPage = LoginModule.default
const response = (data) => ({ data })
const listResponse = (data = []) => response({ data, totalPages: 1 })
const metrics = (companies) => ({
  metrics: { totalCompanies: companies, highIntentCompanies: 0, totalContacts: 0, totalLeads: 0, taskCompletionRate: 0, overdueTasks: 0, unreadNotifications: 0 },
  charts: {}, recentActivity: [], generatedAt: '2026-12-08T00:00:00.000Z', rangeDays: 30
})
const dashboardData = { conversionRate: 0, revenuePipeline: 0, convertedLeads: 0, activeCampaigns: 0, chartData: { companiesByIndustry: [], campaignPerformance: [], highIntentCompanies: [] } }

test('shared API client keeps cookie auth and aborts requests after a bounded wait', () => {
  assert.equal(api.defaults.withCredentials, true)
  assert.equal(api.defaults.timeout, 15_000)
})

function LocationProbe() {
  const location = useLocation()
  return h('output', { 'data-testid': 'current-location' }, location.pathname)
}

function AuthHarness() {
  return h(MemoryRouter, { initialEntries: ['/private'] },
    h(AuthProvider, null,
      h(LocationProbe),
      h(Routes, null,
        h(Route, { path: '/login', element: h(LoginPage) }),
        h(Route, { element: h(ProtectedRoute) }, h(Route, { path: '/private', element: h('h1', null, 'Private workspace') }))
      )
    )
  )
}

test('AuthProvider shows session loading, restores an authenticated session, and handles session expiration', async () => {
  api.get = async (endpoint) => {
    assert.equal(endpoint, '/api/auth/me')
    return response({ user: { _id: 'user-1', role: 'sales_rep', name: 'Avery' } })
  }
  render(h(AuthHarness))
  assert.ok(screen.getByText('Checking your session'))
  await screen.findByRole('heading', { name: 'Private workspace' })
  assert.equal(JSON.parse(sessionStorage.getItem('marketpulse_user'))._id, 'user-1')

  act(() => window.dispatchEvent(new CustomEvent('marketpulse:session-expired')))
  await waitFor(() => assert.equal(screen.getByTestId('current-location').textContent, '/login'))
  assert.equal(sessionStorage.getItem('marketpulse_user'), null)
})

test('Login validates required fields, shows request errors, and navigates after a successful request', async () => {
  const user = userEvent.setup()
  const pendingLogin = deferred()
  let loginAttempts = 0
  const login = (email, password, remember) => {
    assert.deepEqual([email, password, remember], ['rep@example.com', 'secret-password', true])
    loginAttempts += 1
    return loginAttempts === 1 ? pendingLogin.promise : Promise.resolve({ _id: 'user-1', role: 'sales_rep' })
  }
  render(h(AuthContext.Provider, { value: { login } }, h(MemoryRouter, { initialEntries: ['/login'] },
    h(LocationProbe), h(Routes, null,
      h(Route, { path: '/login', element: h(LoginPage) }),
      h(Route, { path: '/dashboard', element: h('h1', null, 'Dashboard') })
    )
  )))

  await user.click(screen.getByRole('button', { name: 'Sign in' }))
  assert.ok(screen.getByText('Enter your work email.'))
  assert.ok(screen.getByText('Enter your password.'))
  await user.type(screen.getByRole('textbox', { name: 'Work email' }), 'rep@example.com')
  await user.type(screen.getByLabelText('Password'), 'secret-password')
  await user.click(screen.getByRole('checkbox', { name: /keep me signed in/i }))
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
  assert.ok(await screen.findByRole('button', { name: 'Signing in…' }))
  pendingLogin.reject(Object.assign(new Error('offline'), { response: { data: { message: 'Sign in service unavailable' } } }))
  assert.ok(await screen.findByRole('alert'))
  assert.equal(screen.getByRole('alert').textContent, 'Sign in service unavailable')
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
  await screen.findByRole('heading', { name: 'Dashboard' })
  assert.equal(screen.getByTestId('current-location').textContent, '/dashboard')
})

function SearchHarness() {
  return h(MemoryRouter, { initialEntries: ['/'] }, h(React.Fragment, null, h(GlobalSearch), h(LocationProbe)))
}

const searchableRecords = {
  '/api/companies': [{ _id: 'company-1', name: 'Acme' }],
  '/api/contacts': [{ _id: 'contact-1', firstName: 'Avery', lastName: 'Patel', jobTitle: 'Buyer' }],
  '/api/leads': [{ _id: 'lead-1', title: 'Acme renewal', status: 'Qualified' }],
  '/api/campaigns': [{ _id: 'campaign-1', name: 'Acme launch', status: 'Active' }],
}

test('GlobalSearch exposes an accessible combobox, navigates with arrows/Enter, and restores mobile focus on Escape', async () => {
  const user = userEvent.setup()
  api.get = async (endpoint) => response({ data: searchableRecords[endpoint] })
  render(h(SearchHarness))

  const input = screen.getByRole('combobox', { name: /search companies, contacts, leads, and campaigns/i })
  assert.equal(input.getAttribute('aria-autocomplete'), 'list')
  await user.type(input, 'Acme')
  await waitFor(() => assert.equal(screen.getAllByRole('option').length, 4))
  const first = screen.getAllByRole('option')[0]
  assert.equal(input.getAttribute('aria-expanded'), 'true')
  assert.equal(input.getAttribute('aria-controls'), 'global-search-results')
  assert.ok(screen.getByRole('listbox', { name: 'Workspace search results' }))
  await waitFor(() => assert.equal(first.getAttribute('aria-selected'), 'true'))
  await user.keyboard('{ArrowDown}')
  const second = screen.getAllByRole('option')[1]
  assert.equal(input.getAttribute('aria-activedescendant'), second.id)
  await user.keyboard('{Enter}')
  await waitFor(() => assert.equal(screen.getByTestId('current-location').textContent, '/contacts/contact-1'))

  const toggle = screen.getByRole('button', { name: 'Open workspace search' })
  await user.click(toggle)
  assert.equal(document.activeElement, input)
  await user.keyboard('{Escape}')
  assert.equal(document.activeElement, toggle)
})

test('GlobalSearch announces loading and empty states, and keeps available results on partial failure', async () => {
  const user = userEvent.setup()
  const pending = []
  api.get = (endpoint) => {
    if (endpoint === '/api/companies') return Promise.reject(new Error('companies unavailable'))
    if (endpoint === '/api/contacts') return Promise.resolve(response({ data: searchableRecords[endpoint] }))
    if (endpoint === '/api/leads' || endpoint === '/api/campaigns') return Promise.resolve(response({ data: [] }))
    const request = deferred()
    pending.push(request)
    return request.promise
  }
  render(h(SearchHarness))
  const input = screen.getByRole('combobox', { name: /search companies, contacts, leads, and campaigns/i })
  await user.type(input, 'Av')
  assert.equal((await screen.findByText('Some record types could not be searched.')).textContent, 'Some record types could not be searched.')
  assert.equal(screen.getAllByRole('option')[0].textContent.includes('Avery Patel'), true)

  await user.clear(input)
  api.get = () => {
    const request = deferred()
    pending.push(request)
    return request.promise
  }
  await user.type(input, 'zz')
  await waitFor(() => assert.ok(pending.length >= 4))
  assert.ok(screen.getByText('Searching companies, contacts, leads, and campaigns…'))
  pending.slice(-4).forEach((request) => request.resolve(response({ data: [] })))
  assert.ok(await screen.findByText('No matching records found.'))
})

function DashboardHarness() {
  return h(MemoryRouter, null, h(DashboardPage))
}

test('Dashboard clears stale metrics during a range change and ignores an older response', async () => {
  const user = userEvent.setup()
  const older = deferred()
  let overviewCalls = 0
  api.get = (endpoint, config) => {
    if (endpoint.endsWith('/overview')) {
      overviewCalls += 1
      if (overviewCalls === 1) return Promise.resolve(response(metrics(11)))
      if (config.params.days === '7') return older.promise
      return Promise.resolve(response(metrics(90)))
    }
    return Promise.resolve(response(dashboardData))
  }
  render(h(DashboardHarness))
  await screen.findByText('11')
  const range = screen.getByRole('combobox', { name: 'Activity window' })
  await user.selectOptions(range, '7')
  await screen.findByText('Loading workspace metrics')
  assert.equal(screen.queryByText('11'), null)
  await user.selectOptions(range, '90')
  await screen.findByText('90')
  older.resolve(response(metrics(7)))
  await new Promise((resolve) => setTimeout(resolve, 20))
  assert.ok(screen.getByText('90'))
  assert.equal(screen.queryByText('7'), null)
})

test('Dashboard exposes errors and retries to a successful report', async () => {
  const user = userEvent.setup()
  let attempt = 0
  api.get = (endpoint) => {
    if (attempt++ < 2) return Promise.reject(Object.assign(new Error('offline'), { response: { data: { message: 'Dashboard service offline' } } }))
    return Promise.resolve(response(endpoint.endsWith('/overview') ? metrics(4) : dashboardData))
  }
  render(h(DashboardHarness))
  await screen.findByRole('alert')
  assert.equal(screen.queryByText('4'), null)
  await user.click(screen.getByRole('button', { name: 'Retry' }))
  await screen.findByText('4')
  assert.equal(screen.queryByRole('alert'), null)
})

test('Analytics shows loading, retries failures, and does not apply a canceled range response', async () => {
  const user = userEvent.setup()
  const stale = deferred()
  let overviewCalls = 0
  api.get = (endpoint, config) => {
    if (endpoint.endsWith('/overview')) {
      overviewCalls += 1
      if (overviewCalls === 1) return Promise.reject(Object.assign(new Error('offline'), { response: { data: { message: 'Analytics offline' } } }))
      if (overviewCalls === 2) return Promise.resolve(response(metrics(5)))
      if (config.params.days === '7') return stale.promise
      return Promise.resolve(response(metrics(90)))
    }
    return Promise.resolve(response(dashboardData))
  }
  render(h(MemoryRouter, null, h(AnalyticsPage)))
  await screen.findByRole('alert')
  await user.click(screen.getByRole('button', { name: 'Retry' }))
  await screen.findByText('5')
  const range = screen.getByRole('combobox', { name: 'Time range' })
  await user.selectOptions(range, '7')
  await screen.findByText('Loading analytics')
  await user.selectOptions(range, '90')
  await screen.findByText('90')
  stale.resolve(response(metrics(7)))
  await new Promise((resolve) => setTimeout(resolve, 20))
  assert.ok(screen.getByText('90'))
  assert.equal(screen.queryByText('7'), null)
})

const campaignContext = {
  campaigns: [
    { id: 'c1', name: 'Launch one', status: 'Draft', targetSizes: [], targetCompanyIds: [], startDate: null, endDate: null },
    { id: 'c2', name: 'Launch two', status: 'Draft', targetSizes: [], targetCompanyIds: [], startDate: null, endDate: null },
  ], campaignAccounts: [], companies: [], contacts: [],
  updateCampaign: async () => {}, updateCampaignStatus: async () => {}, updateCampaignAccountStatus: async () => {},
  launchCampaign: async () => ({}), removeCampaign: async () => {},
}

function CampaignHarness() {
  const navigate = useNavigate()
  return h(React.Fragment, null,
    h('button', { onClick: () => navigate('/campaigns/c2') }, 'Open second campaign'),
    h(Routes, null,
      h(Route, { path: '/campaigns/:campaignId', element: h(Outlet, { context: campaignContext }) },
        h(Route, { index: true, element: h(CampaignDetailPage) })
      )
    )
  )
}

function campaignApp() {
  return h(AuthContext.Provider, { value: { user: { _id: 'manager', role: 'marketing_manager' } } },
    h(MemoryRouter, { initialEntries: ['/campaigns/c1'] }, h(CampaignHarness))
  )
}

test('Campaign metrics announce loading, show errors, retry, and discard stale campaign responses', async () => {
  const user = userEvent.setup()
  const firstCampaign = deferred()
  api.get = (url) => url.includes('/c1/') ? firstCampaign.promise : Promise.resolve(response({ enquiries: 22, convertedLeads: 3, conversionRate: 10 }))
  render(campaignApp())
  assert.ok(await screen.findByText('Loading campaign metrics'))
  await user.click(screen.getByRole('button', { name: 'Open second campaign' }))
  await screen.findByText('22')
  firstCampaign.resolve(response({ enquiries: 1, convertedLeads: 0, conversionRate: 0 }))
  await new Promise((resolve) => setTimeout(resolve, 20))
  assert.equal(screen.queryByText('1'), null)
  assert.ok(screen.getByText('22'))
})

test('Campaign metrics errors expose a retry action', async () => {
  const user = userEvent.setup()
  let calls = 0
  api.get = () => {
    calls += 1
    return calls === 1
      ? Promise.reject(Object.assign(new Error('offline'), { response: { data: { message: 'Metrics unavailable' } } }))
      : Promise.resolve(response({ enquiries: 5, convertedLeads: 1, conversionRate: 20 }))
  }
  render(campaignApp())
  await screen.findByRole('alert')
  await user.click(screen.getByRole('button', { name: 'Retry metrics' }))
  await screen.findByText('5')
})

function notificationRow(id, message) {
  return { _id: id, type: 'task_due_soon', message, createdAt: '2026-12-08T00:00:00.000Z', isRead: false }
}

test('Notifications ignore stale concurrent refreshes and keep unknown unread counts unknown', async () => {
  const user = userEvent.setup()
  const first = deferred()
  const second = deferred()
  let calls = 0
  api.get = () => (++calls === 1 ? first.promise : second.promise)
  render(h(MemoryRouter, null, h(NotificationsPage)))
  await screen.findByText('Loading notifications')
  await waitFor(() => assert.equal(calls, 1))
  await user.click(screen.getByRole('button', { name: 'Refresh' }))
  await waitFor(() => assert.equal(calls, 2))
  second.resolve(response({ data: [notificationRow('new', 'Current notice')], unreadCount: 1 }))
  await screen.findByText('Current notice')
  first.resolve(response({ data: [notificationRow('old', 'Stale notice')], unreadCount: 99 }))
  await new Promise((resolve) => setTimeout(resolve, 20))
  assert.equal(screen.queryByText('Stale notice'), null)
  assert.ok(screen.getByText('Current notice'))

  api.get = async () => { throw new Error('notifications offline') }
  await user.click(screen.getByRole('button', { name: 'Refresh' }))
  await screen.findByRole('alert')
  assert.ok(screen.getByText('Unread notification count unavailable.'))
  fireEvent(window, new CustomEvent('marketpulse:notification', { detail: notificationRow('incoming', 'Incoming event') }))
  assert.ok(screen.getByText('Unread notification count unavailable.'))
})

const managerProvider = (child) => h(AuthContext.Provider, { value: { user: { _id: 'manager', role: 'admin', name: 'Manager' } } }, child)
const taskListData = { data: [], total: 0, totalPages: 1, summary: { total: 0, pending: 0, inProgress: 0, completed: 0, overdue: 0 } }

function taskApiReferences(url) {
  if (url === '/api/users/assignable') return Promise.resolve(response({ data: [{ _id: 'manager', name: 'Manager' }] }))
  if (['/api/companies', '/api/contacts', '/api/leads', '/api/campaigns'].includes(url)) return Promise.resolve(listResponse())
  return null
}

test('Tasks suppress stale rows while loading, show errors, and retry', async () => {
  const user = userEvent.setup()
  let taskCalls = 0
  const filteredRequests = []
  api.get = (url, config = {}) => {
    const ref = taskApiReferences(url)
    if (ref) return ref
    if (url === '/api/tasks') {
      taskCalls += 1
      if (taskCalls === 1) return Promise.reject(Object.assign(new Error('offline'), { response: { data: { message: 'Tasks offline' } } }))
      if (config.params?.status) {
        const request = deferred()
        filteredRequests.push({ ...request, signal: config.signal })
        return request.promise
      }
      return Promise.resolve(response({ ...taskListData, data: [{ _id: 'task-1', title: 'Visible task', dueDate: '2026-12-10', status: 'Pending', priority: 'Medium' }], total: 1, summary: { total: 1, pending: 1, inProgress: 0, completed: 0, overdue: 0 } }))
    }
    throw new Error(`Unexpected API request: ${url}`)
  }
  render(managerProvider(h(MemoryRouter, null, h(TasksPage))))
  await screen.findByRole('alert')
  await user.click(screen.getByRole('button', { name: 'Retry' }))
  await screen.findByText('Visible task')
  await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'Pending')
  await screen.findByText('Loading tasks')
  assert.equal(screen.queryByText('Visible task'), null)
  await waitFor(() => assert.equal(filteredRequests.length, 1))
  await user.selectOptions(screen.getByRole('combobox', { name: 'Priority' }), 'High')
  await waitFor(() => assert.equal(filteredRequests.length, 2))
  assert.equal(filteredRequests[0].signal.aborted, true)
  filteredRequests[1].resolve(response({ ...taskListData, data: [{ _id: 'task-3', title: 'Latest filtered task', dueDate: '2026-12-12', status: 'Pending', priority: 'High' }], total: 1 }))
  await screen.findByText('Latest filtered task')
  filteredRequests[0].resolve(response({ ...taskListData, data: [{ _id: 'task-2', title: 'Stale filtered task', dueDate: '2026-12-11', status: 'Pending', priority: 'Medium' }], total: 1 }))
  await new Promise((resolve) => setTimeout(resolve, 20))
  assert.equal(screen.queryByText('Stale filtered task'), null)
  assert.ok(screen.getByText('Latest filtered task'))
})

function TaskRouteHarness() {
  const navigate = useNavigate()
  return h(React.Fragment, null,
    h('button', { onClick: () => navigate('/tasks/task-2') }, 'Open next task'),
    h(Routes, null, h(Route, { path: '/tasks/:taskId', element: h(TaskDetailPage) }))
  )
}

test('Task Detail shows loading/errors, retries, and ignores the canceled previous route response', async () => {
  const user = userEvent.setup()
  const oldTask = deferred()
  let firstTaskSignal
  let task2Calls = 0
  api.get = (url, config = {}) => {
    const ref = taskApiReferences(url)
    if (ref) return ref
    if (url === '/api/tasks/task-1') {
      firstTaskSignal = config.signal
      return oldTask.promise
    }
    if (url === '/api/tasks/task-2') {
      task2Calls += 1
      return Promise.resolve(response({ data: { _id: 'task-2', title: 'Second task', status: 'Pending', priority: 'Medium', dueDate: '2026-12-10', history: [] } }))
    }
    throw new Error(`Unexpected API request: ${url}`)
  }
  render(managerProvider(h(MemoryRouter, { initialEntries: ['/tasks/task-1'] }, h(TaskRouteHarness))))
  await screen.findByText('Loading task details')
  await waitFor(() => assert.ok(firstTaskSignal))
  await user.click(screen.getByRole('button', { name: 'Open next task' }))
  await screen.findByText('Second task')
  assert.equal(firstTaskSignal.aborted, true)
  oldTask.resolve(response({ data: { _id: 'task-1', title: 'Stale first task', status: 'Pending', priority: 'Low', dueDate: '2026-12-10', history: [] } }))
  await new Promise((resolve) => setTimeout(resolve, 20))
  assert.equal(screen.queryByText('Stale first task'), null)
  assert.equal(task2Calls, 1)
})

test('Task Detail offers a retry after a task load error', async () => {
  const user = userEvent.setup()
  let taskCalls = 0
  api.get = (url) => {
    const ref = taskApiReferences(url)
    if (ref) return ref
    if (url === '/api/tasks/task-1') {
      taskCalls += 1
      return taskCalls === 1
        ? Promise.reject(Object.assign(new Error('offline'), { response: { data: { message: 'Task not available' } } }))
        : Promise.resolve(response({ data: { _id: 'task-1', title: 'Recovered task', status: 'Pending', priority: 'Low', dueDate: '2026-12-10', history: [] } }))
    }
    throw new Error(`Unexpected API request: ${url}`)
  }
  render(managerProvider(h(MemoryRouter, { initialEntries: ['/tasks/task-1'] }, h(TaskRouteHarness))))
  await screen.findByRole('alert')
  await user.click(screen.getByRole('button', { name: 'Retry' }))
  await screen.findByText('Recovered task')
})
