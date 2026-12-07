import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { EmptyState } from '../UI'

const PALETTE = ['#1558c0', '#126b4c', '#8b4c00', '#344967', '#1d6fe8', '#64748b']
const INTENT_COLORS = { Low: '#64748b', Medium: '#d97706', High: '#126b4c' }
const axisProps = { tickLine: false, axisLine: false, tick: { fill: 'var(--text-muted)', fontSize: 11 } }
const gridProps = { stroke: 'var(--border-default)', strokeDasharray: '3 4', vertical: false }

function ChartPanel({ title, description, children, action, className = '' }) {
  return (
    <section className={`dashboard-panel dashboard-chart-panel ${className}`.trim()} aria-label={title}>
      <header className="dashboard-panel-header">
        <div><h2>{title}</h2><p>{description}</p></div>
        {action}
      </header>
      {children}
    </section>
  )
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="dashboard-chart-tooltip">
      {label && <strong>{label}</strong>}
      {payload.map((item) => (
        <span key={item.dataKey || item.name} style={{ '--tooltip-color': item.color || '#1558c0' }}>
          {item.name}: {item.value}
        </span>
      ))}
    </div>
  )
}

export function LeadStatusChart({ data = [] }) {
  const rows = data.map((item) => ({ status: item._id || 'Unknown', count: item.count || 0 }))
  return (
    <ChartPanel title="Lead pipeline" description="Saved leads grouped by status">
      {rows.length ? (
        <div className="dashboard-chart-body" role="group" aria-label="Lead pipeline chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 4 }}>
              <CartesianGrid {...gridProps} />
              <XAxis type="number" allowDecimals={false} {...axisProps} />
              <YAxis dataKey="status" type="category" width={88} {...axisProps} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--surface-subtle)' }} />
              <Bar name="Leads" dataKey="count" fill="var(--brand-blue)" radius={[0, 4, 4, 0]} barSize={16} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <EmptyState title="No leads recorded">Create leads to view pipeline breakdown.</EmptyState>
      )}
    </ChartPanel>
  )
}

export function IntentDistributionChart({ data = [] }) {
  const rows = data.map((item) => ({
    name: item._id || 'Low',
    value: item.count || 0,
    color: INTENT_COLORS[item._id] || '#1558c0',
  }))
  return (
    <ChartPanel title="Company intent distribution" description="Low (0–39), Medium (40–69), High (70–100)">
      {rows.length ? (
        <div className="dashboard-chart-body dashboard-donut-body" role="group" aria-label="Company intent distribution chart">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={rows} dataKey="value" nameKey="name" innerRadius={52} outerRadius={80} paddingAngle={2} stroke="var(--surface-primary)" strokeWidth={2} isAnimationActive={false}>
                {rows.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
              </Pie>
              <Tooltip content={<ChartTooltip />} />
              <Legend verticalAlign="bottom" height={34} iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 11, color: 'var(--text-muted)' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <EmptyState title="No company records">Add companies to view intent distribution.</EmptyState>
      )}
    </ChartPanel>
  )
}

export function IndustryBreakdownChart({ data = [] }) {
  const rows = data.map((item, idx) => ({
    name: item._id || 'Other',
    value: item.count || 0,
    color: PALETTE[idx % PALETTE.length],
  }))
  return (
    <ChartPanel title="Companies by industry" description="Active accounts by industry">
      {rows.length ? (
        <div className="dashboard-chart-body dashboard-donut-body" role="group" aria-label="Companies by industry chart">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={rows} dataKey="value" nameKey="name" innerRadius={52} outerRadius={80} paddingAngle={2} stroke="var(--surface-primary)" strokeWidth={2} isAnimationActive={false}>
                {rows.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
              </Pie>
              <Tooltip content={<ChartTooltip />} />
              <Legend verticalAlign="bottom" height={34} iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 11, color: 'var(--text-muted)' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <EmptyState title="No industry data">Add companies to see industry breakdown.</EmptyState>
      )}
    </ChartPanel>
  )
}

export function CampaignPerformanceChart({ data = [] }) {
  const rows = data.map((item) => ({
    name: item.name || 'Campaign',
    targeted: item.totalTargeted || 0,
    engaged: item.engaged || 0,
    converted: item.converted || 0,
  }))
  return (
    <ChartPanel title="Campaign performance" description="Targeted, engaged, and converted accounts">
      {rows.length ? (
        <div className="dashboard-chart-body" role="group" aria-label="Campaign performance chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 10, right: 8, bottom: 8, left: -16 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="name" interval={0} angle={-12} textAnchor="end" height={48} {...axisProps} />
              <YAxis allowDecimals={false} {...axisProps} />
              <Tooltip content={<ChartTooltip />} />
              <Legend verticalAlign="top" height={28} iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 11, color: 'var(--text-muted)' }} />
              <Bar name="Targeted" dataKey="targeted" fill="var(--brand-blue)" radius={[3, 3, 0, 0]} barSize={14} isAnimationActive={false} />
              <Bar name="Engaged" dataKey="engaged" fill="#0284c7" radius={[3, 3, 0, 0]} barSize={14} isAnimationActive={false} />
              <Bar name="Converted" dataKey="converted" fill="#126b4c" radius={[3, 3, 0, 0]} barSize={14} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <EmptyState title="No campaign accounts">Create or launch campaigns to measure performance.</EmptyState>
      )}
    </ChartPanel>
  )
}

