import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Button, EmptyState, ErrorState, Input, LoadingState, PageHeader, Select } from '../components/UI'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import TaskForm from '../components/tasks/TaskForm'
import api from '../services/api'
import useAuth from '../context/useAuth'

const PAGE_SIZE = 10
const managers = ['admin', 'sales_manager', 'marketing_manager']
const idOf = (value) => value && typeof value === 'object' ? value._id || value.id : value
const taskTone = (task) => task.status === 'Completed' ? 'green' : task.isOverdue ? 'red' : task.status === 'In Progress' ? 'blue' : 'amber'

export default function TasksPage() {
  const { user } = useAuth()
  const isManager = managers.includes(user?.role)
  const [tasks, setTasks] = useState([])
  const [counts, setCounts] = useState({ open: 0, overdue: 0, complete: 0 })
  const [refs, setRefs] = useState({ users: [], companies: [], contacts: [], leads: [], campaigns: [] })
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [reload, setReload] = useState(0)

  const load = useCallback(async (signal) => {
    setError('')
    try {
      const [taskResponse, pendingCount, progressCount, completeCount, overdueCount, ...referenceResponses] = await Promise.all([
        api.get('/api/tasks', { params: { page, limit: PAGE_SIZE, status: status || undefined, search: search.trim() || undefined }, signal }),
        api.get('/api/tasks', { params: { limit: 1, status: 'Pending' }, signal }), api.get('/api/tasks', { params: { limit: 1, status: 'In Progress' }, signal }),
        api.get('/api/tasks', { params: { limit: 1, status: 'Completed' }, signal }), api.get('/api/tasks', { params: { limit: 1, overdue: 'true' }, signal }),
        api.get('/api/users/assignable', { signal }), api.get('/api/companies', { params: { limit: 100 }, signal }),
        api.get('/api/contacts', { params: { limit: 100 }, signal }), api.get('/api/leads', { params: { limit: 100 }, signal }), api.get('/api/campaigns', { params: { limit: 100 }, signal })
      ])
      const rows = taskResponse.data.data
      setTasks(rows)
      setTotalPages(Math.max(1, taskResponse.data.totalPages || 1))
      setCounts({ open: pendingCount.data.total + progressCount.data.total, overdue: overdueCount.data.total, complete: completeCount.data.total })
      const [users, companies, contacts, leads, campaigns] = referenceResponses.map((response) => response.data.data || [])
      setRefs({ users: users.map((x) => ({ ...x, id: idOf(x) })), companies: companies.map((x) => ({ ...x, id: idOf(x) })), contacts: contacts.map((x) => ({ ...x, id: idOf(x), companyId: idOf(x.companyId) })), leads: leads.map((x) => ({ ...x, id: idOf(x), companyId: idOf(x.companyId) })), campaigns: campaigns.map((x) => ({ ...x, id: idOf(x), targetCompanyIds: (x.targetCompanyIds || []).map(idOf) })) })
    } catch (e) {
      if (!['CanceledError', 'AbortError'].includes(e.name)) setError(e.response?.data?.message || 'Tasks could not be loaded.')
    } finally { setLoading(false) }
  }, [page, status, search])

  useEffect(() => { const controller = new AbortController(); Promise.resolve().then(() => load(controller.signal)); return () => controller.abort() }, [load, reload])
  const save = async (payload) => {
    setSaving(true); setMessage('')
    try {
      if (editing?._id) await api.put(`/api/tasks/${editing._id}`, payload)
      else await api.post('/api/tasks', payload)
      setEditing(null); setMessage('Task saved.'); setReload((x) => x + 1)
    } catch (e) { setMessage(e.response?.data?.message || 'Task could not be saved.') }
    finally { setSaving(false) }
  }
  const remove = async (task) => {
    if (!window.confirm(`Delete “${task.title}”?`)) return
    try { await api.delete(`/api/tasks/${task._id}`); setReload((x) => x + 1) }
    catch (e) { setMessage(e.response?.data?.message || 'Task could not be deleted.') }
  }
  const changeStatus = async (task, next) => {
    try { await api.put(`/api/tasks/${task._id}`, { status: next }); setReload((x) => x + 1) }
    catch (e) { setMessage(e.response?.data?.message || 'Task status could not be updated.') }
  }
  return <section className="module-page">
    <PageHeader eyebrow="Sales · Follow-up" title="Tasks" description="Assign and track follow-up work across your team." actions={<Button onClick={() => setEditing({})}>Create task</Button>} />
    <div className="task-kpis"><article><span>Open tasks</span><strong>{counts.open}</strong></article><article><span>Overdue tasks</span><strong>{counts.overdue}</strong></article><article><span>Completed tasks</span><strong>{counts.complete}</strong></article></div>
    <div className="task-filters"><Input label="Search tasks" placeholder="Title or description" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} /><Select label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}><option value="">All statuses</option>{['Pending', 'In Progress', 'Completed'].map((x) => <option key={x}>{x}</option>)}</Select></div>
    {message && <p role="status" className="field-hint">{message}</p>}{error && <ErrorState title="Task error">{error}<Button variant="secondary" onClick={() => setReload((x) => x + 1)}>Retry</Button></ErrorState>}
    {loading ? <LoadingState label="Loading tasks" /> : tasks.length ? <div className="task-table-wrap"><table className="data-table"><thead><tr><th>Task</th><th>Due</th><th>Owner</th><th>Related records</th><th>Status</th><th>Priority</th><th>Actions</th></tr></thead><tbody>{tasks.map((task) => <tr key={task._id}><td><Link to={`/tasks/${task._id}`} className="companies-name-link">{task.title}</Link><small>{task.description || 'No description'}</small></td><td>{new Date(task.dueDate).toLocaleString()}</td><td>{task.assignedTo?.name || 'Unassigned'}</td><td>{[task.companyId?.name, task.contactId && `${task.contactId.firstName} ${task.contactId.lastName}`, task.leadId?.title, task.campaignId?.name].filter(Boolean).join(' · ') || '—'}</td><td><Badge tone={taskTone(task)}>{task.isOverdue && task.status !== 'Completed' ? 'Overdue' : task.status}</Badge></td><td>{task.priority}</td><td><div className="company-row-actions">{task.status !== 'Completed' && <Select aria-label={`Status for ${task.title}`} value={task.status} onChange={(e) => changeStatus(task, e.target.value)}><option>Pending</option><option>In Progress</option><option>Completed</option></Select>}{(isManager || idOf(task.assignedTo) === user?.id || idOf(task.assignedTo) === user?._id) && <Button variant="secondary" onClick={() => setEditing(task)}>Edit</Button>}{isManager && <Button variant="danger" onClick={() => remove(task)}>Delete</Button>}</div></td></tr>)}</tbody></table><Pagination page={page} totalPages={totalPages} onChange={setPage} /></div> : <EmptyState title="No tasks found">Create a task or adjust the filters to see saved work.</EmptyState>}
    <Modal open={Boolean(editing)} title={editing?._id ? 'Edit task' : 'Create task'} onClose={() => !saving && setEditing(null)}>{editing && <TaskForm task={editing._id ? editing : null} {...refs} isSalesRep={!isManager} onSave={save} onCancel={() => setEditing(null)} />}</Modal>
  </section>
}
