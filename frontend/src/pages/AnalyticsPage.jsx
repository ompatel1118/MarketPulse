import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon'
import { Badge, Button, EmptyState, ErrorState, LoadingState, PageHeader, Select } from '../components/UI'
import api from '../services/api'

const LazyLeadStatusChart = lazy(() => import('../components/dashboard/DashboardCharts').then((m) => ({ default: m.LeadStatusChart })))
const LazyIntentChart = lazy(() => import('../components/dashboard/DashboardCharts').then((m) => ({ default: m.IntentDistributionChart })))
const LazyCampaignChart = lazy(() => import('../components/dashboard/DashboardCharts').then((m) => ({ default: m.CampaignPerformanceChart })))
const LazyTaskChart = lazy(() => import('../components/dashboard/DashboardCharts').then((m) => ({ default: m.TaskStatusChart })))
const LazyActivityChart = lazy(() => import('../components/dashboard/DashboardCharts').then((m) => ({ default: m.ActivitySummaryChart })))

export default function AnalyticsPage() {
  const [days, setDays] = useState('30')
  const [report, setReport] = useState(null)
  const [dashboard, setDashboard] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [reload, setReload] = useState(0)

  const loadAnalytics = useCallback(async (signal) => {
    if (signal.aborted) return
    setError('')
    setLoading(true)
    try {
      const [overviewRes, dashRes] = await Promise.all([
        api.get('/api/analytics/overview', { params: { days }, signal }),
        api.get('/api/analytics/dashboard', { signal }),
      ])
      if (signal.aborted) return
      setReport(overviewRes.data)
      setDashboard(dashRes.data)
    } catch (e) {
      if (!['CanceledError', 'AbortError'].includes(e.name)) {
        setReport(null)
        setDashboard(null)
        setError(e.response?.data?.message || 'Analytics could not be loaded.')
      }
    } finally {
      if (!signal.aborted) setLoading(false)
    }
  }, [days])

  useEffect(() => {
    const controller = new AbortController()
    const timer = Promise.resolve().then(() => loadAnalytics(controller.signal))
    void timer
    return () => controller.abort()
  }, [loadAnalytics, reload])

  const metrics = report?.metrics
  const charts = report?.charts

  const kpiCards = metrics ? [
    { label: 'Companies', value: metrics.totalCompanies, tone: 'blue', icon: 'building' },
    { label: 'Contacts', value: metrics.totalContacts, tone: 'navy', icon: 'users' },
    { label: 'Leads', value: metrics.totalLeads, tone: 'blue', icon: 'target' },
    { label: 'High-Intent Accounts', value: metrics.highIntentCompanies, tone: 'green', icon: 'chart' },
    { label: 'Conversion Rate', value: `${dashboard?.conversionRate ?? 0}%`, tone: 'green', icon: 'check' },
    { label: 'Pipeline Value', value: `$${Number(dashboard?.revenuePipeline || 0).toLocaleString()}`, tone: 'navy', icon: 'chart' },
    { label: 'Task Completion', value: `${metrics.taskCompletionRate}%`, tone: 'green', icon: 'check' },
    { label: 'Overdue Tasks', value: metrics.overdueTasks, tone: metrics.overdueTasks ? 'amber' : 'neutral', icon: 'bell' },
  ] : []

  return (
    <section className="module-page">
      <PageHeader
        eyebrow="Insights · Performance"
        title="Analytics"
        description="Real-time reports built from saved accounts, leads, campaigns, tasks, and tracked website activity."
        actions={
          <div className="company-row-actions">
            <Select
              label="Time range"
              value={days}
              onChange={(e) => { setLoading(true); setError(''); setDays(e.target.value) }}
            >
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </Select>
            <Button variant="secondary" onClick={() => { setLoading(true); setReload((x) => x + 1) }}>Refresh</Button>
          </div>
        }
      />

      {error && (
        <ErrorState title="Report unavailable">
          {error}
          <Button variant="secondary" onClick={() => { setLoading(true); setReload((x) => x + 1) }}>Retry</Button>
        </ErrorState>
      )}

      {loading ? (
        <LoadingState label="Loading analytics" />
      ) : metrics ? (
        <>
          <div className="analytics-kpi-grid">
            {kpiCards.map((card) => (
              <article className="company-summary-card" key={card.label}>
                <div className="company-summary-heading">
                  <span>{card.label}</span>
                  <span className={`company-summary-icon company-icon-${card.tone}`} aria-hidden="true"><Icon name={card.icon} size={17} /></span>
                </div>
                <strong>{card.value}</strong>
              </article>
            ))}
          </div>

          <Suspense fallback={<LoadingState label="Loading charts" />}>
            <div className="analytics-chart-grid">
              <LazyLeadStatusChart data={charts?.leadsByStatus || []} />
              <LazyIntentChart data={charts?.intentDistribution || []} />
              <LazyCampaignChart data={charts?.campaignPerformance || []} />
              <LazyTaskChart tasksByStatus={charts?.tasksByStatus || []} tasksByPriority={charts?.tasksByPriority || []} />
              <LazyActivityChart data={charts?.activityByType || []} />
              <article className="dashboard-panel">
                <header className="dashboard-panel-header">
                  <div><h2>Recent tracked activity</h2><p>Last {report.rangeDays} days</p></div>
                  <Link className="dashboard-text-link" to="/companies">Companies →</Link>
                </header>
                {report.recentActivity?.length ? (
                  <ul className="analytics-activity-list">
                    {report.recentActivity.map((activity) => (
                      <li key={activity.id}>
                        <div>
                          <Link className="companies-name-link" to={`/companies/${activity.companyId}`}>{activity.company}</Link>
                          <small>{activity.eventType.replaceAll('_', ' ')}</small>
                        </div>
                        <div className="analytics-activity-meta">
                          <Badge tone="blue">+{activity.scoreAwarded}</Badge>
                          <time>{new Date(activity.occurredAt).toLocaleDateString()}</time>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState title="No tracked activity">No website events were recorded in the selected window.</EmptyState>
                )}
              </article>
            </div>
          </Suspense>

          <p className="field-hint">
            Report generated {new Date(report.generatedAt).toLocaleString()}. Every figure reflects persisted database records.
          </p>
        </>
      ) : (
        !error && <EmptyState title="No analytics response">No data was returned by the analytics API.</EmptyState>
      )}
    </section>
  )
}
