import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { leadGenerationByRange, leadPipeline, industryBreakdown, campaignPerformance } from '../../data/dashboardData'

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
      <strong>{label}</strong>
      {payload.map((item) => <span key={item.dataKey} style={{ '--tooltip-color': item.color }}>{item.name}: {item.value}</span>)}
    </div>
  )
}

function ChartDescription({ id, children }) {
  return <p id={id} className="sr-only">{children}</p>
}

const axisProps = { tickLine: false, axisLine: false, tick: { fill: 'var(--text-muted)', fontSize: 10 } }
const gridProps = { stroke: 'var(--border-default)', strokeDasharray: '3 4', vertical: false }

export function LeadPipelineChart() {
  const description = 'Illustrative lead counts by pipeline status: 84 new, 61 qualified, 43 in discovery, 28 in proposal, and 17 won.'
  return (
    <ChartPanel title="Lead pipeline" description="Illustrative leads by status">
      <ChartDescription id="lead-pipeline-description">{description}</ChartDescription>
      <div className="dashboard-chart-body" role="group" aria-label="Lead pipeline chart" aria-describedby="lead-pipeline-description">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={leadPipeline} layout="vertical" margin={{ top: 4, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid {...gridProps} />
            <XAxis type="number" {...axisProps} />
            <YAxis dataKey="status" type="category" width={76} {...axisProps} />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--surface-subtle)' }} />
            <Bar name="Leads" dataKey="leads" fill="var(--brand-blue)" radius={[0, 4, 4, 0]} barSize={16} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartPanel>
  )
}

export function LeadGenerationChart({ range, onRangeChange }) {
  const data = leadGenerationByRange[range]
  const rangeOptions = [
    { value: '30d', label: '30 days', title: 'Lead generation - last 30 days' },
    { value: '90d', label: '90 days', title: 'Lead generation - last 90 days' },
    { value: '12m', label: '12 months', title: 'Monthly lead generation' },
  ]
  const selectedRange = rangeOptions.find((option) => option.value === range)
  const description = `Illustrative lead generation values for ${selectedRange?.label}: ${data.map(({ month, leads }) => `${month}, ${leads}`).join('; ')}.`
  return (
    <ChartPanel
      title={selectedRange.title}
      description="Illustrative leads over time"
      action={(
        <label className="dashboard-range-control">
          <span className="sr-only">Lead generation time range</span>
          <select value={range} onChange={(event) => onRangeChange(event.target.value)} aria-label="Lead generation time range">
            {rangeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
      )}
    >
      <ChartDescription id="lead-generation-description">{description}</ChartDescription>
      <div className="dashboard-chart-body" role="group" aria-label={selectedRange.title} aria-describedby="lead-generation-description">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 10, bottom: 0, left: -18 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="month" {...axisProps} />
            <YAxis {...axisProps} />
            <Tooltip content={<ChartTooltip />} />
            <Line name="Leads" type="monotone" dataKey="leads" stroke="var(--brand-blue)" strokeWidth={2.5} dot={{ r: 3, fill: 'var(--surface-primary)', strokeWidth: 2 }} activeDot={{ r: 5 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </ChartPanel>
  )
}

export function IndustryChart() {
  const description = 'Illustrative company distribution by industry: technology 32, manufacturing 25, financial services 19, healthcare 14, and other 10.'
  return (
    <ChartPanel title="Companies by industry" description="Illustrative account distribution">
      <ChartDescription id="industry-description">{description}</ChartDescription>
      <div className="dashboard-chart-body dashboard-donut-body" role="group" aria-label="Companies by industry chart" aria-describedby="industry-description">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={industryBreakdown} dataKey="companies" nameKey="industry" innerRadius={55} outerRadius={82} paddingAngle={2} stroke="var(--surface-primary)" strokeWidth={2} isAnimationActive={false}>
              {industryBreakdown.map((entry) => <Cell key={entry.industry} fill={entry.color} />)}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
            <Legend verticalAlign="bottom" height={34} iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10, color: 'var(--text-muted)' }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </ChartPanel>
  )
}

export function CampaignPerformanceChart() {
  const description = 'Illustrative campaign comparison of lead and engagement counts across four sample campaigns.'
  return (
    <ChartPanel title="Campaign performance" description="Illustrative leads and engagements">
      <ChartDescription id="campaign-performance-description">{description}</ChartDescription>
      <div className="dashboard-chart-body" role="group" aria-label="Campaign performance chart" aria-describedby="campaign-performance-description">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={campaignPerformance} margin={{ top: 10, right: 4, bottom: 0, left: -20 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="campaign" interval={0} angle={-12} textAnchor="end" height={50} {...axisProps} />
            <YAxis {...axisProps} />
            <Tooltip content={<ChartTooltip />} />
            <Legend verticalAlign="top" height={28} iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10, color: 'var(--text-muted)' }} />
            <Bar name="Leads" dataKey="leads" fill="var(--brand-blue)" radius={[3, 3, 0, 0]} barSize={16} isAnimationActive={false} />
            <Bar name="Engagements" dataKey="engagements" fill="var(--brand-navy-raised)" radius={[3, 3, 0, 0]} barSize={16} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartPanel>
  )
}

export default function DashboardCharts({ range, onRangeChange }) {
  return (
    <>
      <LeadPipelineChart />
      <LeadGenerationChart range={range} onRangeChange={onRangeChange} />
      <IndustryChart />
      <CampaignPerformanceChart />
    </>
  )
}
