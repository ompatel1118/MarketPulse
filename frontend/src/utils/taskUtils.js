export function isTaskOverdue(task, now = Date.now()) {
  if (!task || task.status === 'Completed' || !task.dueDate) return false
  const due = new Date(task.dueDate).getTime()
  return Number.isFinite(due) && due < now
}

export function intentCategory(score) {
  const value = Number(score) || 0
  return value >= 70 ? 'High' : value >= 40 ? 'Medium' : 'Low'
}
