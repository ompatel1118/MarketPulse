import { Suspense, lazy, useEffect, useState } from 'react'
import { Button, EmptyState, ErrorState, LoadingState, PageHeader, Select } from '../components/UI'
import MetricCard from '../components/dashboard/MetricCard'
import HighIntentCompanies from '../components/dashboard/HighIntentCompanies'
import RecentActivity from '../components/dashboard/RecentActivity'
import api from '../services/api'

const LazyLeadStatusChart = lazy(() => import('../components/dashboard/DashboardCharts').then((m) => ({ default: m.LeadStatusChart })))
const LazyIntentChart = lazy(() => import('../components/dashboard/DashboardCharts').then((m) => ({ default: m.IntentDistributionChart })))
const LazyIndustryChart = lazy(() => import('../components/dashboard/DashboardCharts').then((m) => ({ default: m.IndustryBreakdownChart })))
const LazyCampaignChart = lazy(() => import('../components/dashboard/DashboardCharts').then((m) => ({ default: m.CampaignPerformanceChart })))

export default function DashboardPage() {
  const [days, setDays] = useState('30')
  const [overview, setOverview] = useState(null)
  const [dashboard, setDashboard] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      api.get('/api/analytics/overview', { params: { days }, signal: controller.signal }),
      api.get('/api/analytics/dashboard', { signal: controller.signal }),
    ])
      .then(([overviewRes, dashRes]) => {
        if (controller.signal.aborted) return
        setOverview(overviewRes.data)
        setDashboard(dashRes.data)
      })
      .catch((e) => {
        if (!['CanceledError', 'AbortError'].includes(e.name)) {
          setOverview(null)
          setDashboard(null)
          setError(e.response?.data?.message || 'Dashboard could not be loaded.')
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [days, reload])

  const metrics = overview?.metrics
  const cards = metrics ? [
    { label: 'Companies', value: metrics.totalCompanies, detail: `${metrics.highIntentCompanies} high-intent`, icon: 'building', tone: 'blue', path: '/companies' },
    { label: 'Contacts', value: metrics.totalContacts, detail: 'Linked account people', icon: 'users', tone: 'navy', path: '/contacts' },
    { label: 'Leads', value: metrics.totalLeads, detail: `${dashboard?.conversionRate ?? 0}% conversion rate`, icon: 'target', tone: 'green', path: '/leads' },
    { label: 'Pipeline value', value: `$${Number(dashboard?.revenuePipeline || 0).toLocaleString()}`, detail: `${dashboard?.convertedLeads ?? 0} converted`, icon: 'chart', tone: 'blue', path: '/leads' },
    { label: 'Task completion', value: `${metrics.taskCompletionRate}%`, detail: `${metrics.overdueTasks} overdue`, icon: 'check', tone: metrics.overdueTasks ? 'amber' : 'green', path: '/tasks' },
    { label: 'Active campaigns', value: dashboard?.activeCampaigns ?? 0, detail: `${metrics.unreadNotifications} unread notices`, icon: 'campaign', tone: 'navy', path: '/campaigns' },
  ] : []

  return (
    <section className="dashboard-page">
      <PageHeader
        eyebrow="Overview"
        title="Sales intelligence"
        description="Saved account metrics, pipeline momentum, high-intent companies, and follow-up activity."
        actions={
          <Select
            label="Activity window"
            value={days}
            onChange={(e) => { setLoading(true); setError(''); setDays(e.target.value) }}
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </Select>
        }
      />

      {error && (
        <ErrorState title="Dashboard unavailable">
          {error}
          <Button variant="secondary" onClick={() => { setLoading(true); setError(''); setReload((value) => value + 1) }}>Retry</Button>
        </ErrorState>
      )}

      {loading ? (
        <LoadingState label="Loading workspace metrics" />
      ) : metrics ? (
        <>
          <div className="dashboard-metrics-grid">
            {cards.map((metric) => <MetricCard key={metric.label} metric={metric} />)}
          </div>

          <Suspense fallback={<LoadingState label="Loading charts" />}>
            <div className="dashboard-charts-grid">
              <LazyLeadStatusChart data={overview.charts?.leadsByStatus || []} />
              <LazyIntentChart data={overview.charts?.intentDistribution || []} />
              <LazyIndustryChart data={dashboard?.chartData?.companiesByIndustry || []} />
              <LazyCampaignChart data={overview.charts?.campaignPerformance || dashboard?.chartData?.campaignPerformance || []} />
            </div>
          </Suspense>

          <div className="dashboard-bottom-grid">
            <HighIntentCompanies companies={dashboard?.chartData?.highIntentCompanies || []} />
            <RecentActivity activities={overview.recentActivity || []} />
          </div>

          <p className="field-hint">
            Metrics reflect saved MarketPulse records. Updated {new Date(overview.generatedAt).toLocaleString()}.
          </p>
        </>
      ) : (
        !error && <EmptyState title="No dashboard data">The analytics service returned no report.</EmptyState>
      )}
    </section>
  )
}
