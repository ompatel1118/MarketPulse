import { useCallback, useEffect, useRef, useState } from 'react'
import Modal from '../components/Modal'
import PasswordField from '../components/auth/PasswordField'
import Table from '../components/Table'
import Toast from '../components/Toast'
import { Badge, Button, ErrorState, Input, LoadingState, PageHeader, Select } from '../components/UI'
import useAuth from '../context/useAuth'
import api from '../services/api'
import { getPasswordStrength, validateEmail } from '../utils/authValidation'

const roleLabels = {
  admin: 'Admin',
  sales_manager: 'Sales manager',
  sales_rep: 'Sales representative',
  marketing_manager: 'Marketing manager',
}
const roles = ['admin', 'sales_manager', 'sales_rep', 'marketing_manager']

export default function SettingsPage() {
  const { user, refreshUser } = useAuth()
  const isAdmin = user?.role === 'admin'
  const [profile, setProfile] = useState({ name: '', company: '', email: '' })
  const [prefs, setPrefs] = useState({ emailNotifications: true, inAppNotifications: true, timezone: 'UTC' })
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [passwordError, setPasswordError] = useState('')
  const [teamUsers, setTeamUsers] = useState([])
  const [newUserModal, setNewUserModal] = useState(false)
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'sales_rep' })
  const [newUserError, setNewUserError] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)

  const notify = useCallback((message, tone = 'success') => {
    window.clearTimeout(toastTimer.current)
    setToast({ message, tone })
    toastTimer.current = window.setTimeout(() => setToast(null), 4500)
  }, [])

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  const loadSettings = useCallback(async (signal) => {
    try {
      const requests = [
        api.get('/api/users/me/settings', { signal }),
        api.get('/api/auth/me', { signal }),
      ]
      if (isAdmin) requests.push(api.get('/api/users', { params: { limit: 100 }, signal }))
      const [settingsRes, authRes, usersRes] = await Promise.all(requests)
      const data = settingsRes.data.data || {}
      setProfile({
        name: data.name || '',
        company: data.company || '',
        email: authRes.data.user?.email || data.email || '',
      })
      if (data.preferences) {
        setPrefs({
          emailNotifications: Boolean(data.preferences.emailNotifications),
          inAppNotifications: data.preferences.inAppNotifications !== false,
          timezone: data.preferences.timezone || 'UTC',
        })
      }
      if (usersRes?.data?.data) setTeamUsers(usersRes.data.data)
    } catch (e) {
      if (!['CanceledError', 'AbortError'].includes(e.name)) {
        setError(e.response?.data?.message || 'Settings could not be loaded.')
      }
    } finally {
      setLoading(false)
    }
  }, [isAdmin])

  useEffect(() => {
    const controller = new AbortController()
    Promise.resolve().then(() => loadSettings(controller.signal))
    return () => controller.abort()
  }, [loadSettings])

  const saveProfile = async (event) => {
    event.preventDefault()
    if (!profile.name.trim()) {
      notify('Full name is required.', 'error')
      return
    }
    try {
      await api.patch('/api/auth/me', { name: profile.name.trim(), company: profile.company.trim() })
      await refreshUser()
      notify('Profile updated.')
    } catch (e) {
      notify(e.response?.data?.message || 'Profile could not be saved.', 'error')
    }
  }

  const savePrefs = async (event) => {
    event.preventDefault()
    try {
      const { data } = await api.put('/api/users/me/settings', { preferences: prefs })
      if (data.data?.preferences) setPrefs(data.data.preferences)
      notify('Notification preferences saved.')
    } catch (e) {
      notify(e.response?.data?.message || 'Preferences could not be saved.', 'error')
    }
  }

  const changePassword = async (event) => {
    event.preventDefault()
    setPasswordError('')
    if (!password.currentPassword) return setPasswordError('Enter your current password.')
    if (password.newPassword.length < 8 || password.newPassword.length > 128) return setPasswordError('New password must be 8 to 128 characters.')
    if (password.newPassword !== password.confirmPassword) return setPasswordError('New passwords do not match.')
    try {
      await api.put('/api/auth/change-password', {
        currentPassword: password.currentPassword,
        newPassword: password.newPassword,
      })
      setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' })
      notify('Password updated. Your session remains active.')
    } catch (e) {
      setPasswordError(e.response?.data?.message || 'Password could not be changed.')
    }
  }

  const updateMember = async (memberId, patch) => {
    try {
      const { data } = await api.put(`/api/users/${memberId}`, patch)
      setTeamUsers((current) => current.map((item) => (item._id === memberId ? data.data : item)))
      notify('Team member updated.')
    } catch (e) {
      notify(e.response?.data?.message || 'Could not update team member.', 'error')
    }
  }

  const createMember = async (event) => {
    event.preventDefault()
    setNewUserError('')
    if (!newUser.name.trim()) return setNewUserError('Enter a full name.')
    if (!validateEmail(newUser.email)) return setNewUserError('Enter a valid email address.')
    if (newUser.password.length < 8) return setNewUserError('Use a password of at least 8 characters.')
    try {
      const { data } = await api.post('/api/users', {
        name: newUser.name.trim(),
        email: newUser.email.trim(),
        password: newUser.password,
        role: newUser.role,
      })
      setTeamUsers((current) => [...current, data.data])
      setNewUser({ name: '', email: '', password: '', role: 'sales_rep' })
      setNewUserModal(false)
      notify('Team member created.')
    } catch (e) {
      setNewUserError(e.response?.data?.message || 'Could not create team member.')
    }
  }

  if (loading) return <LoadingState label="Loading account settings" />

  const strength = getPasswordStrength(password.newPassword)
  const teamColumns = [
    { key: 'name', label: 'Name' },
    { key: 'email', label: 'Email' },
    {
      key: 'role',
      label: 'Role',
      render: (member) => (
        <Select
          aria-label={`Role for ${member.name}`}
          value={member.role}
          disabled={member._id === (user?._id || user?.id)}
          onChange={(e) => updateMember(member._id, { role: e.target.value })}
        >
          {roles.map((r) => <option key={r} value={r}>{roleLabels[r]}</option>)}
        </Select>
      ),
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (member) => <Badge tone={member.isActive ? 'green' : 'red'}>{member.isActive ? 'Active' : 'Inactive'}</Badge>,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (member) => (
        <Button
          variant="secondary"
          className="button-small"
          disabled={member._id === (user?._id || user?.id)}
          onClick={() => updateMember(member._id, { isActive: !member.isActive })}
        >
          {member.isActive ? 'Deactivate' : 'Activate'}
        </Button>
      ),
    },
  ]

  return (
    <section className="module-page">
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        description="Manage your profile, notification preferences, and account security."
        actions={<Badge tone="blue">{roleLabels[user?.role] || 'User'}</Badge>}
      />

      {toast && <div className="companies-toast"><Toast message={toast.message} tone={toast.tone} /></div>}
      {error && <ErrorState title="Settings update failed">{error}</ErrorState>}

      <div className="settings-grid">
        <form className="task-detail-card settings-form" onSubmit={saveProfile}>
          <h2>Profile</h2>
          <Input label="Full name" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} required maxLength="120" />
          <Input label="Company" value={profile.company} onChange={(e) => setProfile({ ...profile, company: e.target.value })} maxLength="160" />
          <Input label="Email" value={profile.email} disabled hint="Contact an administrator to change your account email." />
          <Button type="submit">Save profile</Button>
        </form>

        <form className="task-detail-card settings-form" onSubmit={savePrefs}>
          <h2>Notifications and timezone</h2>
          <label className="setting-toggle">
            <input type="checkbox" checked={Boolean(prefs.inAppNotifications)} onChange={(e) => setPrefs({ ...prefs, inAppNotifications: e.target.checked })} />
            <span>In-app notifications</span>
          </label>
          <label className="setting-toggle">
            <input type="checkbox" checked={Boolean(prefs.emailNotifications)} onChange={(e) => setPrefs({ ...prefs, emailNotifications: e.target.checked })} />
            <span>Email notifications</span>
          </label>
          <Input label="Time zone" value={prefs.timezone} onChange={(e) => setPrefs({ ...prefs, timezone: e.target.value })} hint="Use an IANA name, such as UTC, America/New_York, or Asia/Kolkata." />
          <Button type="submit">Save preferences</Button>
        </form>

        <form className="task-detail-card settings-form" noValidate onSubmit={changePassword}>
          <h2>Change password</h2>
          <PasswordField label="Current password" name="currentPassword" autoComplete="current-password" value={password.currentPassword} onChange={(e) => { setPassword({ ...password, currentPassword: e.target.value }); setPasswordError('') }} required />
          <PasswordField label="New password" name="newPassword" autoComplete="new-password" value={password.newPassword} onChange={(e) => { setPassword({ ...password, newPassword: e.target.value }); setPasswordError('') }} required hint="Use 8 to 128 characters." />
          {password.newPassword && (
            <div className="password-strength" aria-live="polite">
              <span>Strength: {strength.label}</span>
              <span className="strength-meter"><i style={{ width: `${strength.score * 25}%` }} /></span>
            </div>
          )}
          <PasswordField label="Confirm new password" name="confirmPassword" autoComplete="new-password" value={password.confirmPassword} onChange={(e) => { setPassword({ ...password, confirmPassword: e.target.value }); setPasswordError('') }} required />
          {passwordError && <p className="field-error" role="alert">{passwordError}</p>}
          <Button type="submit">Update password</Button>
        </form>
      </div>

      {isAdmin && (
        <section className="company-list-panel settings-admin-panel" aria-labelledby="admin-team-title">
          <header className="company-list-heading">
            <div>
              <h2 id="admin-team-title">Team &amp; role management</h2>
              <p>Create team members, assign roles, and control account access.</p>
            </div>
            <Button onClick={() => setNewUserModal(true)}>+ Add team member</Button>
          </header>
          <div className="campaign-table-wrap">
            <Table columns={teamColumns} rows={teamUsers} caption="Workspace user accounts and role assignments." emptyMessage="No users found." />
          </div>
        </section>
      )}

      <Modal open={newUserModal} title="Add team member" onClose={() => setNewUserModal(false)}>
        <form className="settings-form" noValidate onSubmit={createMember}>
          <Input label="Full name" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} required />
          <Input label="Work email" type="email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} required />
          <PasswordField label="Temporary password" name="tempPassword" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} required hint="Minimum 8 characters." />
          <Select label="Role" value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}>
            {roles.map((r) => <option key={r} value={r}>{roleLabels[r]}</option>)}
          </Select>
          {newUserError && <p className="field-error" role="alert">{newUserError}</p>}
          <div className="dialog-actions">
            <Button variant="secondary" onClick={() => setNewUserModal(false)}>Cancel</Button>
            <Button type="submit">Create user</Button>
          </div>
        </form>
      </Modal>
    </section>
  )
}