export function TaskStatusChart({ tasksByStatus = [], tasksByPriority = [] }) {
  const statusRows = tasksByStatus.map((item) => ({ label: item._id || 'Unknown', count: item.count || 0 }))
  const priorityRows = tasksByPriority.map((item) => ({ label: item._id || 'Medium', count: item.count || 0 }))
  return (
    <ChartPanel title="Task completion & priority" description="Open vs completed tasks and priority mix">
      {statusRows.length ? (
        <div className="dashboard-chart-body" role="group" aria-label="Task breakdown chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={[...statusRows.map((x) => ({ name: x.label, count: x.count })), ...priorityRows.map((x) => ({ name: `${x.label} priority`, count: x.count }))]} margin={{ top: 8, right: 10, bottom: 8, left: -16 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="name" interval={0} angle={-12} textAnchor="end" height={48} {...axisProps} />
              <YAxis allowDecimals={false} {...axisProps} />
              <Tooltip content={<ChartTooltip />} />
              <Bar name="Tasks" dataKey="count" fill="#344967" radius={[4, 4, 0, 0]} barSize={18} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <EmptyState title="No tasks recorded">Create tasks to track completion and priority breakdown.</EmptyState>
      )}
    </ChartPanel>
  )
}

export function ActivitySummaryChart({ data = [] }) {
  const rows = data.map((item) => ({
    event: (item._id || '').replaceAll('_', ' '),
    count: item.count || 0,
    points: item.totalScore || 0,
  }))
  return (
    <ChartPanel title="Tracked engagement signals" description="Website events & awarded intent points">
      {rows.length ? (
        <div className="dashboard-chart-body" role="group" aria-label="Tracked activity summary chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 10, right: 8, bottom: 10, left: -16 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="event" interval={0} angle={-12} textAnchor="end" height={52} {...axisProps} />
              <YAxis allowDecimals={false} {...axisProps} />
              <Tooltip content={<ChartTooltip />} />
              <Legend verticalAlign="top" height={28} iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 11, color: 'var(--text-muted)' }} />
              <Bar name="Events" dataKey="count" fill="var(--brand-blue)" radius={[3, 3, 0, 0]} barSize={14} isAnimationActive={false} />
              <Bar name="Points" dataKey="points" fill="#8b4c00" radius={[3, 3, 0, 0]} barSize={14} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <EmptyState title="No engagement signals">Activity events appear here once ingested.</EmptyState>
      )}
    </ChartPanel>
  )
}
