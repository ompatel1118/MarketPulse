import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ConfirmationDialog from '../components/ConfirmationDialog'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import SearchBar from '../components/SearchBar'
import Table from '../components/Table'
import Toast from '../components/Toast'
import { Badge, Button, ErrorState, LoadingState, PageHeader, Select } from '../components/UI'
import TaskForm from '../components/tasks/TaskForm'
import useAuth from '../context/useAuth'
import useDebounce from '../hooks/useDebounce'
import api from '../services/api'
import { formatTaskDate, isTaskOverdue, taskPriorities, taskPriorityTone, taskStatuses, taskStatusTone } from '../utils/taskUtils'

const PAGE_SIZE = 8
const managers = ['admin', 'sales_manager', 'marketing_manager']
const idOf = (value) => (value && typeof value === 'object' ? value._id || value.id : value) || ''

function SummaryCard({ label, value, description, icon, tone }) {
  return (
    <article className="company-summary-card">
      <div className="company-summary-heading">
        <span>{label}</span>
        <span className={`company-summary-icon company-icon-${tone}`} aria-hidden="true"><Icon name={icon} size={17} /></span>
      </div>
      <strong>{value}</strong>
      <p>{description}</p>
    </article>
  )
}

export default function TasksPage() {
  const { user } = useAuth()
  const isManager = managers.includes(user?.role)
  const currentUserId = idOf(user)
  const [tasks, setTasks] = useState([])
  const [summary, setSummary] = useState({ total: 0, pending: 0, inProgress: 0, completed: 0, open: 0, overdue: 0 })
  const [refs, setRefs] = useState({ users: [], companies: [], contacts: [], leads: [], campaigns: [] })
  const [refsLoading, setRefsLoading] = useState(true)
  const [refsError, setRefsError] = useState('')
  const [refsReload, setRefsReload] = useState(0)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 250)
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [overdueOnly, setOverdueOnly] = useState('')
  const [assignedTo, setAssignedTo] = useState('')
  const [sort, setSort] = useState('dueDate:asc')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)
  const [taskToDelete, setTaskToDelete] = useState(null)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)
  const [reload, setReload] = useState(0)

  const notify = useCallback((message, tone = 'success') => {
    window.clearTimeout(toastTimer.current)
    setToast({ message, tone })
    toastTimer.current = window.setTimeout(() => setToast(null), 4500)
  }, [])

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      api.get('/api/users/assignable', { signal: controller.signal }).then(({ data }) => data.data || []),
      api.get('/api/companies', { params: { page: 1, limit: 10 }, signal: controller.signal }).then(({ data }) => data.data || []),
      api.get('/api/contacts', { params: { page: 1, limit: 10 }, signal: controller.signal }).then(({ data }) => data.data || []),
      api.get('/api/leads', { params: { page: 1, limit: 10 }, signal: controller.signal }).then(({ data }) => data.data || []),
      api.get('/api/campaigns', { params: { page: 1, limit: 10 }, signal: controller.signal }).then(({ data }) => data.data || []),
    ]).then(([users, companies, contacts, leads, campaigns]) => {
      if (controller.signal.aborted) return
      setRefs({
        users: users.map((x) => ({ ...x, id: idOf(x) })),
        companies: companies.map((x) => ({ ...x, id: idOf(x) })),
        contacts: contacts.map((x) => ({ ...x, id: idOf(x), companyId: idOf(x.companyId) })),
        leads: leads.map((x) => ({ ...x, id: idOf(x), name: x.title, companyId: idOf(x.companyId) })),
        campaigns: campaigns.map((x) => ({ ...x, id: idOf(x), targetCompanyIds: (x.targetCompanyIds || []).map(idOf) })),
      })
    }).catch((error) => {
      if (error.name !== 'CanceledError') setRefsError(error.response?.data?.message || 'Task form options could not be loaded.')
    }).finally(() => {
      if (!controller.signal.aborted) setRefsLoading(false)
    })
    return () => controller.abort()
  }, [refsReload])

  const load = useCallback(async (signal) => {
    if (signal.aborted) return
    setError('')
    setLoading(true)
    const [sortBy, order] = sort.split(':')
    try {
      const { data } = await api.get('/api/tasks', {
        params: {
          page,
          limit: PAGE_SIZE,
          status: status || undefined,
          priority: priority || undefined,
          overdue: overdueOnly === 'true' ? 'true' : undefined,
          assignedTo: assignedTo || undefined,
          search: debouncedSearch.trim() || undefined,
          sortBy,
          order,
        },
        signal,
      })
      if (signal.aborted) return
      setTasks(data.data || [])
      setTotal(data.total || 0)
      setTotalPages(Math.max(1, data.totalPages || 1))
      if (data.summary) setSummary(data.summary)
    } catch (e) {
      if (!['CanceledError', 'AbortError'].includes(e.name)) {
        setError(e.response?.data?.message || 'Tasks could not be loaded.')
      }
    } finally {
      if (!signal.aborted) setLoading(false)
    }
  }, [page, status, priority, overdueOnly, assignedTo, debouncedSearch, sort])

  useEffect(() => {
    const controller = new AbortController()
    Promise.resolve().then(() => load(controller.signal))
    return () => controller.abort()
  }, [load, reload])

  const saveTask = async (payload) => {
    setSaving(true)
    try {
      if (editing?._id) {
        await api.put(`/api/tasks/${editing._id}`, payload)
        notify(`"${payload.title}" was updated.`)
      } else {
        await api.post('/api/tasks', payload)
        notify('Task created.')
      }
      setEditing(null)
      setReload((x) => x + 1)
    } catch (e) {
      notify(e.response?.data?.message || 'Task could not be saved.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!taskToDelete) return
    const title = taskToDelete.title
    try {
      await api.delete(`/api/tasks/${taskToDelete._id}`)
      notify(`"${title}" was deleted.`)
      setTaskToDelete(null)
      setReload((x) => x + 1)
    } catch (e) {
      notify(e.response?.data?.message || 'Task could not be deleted.', 'error')
      setTaskToDelete(null)
    }
  }

  const changeStatus = async (task, nextStatus) => {
    try {
      if (nextStatus === 'Completed') await api.patch(`/api/tasks/${task._id}/complete`)
      else await api.put(`/api/tasks/${task._id}`, { status: nextStatus })
      notify(`Task status updated to ${nextStatus}.`)
      setReload((x) => x + 1)
    } catch (e) {
      notify(e.response?.data?.message || 'Task status could not be updated.', 'error')
    }
  }

  const filtersActive = Boolean(search.trim()) || Boolean(status) || Boolean(priority) || Boolean(overdueOnly) || Boolean(assignedTo) || sort !== 'dueDate:asc'
  const resetFilters = () => {
    setSearch('')
    setStatus('')
    setPriority('')
    setOverdueOnly('')
    setAssignedTo('')
    setSort('dueDate:asc')
    setPage(1)
  }

  const columns = [
    {
      key: 'title',
      label: 'Task',
      render: (task) => (
        <div className="campaign-name-cell">
          <Link to={`/tasks/${task._id}`} className="companies-name-link">{task.title}</Link>
          <span>{task.description || 'No description'}</span>
        </div>
      ),
    },
    {
      key: 'dueDate',
      label: 'Due date',
      render: (task) => {
        const overdue = isTaskOverdue(task)
        return (
          <div className="task-due-cell">
            <span>{formatTaskDate(task.dueDate)}</span>
            {overdue && <small className="task-overdue-text">Overdue</small>}
          </div>
        )
      },
    },
    {
      key: 'assignedTo',
      label: 'Assignee',
      render: (task) => task.assignedTo?.name || 'Unassigned',
    },
    {
      key: 'relations',
      label: 'Related records',
      render: (task) => {
        const links = [
          task.companyId && <Link key="c" className="companies-name-link" to={`/companies/${task.companyId._id}`}>{task.companyId.name}</Link>,
          task.contactId && <Link key="ct" className="companies-name-link" to={`/contacts/${task.contactId._id}`}>{task.contactId.firstName} {task.contactId.lastName}</Link>,
          task.leadId && <Link key="l" className="companies-name-link" to={`/leads/${task.leadId._id}`}>{task.leadId.title}</Link>,
          task.campaignId && <Link key="cp" className="companies-name-link" to={`/campaigns/${task.campaignId._id}`}>{task.campaignId.name}</Link>,
        ].filter(Boolean)
        return links.length ? <div className="task-related-links">{links}</div> : <span className="lead-unavailable">None</span>
      },
    },
    {
      key: 'priority',
      label: 'Priority',
      render: (task) => <Badge tone={taskPriorityTone(task.priority)}>{task.priority}</Badge>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (task) => {
        const overdue = isTaskOverdue(task)
        const canUpdate = isManager || idOf(task.assignedTo) === currentUserId
        return (
          <div className="lead-status-control">
            <Badge tone={taskStatusTone(task)}>{overdue ? 'Overdue' : task.status}</Badge>
            {canUpdate && (
              <Select className="lead-status-select-field" aria-label={`Status for ${task.title}`} value={task.status} onChange={(e) => changeStatus(task, e.target.value)}>
                {taskStatuses.map((item) => <option key={item} value={item}>{item}</option>)}
              </Select>
            )}
          </div>
        )
      },
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (task) => {
        const canEdit = isManager || idOf(task.assignedTo) === currentUserId
        return (
          <div className="company-row-actions" role="group" aria-label={`Actions for ${task.title}`}>
            <Link className="button button-quiet button-small" to={`/tasks/${task._id}`}>View</Link>
            {canEdit && <Button variant="secondary" className="button-small" disabled={refsLoading || Boolean(refsError)} onClick={() => setEditing(task)}>Edit</Button>}
            {isManager && <Button variant="danger" className="button-small" onClick={() => setTaskToDelete(task)}>Delete</Button>}
          </div>
        )
      },
    },
  ]

  const startItem = total ? (page - 1) * PAGE_SIZE + 1 : 0
  const endItem = Math.min(page * PAGE_SIZE, total)

  return (
    <section className="companies-page">
      <PageHeader
        eyebrow="Sales · Follow-up"
        title="Tasks"
        description="Assign, schedule, and complete follow-up tasks linked to companies, contacts, leads, and campaigns."
        actions={<Button onClick={() => setEditing({})} disabled={refsLoading || Boolean(refsError)}><span aria-hidden="true">+</span> Create task</Button>}
      />

      {toast && <div className="companies-toast"><Toast message={toast.message} tone={toast.tone} /></div>}

      {!loading && !error && <section className="campaign-summary-grid" aria-label="Task summary">
        <SummaryCard label="Total Tasks" value={summary.total} description="All assigned work" icon="check" tone="blue" />
        <SummaryCard label="Pending" value={summary.pending} description="Waiting to start" icon="target" tone="navy" />
        <SummaryCard label="In Progress" value={summary.inProgress} description="Actively underway" icon="chart" tone="blue" />
        <SummaryCard label="Overdue" value={summary.overdue} description="Past due & open" icon="bell" tone="amber" />
        <SummaryCard label="Completed" value={summary.completed} description="Finished tasks" icon="check" tone="green" />
      </section>}

      <section className="company-list-panel" aria-labelledby="task-list-title">
        <header className="company-list-heading">
          <div>
            <h2 id="task-list-title">Task queue</h2>
            <p>Filter by status, priority, overdue state, or assignee.</p>
          </div>
          {!loading && !error && <Badge tone="neutral">{total} {total === 1 ? 'task' : 'tasks'}</Badge>}
        </header>

        <div className="tasks-filter-bar">
          <SearchBar
            className="tasks-search"
            label="Search tasks"
            placeholder="Title or description"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          />
          <Select label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}>
            <option value="">All statuses</option>
            {taskStatuses.map((item) => <option key={item} value={item}>{item}</option>)}
          </Select>
          <Select label="Priority" value={priority} onChange={(e) => { setPriority(e.target.value); setPage(1) }}>
            <option value="">All priorities</option>
            {taskPriorities.map((item) => <option key={item} value={item}>{item}</option>)}
          </Select>
          <Select label="Schedule" value={overdueOnly} onChange={(e) => { setOverdueOnly(e.target.value); setPage(1) }}>
            <option value="">All due dates</option>
            <option value="true">Overdue only</option>
          </Select>
          {isManager && (
            <Select label="Assignee" value={assignedTo} onChange={(e) => { setAssignedTo(e.target.value); setPage(1) }}>
              <option value="">All team members</option>
              {refs.users.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
            </Select>
          )}
          <Select label="Sort by" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1) }}>
            <option value="dueDate:asc">Due date: soonest</option>
            <option value="dueDate:desc">Due date: latest</option>
            <option value="priority:desc">Priority: high to low</option>
            <option value="createdAt:desc">Newest created</option>
            <option value="title:asc">Title: A to Z</option>
          </Select>
          <Button variant="secondary" className="company-reset-button" onClick={resetFilters} disabled={!filtersActive}>Reset</Button>
        </div>

        {!error && <div className="company-results-caption" aria-live="polite">
          <span>Showing {startItem}–{endItem} of {total} tasks</span>
          <span>Overdue tasks are flagged automatically when past due</span>
        </div>}

        {error && (
          <ErrorState title="Tasks unavailable">
            {error}
            <Button variant="secondary" onClick={() => setReload((x) => x + 1)}>Retry</Button>
          </ErrorState>
        )}

        {refsError && (
          <ErrorState title="Task form options unavailable">
            {refsError}
            <Button variant="secondary" onClick={() => { setRefsError(''); setRefsLoading(true); setRefsReload((value) => value + 1) }}>Retry options</Button>
          </ErrorState>
        )}

        {!error && (loading ? (
          <LoadingState label="Loading tasks" />
        ) : (
          <div className="campaign-table-wrap">
            <Table
              columns={columns}
              rows={tasks}
              caption="Tasks with due dates, assignees, related CRM records, priority, and status."
              emptyMessage="No tasks match these filters. Create a task or reset your filters."
            />
          </div>
        ))}

        {!error && <Pagination page={page} totalPages={totalPages} onChange={setPage} />}
      </section>

      <Modal open={Boolean(editing)} title={editing?._id ? 'Edit task' : 'Create task'} onClose={() => !saving && setEditing(null)}>
        {editing && (
          <TaskForm
            key={editing._id || 'new'}
            task={editing._id ? editing : null}
            {...refs}
            isSalesRep={!isManager}
            onSave={saveTask}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>

      <ConfirmationDialog
        open={Boolean(taskToDelete)}
        title="Delete task?"
        message={taskToDelete ? `Delete "${taskToDelete.title}"? This removes the task and its history.` : ''}
        confirmLabel="Delete task"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setTaskToDelete(null)}
      />
    </section>
  )
}
