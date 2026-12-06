import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Badge, ErrorState, LoadingState, PageHeader } from '../components/UI'
import api from '../services/api'

export default function TaskDetailPage() {
  const { taskId } = useParams()
  const [task, setTask] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    api.get(`/api/tasks/${taskId}`, { signal: controller.signal }).then(({ data }) => setTask(data.data)).catch((e) => {
      if (e.name !== 'CanceledError') setError(e.response?.data?.message || 'Task could not be loaded.')
    })
    return () => controller.abort()
  }, [taskId])
  if (error) return <ErrorState title="Task unavailable">{error}<p><Link to="/tasks">Return to tasks</Link></p></ErrorState>
  if (!task) return <LoadingState label="Loading task details" />
  const related = [task.companyId && ['Company', `/companies/${task.companyId._id}`, task.companyId.name], task.contactId && ['Contact', `/contacts/${task.contactId._id}`, `${task.contactId.firstName} ${task.contactId.lastName}`], task.leadId && ['Lead', `/leads/${task.leadId._id}`, task.leadId.title], task.campaignId && ['Campaign', `/campaigns/${task.campaignId._id}`, task.campaignId.name]].filter(Boolean)
  return <section className="module-page"><PageHeader eyebrow="Sales · Tasks" title={task.title} description={task.description || 'No description provided.'} actions={<Link className="button button-secondary" to="/tasks">Back to tasks</Link>} /><div className="task-detail-card"><p><Badge tone={task.isOverdue && task.status !== 'Completed' ? 'red' : task.status === 'Completed' ? 'green' : 'blue'}>{task.isOverdue && task.status !== 'Completed' ? 'Overdue' : task.status}</Badge> <Badge>{task.priority} priority</Badge></p><dl><dt>Due</dt><dd>{new Date(task.dueDate).toLocaleString()}</dd><dt>Assigned to</dt><dd>{task.assignedTo?.name || 'Unavailable'}</dd><dt>Created</dt><dd>{new Date(task.createdAt).toLocaleString()}</dd><dt>Last updated</dt><dd>{new Date(task.updatedAt).toLocaleString()}</dd>{task.completedAt && <><dt>Completed</dt><dd>{new Date(task.completedAt).toLocaleString()}</dd></>}</dl><h2>Related records</h2>{related.length ? <ul>{related.map(([label, href, name]) => <li key={href}><span>{label}: </span><Link to={href}>{name}</Link></li>)}</ul> : <p>No linked records.</p>}<h2>History</h2>{task.history?.length ? <ol>{[...task.history].reverse().map((event) => <li key={event._id}><strong>{event.action}</strong>{event.details && ` · ${event.details}`}<small>{event.changedBy?.name ? ` · ${event.changedBy.name}` : ''} · {new Date(event.changedAt).toLocaleString()}</small></li>)}</ol> : <p>No task history is available.</p>}</div></section>
}
