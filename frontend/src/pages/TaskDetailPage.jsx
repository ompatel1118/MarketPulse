import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ConfirmationDialog from '../components/ConfirmationDialog'
import Modal from '../components/Modal'
import Toast from '../components/Toast'
import { Badge, Button, EmptyState, ErrorState, LoadingState, PageHeader } from '../components/UI'
import TaskForm from '../components/tasks/TaskForm'
import useAuth from '../context/useAuth'
import api from '../services/api'
import { formatTaskDate, isTaskOverdue, taskPriorityTone, taskStatusTone } from '../utils/taskUtils'

const managers = ['admin', 'sales_manager', 'marketing_manager']
const idOf = (value) => (value && typeof value === 'object' ? value._id || value.id : value) || ''

export default function TaskDetailPage() {
  const { taskId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const isManager = managers.includes(user?.role)
  const currentUserId = idOf(user)
  const [task, setTask] = useState(null)
  const [refs, setRefs] = useState({ users: [], companies: [], contacts: [], leads: [], campaigns: [] })
  const [refsLoading, setRefsLoading] = useState(true)
  const [refsError, setRefsError] = useState('')
  const [refsReload, setRefsReload] = useState(0)
  const [taskReload, setTaskReload] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)

  const notify = (message, tone = 'success') => {
    window.clearTimeout(toastTimer.current)
    setToast({ message, tone })
    toastTimer.current = window.setTimeout(() => setToast(null), 4500)
  }

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  const loadTask = useCallback(async (signal) => {
    if (signal.aborted) return
    setError('')
    setLoading(true)
    setTask(null)
    try {
      const { data } = await api.get(`/api/tasks/${taskId}`, { signal })
      if (signal.aborted) return
      setTask(data.data)
    } catch (e) {
      if (e.name !== 'CanceledError') setError(e.response?.data?.message || 'Task could not be loaded.')
    } finally {
      if (!signal.aborted) setLoading(false)
    }
  }, [taskId])

  useEffect(() => {
    const controller = new AbortController()
    Promise.resolve().then(() => loadTask(controller.signal))
    return () => controller.abort()
  }, [loadTask, taskReload])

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

  const saveEdit = async (payload) => {
    try {
      const { data } = await api.put(`/api/tasks/${task._id}`, payload)
      setTask(data.data)
      setIsEditing(false)
      notify('Task updated.')
    } catch (e) {
      notify(e.response?.data?.message || 'Task could not be updated.', 'error')
    }
  }

  const markComplete = async () => {
    try {
      const { data } = await api.patch(`/api/tasks/${task._id}/complete`)
      setTask(data.data)
      notify('Task marked completed.')
    } catch (e) {
      notify(e.response?.data?.message || 'Task could not be completed.', 'error')
    }
  }

  const confirmDelete = async () => {
    try {
      await api.delete(`/api/tasks/${task._id}`)
      setIsDeleteOpen(false)
      navigate('/tasks', { replace: true })
    } catch (e) {
      notify(e.response?.data?.message || 'Task could not be deleted.', 'error')
      setIsDeleteOpen(false)
    }
  }

  if (loading) return <LoadingState label="Loading task details" />
  if (error || !task) {
    return (
      <div className="campaign-detail-page">
        <PageHeader eyebrow="Sales · Tasks" title="Task unavailable" description="This task could not be found." actions={<Link className="button button-secondary" to="/tasks">Back to tasks</Link>} />
        <ErrorState title="Task unavailable">
          {error || 'Task not found.'}
          <Button variant="secondary" onClick={() => { setError(''); setLoading(true); setTaskReload((value) => value + 1) }}>Retry</Button>
        </ErrorState>
      </div>
    )
  }

  const overdue = isTaskOverdue(task)
  const canEdit = isManager || idOf(task.assignedTo) === currentUserId
  const related = [
    task.companyId && ['Company', `/companies/${task.companyId._id}`, task.companyId.name],
    task.contactId && ['Contact', `/contacts/${task.contactId._id}`, `${task.contactId.firstName} ${task.contactId.lastName}`],
    task.leadId && ['Lead', `/leads/${task.leadId._id}`, task.leadId.title],
    task.campaignId && ['Campaign', `/campaigns/${task.campaignId._id}`, task.campaignId.name],
  ].filter(Boolean)

  return (
    <section className="campaign-detail-page">
      <PageHeader
        eyebrow="Sales · Tasks"
        title={task.title}
        description={task.description || 'No description provided.'}
        actions={
          <div className="campaign-detail-actions">
            <Link className="button button-secondary" to="/tasks">Back to tasks</Link>
            {canEdit && task.status !== 'Completed' && (
              <Button variant="secondary" onClick={markComplete}>Mark complete</Button>
            )}
            {canEdit && <Button variant="secondary" disabled={refsLoading || Boolean(refsError)} onClick={() => setIsEditing(true)}>Edit</Button>}
            {isManager && <Button variant="danger" onClick={() => setIsDeleteOpen(true)}>Delete</Button>}
          </div>
        }
      />

      {toast && <div className="companies-toast"><Toast message={toast.message} tone={toast.tone} /></div>}
      {refsError && <ErrorState title="Task form options unavailable">{refsError}<Button variant="secondary" onClick={() => { setRefsError(''); setRefsLoading(true); setRefsReload((value) => value + 1) }}>Retry options</Button></ErrorState>}

      <section className="company-detail-panel" aria-labelledby="task-overview-title">
        <div className="company-detail-panel-heading">
          <div>
            <h2 id="task-overview-title">Task details</h2>
            <p>Schedule, ownership, and completion status.</p>
          </div>
          <div className="company-row-actions">
            <Badge tone={taskStatusTone(task)}>{overdue ? 'Overdue' : task.status}</Badge>
            <Badge tone={taskPriorityTone(task.priority)}>{task.priority} priority</Badge>
          </div>
        </div>
        <dl className="campaign-detail-fields">
          <div><dt>Due date</dt><dd>{formatTaskDate(task.dueDate)}</dd></div>
          <div><dt>Assigned to</dt><dd>{task.assignedTo?.name || 'Unavailable'}</dd></div>
          <div><dt>Created by</dt><dd>{task.createdBy?.name || 'System'}</dd></div>
          <div><dt>Created</dt><dd>{formatTaskDate(task.createdAt)}</dd></div>
          <div><dt>Last updated</dt><dd>{formatTaskDate(task.updatedAt)}</dd></div>
          {task.completedAt && <div><dt>Completed</dt><dd>{formatTaskDate(task.completedAt)}</dd></div>}
        </dl>
      </section>

      <div className="campaign-history-grid">
        <section className="company-detail-panel" aria-labelledby="task-relations-title">
          <div className="company-detail-panel-heading">
            <div><h2 id="task-relations-title">Related records</h2><p>Linked accounts, contacts, leads, and campaigns.</p></div>
          </div>
          {related.length ? (
            <ul className="task-related-detail-list">
              {related.map(([label, href, name]) => (
                <li key={href}>
                  <span>{label}</span>
                  <Link className="companies-name-link" to={href}>{name}</Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No linked records">This task is not linked to a company, contact, lead, or campaign.</EmptyState>
          )}
        </section>

        <section className="company-detail-panel" aria-labelledby="task-history-title">
          <div className="company-detail-panel-heading">
            <div><h2 id="task-history-title">Task history</h2><p>Recorded creations, edits, and status updates.</p></div>
          </div>
          {task.history?.length ? (
            <ol className="campaign-history-list">
              {[...task.history].reverse().map((event) => (
                <li key={event._id}>
                  <span className="campaign-history-marker" aria-hidden="true" />
                  <div>
                    <strong>{event.action}{event.details ? ` · ${event.details}` : ''}</strong>
                    <time>{event.changedBy?.name ? `${event.changedBy.name} · ` : ''}{formatTaskDate(event.changedAt)}</time>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState title="No task history">No task history is available.</EmptyState>
          )}
        </section>
      </div>

      <Modal open={isEditing} title="Edit task" onClose={() => setIsEditing(false)}>
        {isEditing && (
          <TaskForm
            key={task._id}
            task={task}
            {...refs}
            isSalesRep={!isManager}
            onSave={saveEdit}
            onCancel={() => setIsEditing(false)}
          />
        )}
      </Modal>

      <ConfirmationDialog
        open={isDeleteOpen}
        title="Delete task?"
        message={`Delete "${task.title}"? This removes the task and its history.`}
        confirmLabel="Delete task"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setIsDeleteOpen(false)}
      />
    </section>
  )
}
