import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from '../layouts/AppLayout'
import { LoadingState } from '../components/UI'
import ModulePlaceholder from '../pages/ModulePlaceholder'
import NotFoundPage from '../pages/NotFoundPage'
import AuthLayout from '../layouts/AuthLayout'
import LoginPage from '../pages/auth/LoginPage'
import RegisterPage from '../pages/auth/RegisterPage'
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage'
import CompanyManagementLayout from '../layouts/CompanyManagementLayout'
import CompaniesPage from '../pages/CompaniesPage'
import CompanyDetailPage from '../pages/CompanyDetailPage'
import ContactManagementLayout from '../layouts/ContactManagementLayout'
import ContactsPage from '../pages/ContactsPage'
import ContactDetailPage from '../pages/ContactDetailPage'
import LeadManagementLayout from '../layouts/LeadManagementLayout'
import LeadsPage from '../pages/LeadsPage'
import LeadDetailPage from '../pages/LeadDetailPage'
import CampaignManagementLayout from '../layouts/CampaignManagementLayout'
import CampaignsPage from '../pages/CampaignsPage'
import CampaignDetailPage from '../pages/CampaignDetailPage'
import SalesDataLayout from '../layouts/SalesDataLayout'
import ProtectedRoute from './ProtectedRoute'
import ResetPasswordPage from '../pages/auth/ResetPasswordPage'
import { navigationGroups } from './navigation'

const DashboardPage = lazy(() => import('../pages/DashboardPage'))
const TasksPage = lazy(() => import('../pages/TasksPage'))
const TaskDetailPage = lazy(() => import('../pages/TaskDetailPage'))
const AnalyticsPage = lazy(() => import('../pages/AnalyticsPage'))
const NotificationsPage = lazy(() => import('../pages/NotificationsPage'))
const SettingsPage = lazy(() => import('../pages/SettingsPage'))
const FoundationPage = lazy(() => import('../pages/FoundationPage'))

const withSuspense = (element) => (
  <Suspense fallback={<LoadingState label="Loading workspace view" />}>{element}</Suspense>
)

const modules = navigationGroups.flatMap((group) => group.items.map((item) => ({ ...item, group: group.label })))
const placeholderModules = modules.filter((module) => !['/dashboard', '/companies', '/contacts', '/leads', '/campaigns', '/tasks', '/analytics', '/notifications', '/settings'].includes(module.path))

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<AuthLayout><LoginPage /></AuthLayout>} />
      <Route path="/register" element={<AuthLayout><RegisterPage /></AuthLayout>} />
      <Route path="/forgot-password" element={<AuthLayout><ForgotPasswordPage /></AuthLayout>} />
      <Route path="/reset-password" element={<AuthLayout><ResetPasswordPage /></AuthLayout>} />
      <Route element={<ProtectedRoute />}>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={withSuspense(<DashboardPage />)} />
        <Route path="tasks" element={withSuspense(<TasksPage />)} />
        <Route path="tasks/:taskId" element={withSuspense(<TaskDetailPage />)} />
        <Route path="analytics" element={withSuspense(<AnalyticsPage />)} />
        <Route path="notifications" element={withSuspense(<NotificationsPage />)} />
        <Route path="settings" element={withSuspense(<SettingsPage />)} />
        <Route element={<SalesDataLayout />}>
          <Route path="companies" element={<CompanyManagementLayout />}>
            <Route index element={<CompaniesPage />} />
            <Route path=":companyId" element={<CompanyDetailPage />} />
          </Route>
          <Route path="contacts" element={<ContactManagementLayout />}>
            <Route index element={<ContactsPage />} />
            <Route path=":contactId" element={<ContactDetailPage />} />
          </Route>
          <Route path="leads" element={<LeadManagementLayout />}>
            <Route index element={<LeadsPage />} />
            <Route path=":leadId" element={<LeadDetailPage />} />
          </Route>
          <Route path="campaigns" element={<CampaignManagementLayout />}>
            <Route index element={<CampaignsPage />} />
            <Route path=":campaignId" element={<CampaignDetailPage />} />
          </Route>
        </Route>
        {placeholderModules.map((module) => (
          <Route key={module.path} path={module.path.slice(1)} element={<ModulePlaceholder module={module} />} />
        ))}
        <Route path="profile" element={withSuspense(<SettingsPage />)} />
        <Route path="design-system" element={withSuspense(<FoundationPage />)} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      </Route>
    </Routes>
  )
}
