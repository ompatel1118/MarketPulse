import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Badge, EmptyState, ErrorState, LoadingState, PageHeader, Select } from '../components/UI'
import api from '../services/api'

const palette = ['#1d4ed8', '#0284c7', '#16a34a', '#d97706', '#7c3aed', '#64748b']
export default function AnalyticsPage() {
  const [days, setDays] = useState('30')
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    const controller = new AbortController()
    api.get('/api/analytics/overview', { params: { days }, signal: controller.signal }).then(({ data }) => setReport(data)).catch((e) => {
      if (e.name !== 'CanceledError') setError(e.response?.data?.message || 'Analytics could not be loaded.')
    }).finally(() => setLoading(false))
    return () => controller.abort()
  }, [days])
  const metrics = report?.metrics
  const charts = report?.charts
  return <section className="module-page"><PageHeader eyebrow="Insights" title="Analytics" description="Current saved records and tracked activity from your workspace." actions={<Select label="Time range" value={days} onChange={(e) => { setLoading(true); setError(''); setDays(e.target.value) }}><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></Select>} />
    {error && <ErrorState title="Report unavailable">{error}</ErrorState>}{loading ? <LoadingState label="Loading analytics" /> : metrics && <>
      <div className="task-kpis analytics-kpis">{[['Companies', metrics.totalCompanies], ['Contacts', metrics.totalContacts], ['Leads', metrics.totalLeads], ['High intent companies', metrics.highIntentCompanies], ['Task completion', `${metrics.taskCompletionRate}%`], ['Overdue tasks', metrics.overdueTasks]].map(([label, value]) => <article key={label}><span>{label}</span><strong>{value}</strong></article>)}</div>
      <div className="analytics-chart-grid"><article className="task-detail-card"><h2>Lead status</h2>{charts.leadsByStatus.length ? <ResponsiveContainer width="100%" height={260}><BarChart data={charts.leadsByStatus}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="_id" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" fill="#1d4ed8" radius={[4,4,0,0]} /></BarChart></ResponsiveContainer> : <EmptyState title="No lead records">Lead status chart appears when saved leads exist.</EmptyState>}</article><article className="task-detail-card"><h2>Company intent distribution</h2>{charts.intentDistribution.length ? <ResponsiveContainer width="100%" height={260}><PieChart><Pie data={charts.intentDistribution} dataKey="count" nameKey="_id" outerRadius={85} label>{charts.intentDistribution.map((item, index) => <Cell key={item._id} fill={palette[index % palette.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer> : <EmptyState title="No company records">Intent distribution appears when saved companies exist.</EmptyState>}</article><article className="task-detail-card"><h2>Campaign status</h2>{charts.campaignsByStatus.length ? <ul>{charts.campaignsByStatus.map((item) => <li key={item._id}>{item._id} <Badge>{item.count}</Badge></li>)}</ul> : <EmptyState title="No campaign records">No saved campaigns are available for this report.</EmptyState>}</article><article className="task-detail-card"><h2>Recent tracked activity</h2>{report.recentActivity.length ? <ul>{report.recentActivity.map((activity) => <li key={activity.id}><Link to={`/companies/${activity.companyId}`}>{activity.company}</Link> · {activity.eventType} · +{activity.scoreAwarded} · {new Date(activity.occurredAt).toLocaleDateString()}</li>)}</ul> : <EmptyState title="No tracked activity">No backend activity events were recorded in this time range.</EmptyState>}</article></div><p className="field-hint">Report generated {new Date(report.generatedAt).toLocaleString()}. Metrics reflect records currently stored in MarketPulse.</p>
    </>}{!loading && !error && !metrics && <EmptyState title="No analytics response">No data was returned by the analytics API.</EmptyState>}</section>
}
