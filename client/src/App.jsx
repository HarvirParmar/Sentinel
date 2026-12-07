
import { useMemo, useState } from 'react'
import './App.css'
import { getIncidentStats } from './utils/incidentStats'

const API = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '')

function App() {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [registering, setRegistering] = useState(false)

  const [incidents, setIncidents] = useState([])
  const [profile, setProfile] = useState(null)
  const [users, setUsers] = useState([])
  const [view, setView] = useState('dashboard')
  const [message, setMessage] = useState('')

  const [authLoading, setAuthLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [loadingIncidents, setLoadingIncidents] = useState(false)
  const [loadingUsers, setLoadingUsers] = useState(false)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [categoryFilter, setCategoryFilter] = useState('All')

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Phishing',
    severity: 'Medium'
  })

  const stats = useMemo(() => getIncidentStats(incidents), [incidents])

  const filteredIncidents = useMemo(() => {
    return incidents.filter(incident => {
      const searchText = search.toLowerCase()
      const matchesSearch =
        incident.title.toLowerCase().includes(searchText) ||
        incident.description.toLowerCase().includes(searchText) ||
        incident.category.toLowerCase().includes(searchText)

      const matchesStatus =
        statusFilter === 'All' || incident.status === statusFilter

      const matchesCategory =
        categoryFilter === 'All' || incident.category === categoryFilter

      return matchesSearch && matchesStatus && matchesCategory
    })
  }, [incidents, search, statusFilter, categoryFilter])

  const recentIncidents = useMemo(() => {
    return [...incidents]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5)
  }, [incidents])

  const readResponse = async response => {
    const text = await response.text()
    let data = {}

    try {
      data = text ? JSON.parse(text) : {}
    } catch {
      data = { message: text || 'The server returned an invalid response.' }
    }

    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong. Please try again.')
    }

    return data
  }

  const request = async (path, method = 'GET', body = null) => {
    const response = await fetch(`${API}${path}`, {
      method,
      headers: {
        ...(body !== null ? { 'Content-Type': 'application/json' } : {}),
        Authorization: `Bearer ${token}`
      },
      ...(body !== null ? { body: JSON.stringify(body) } : {})
    })

    return readResponse(response)
  }

  const loadIncidents = async (currentToken = token) => {
    setLoadingIncidents(true)

    try {
      const response = await fetch(`${API}/incidents`, {
        headers: { Authorization: `Bearer ${currentToken}` }
      })

      const data = await readResponse(response)
      setIncidents(data)
      return data
    } catch (error) {
      setMessage(error.message)
      return null
    } finally {
      setLoadingIncidents(false)
    }
  }

  const loadProfile = async (currentToken = token) => {
    try {
      const response = await fetch(`${API}/users/profile`, {
        headers: { Authorization: `Bearer ${currentToken}` }
      })

      const data = await readResponse(response)
      setProfile({ ...data, password: '' })
      return data
    } catch (error) {
      setMessage(error.message)
      return null
    }
  }

  const loadUsers = async (currentToken = token) => {
    setLoadingUsers(true)

    try {
      const response = await fetch(`${API}/users`, {
        headers: { Authorization: `Bearer ${currentToken}` }
      })

      const data = await readResponse(response)
      setUsers(data)
      return data
    } catch (error) {
      setMessage(error.message)
      return null
    } finally {
      setLoadingUsers(false)
    }
  }

  const login = async e => {
    e.preventDefault()
    setAuthLoading(true)
    setMessage('')

    try {
      const response = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })

      const data = await readResponse(response)

      setToken(data.token)
      setUser(data.user)
      setView('dashboard')
      setPassword('')

      setMessage('Welcome to Sentinel.')

      await Promise.all([
        loadIncidents(data.token),
        loadProfile(data.token),
        data.user.role === 'admin'
          ? loadUsers(data.token)
          : Promise.resolve(setUsers([]))
      ])
    } catch (error) {
      setMessage(error.message)
    } finally {
      setAuthLoading(false)
    }
  }

  const register = async e => {
    e.preventDefault()
    setAuthLoading(true)
    setMessage('')

    try {
      const response = await fetch(`${API}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
      })

      await readResponse(response)

      setMessage('Account created successfully. You can now sign in.')
      setRegistering(false)
      setName('')
      setPassword('')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setAuthLoading(false)
    }
  }

  const createIncident = async e => {
    e.preventDefault()
    setSaving(true)
    setMessage('')

    try {
      await request('/incidents', 'POST', form)

      setForm({
        title: '',
        description: '',
        category: 'Phishing',
        severity: 'Medium'
      })

      await loadIncidents()
      setMessage('Security incident reported successfully.')
      setView('incidents')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSaving(false)
    }
  }

  const updateIncident = async (id, status) => {
    setSaving(true)
    setMessage('')

    try {
      await request(`/incidents/${id}`, 'PUT', { status })
      await loadIncidents()
      setMessage('Incident status updated successfully.')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSaving(false)
    }
  }

  const deleteIncident = async id => {
    if (!window.confirm('Are you sure you want to delete this incident?')) {
      return
    }

    setSaving(true)
    setMessage('')

    try {
      await request(`/incidents/${id}`, 'DELETE')
      await loadIncidents()
      setMessage('Incident deleted successfully.')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSaving(false)
    }
  }

  const updateProfile = async e => {
    e.preventDefault()
    setSaving(true)
    setMessage('')

    try {
      const data = await request('/users/profile', 'PUT', {
        name: profile.name,
        email: profile.email,
        password: profile.password || ''
      })

      setProfile({ ...data.user, password: '' })
      setUser(currentUser => ({
        ...currentUser,
        name: data.user.name,
        email: data.user.email
      }))

      if (user.role === 'admin') {
        await loadUsers()
      }

      setMessage(data.message || 'Profile updated successfully.')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSaving(false)
    }
  }

  const deleteUser = async id => {
    if (!window.confirm('Are you sure you want to delete this user?')) {
      return
    }

    setSaving(true)
    setMessage('')

    try {
      await request(`/users/${id}`, 'DELETE')
      setUsers(currentUsers =>
        currentUsers.filter(currentUser => currentUser._id !== id)
      )
      setMessage('User deleted successfully.')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSaving(false)
    }
  }

  const navigate = (e, nextView) => {
    e.preventDefault()
    setView(nextView)
    setMessage('')

    if (nextView === 'users' && user.role === 'admin') {
      loadUsers()
    }
  }

  const logout = () => {
    setUser(null)
    setToken('')
    setIncidents([])
    setProfile(null)
    setUsers([])
    setEmail('')
    setPassword('')
    setName('')
    setRegistering(false)
    setView('dashboard')
    setMessage('You have signed out.')
    setSearch('')
    setStatusFilter('All')
    setCategoryFilter('All')
  }

  const formatDate = date => {
    if (!date) return 'Date unavailable'

    return new Date(date).toLocaleDateString('en-CA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const renderIncidentCard = incident => (
    <article className="incident-card" key={incident._id} data-testid="incident-card">
      <div className="incident-heading">
        <h3>{incident.title}</h3>
        <span className={`severity ${incident.severity.toLowerCase()}`}>
          {incident.severity}
        </span>
      </div>

      <p>{incident.description}</p>

      <div className="incident-details">
        <span>{incident.category}</span>
        <span>Status: {incident.status}</span>
        <span>Reported by: {incident.reportedBy?.name || 'Unknown'}</span>
        <span>{formatDate(incident.createdAt)}</span>
      </div>

      {user.role === 'admin' && (
        <div className="admin-actions">
          <select
            aria-label={`Status for ${incident.title}`}
            value={incident.status}
            onChange={e => updateIncident(incident._id, e.target.value)}
            disabled={saving}
          >
            <option>Open</option>
            <option>Under Investigation</option>
            <option>Resolved</option>
          </select>

          <button
            className="delete-button"
            onClick={() => deleteIncident(incident._id)}
            disabled={saving}
          >
            Delete
          </button>
        </div>
      )}
    </article>
  )

  if (!user) {
    return (
      <main className="auth-page">
        <div className="auth-card">
          <div className="brand-mark">S</div>
          <h1>SENTINEL</h1>
          <p className="subtitle">Security Incident Management System</p>

          <h2>{registering ? 'Create Account' : 'Welcome Back'}</h2>

          <form data-testid="auth-form" onSubmit={registering ? register : login}>
            {registering && (
              <input
                type="text"
                placeholder="Full name"
                value={name}
                onChange={e => setName(e.target.value)}
                required
              />
            )}

            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              minLength="8"
              required
            />

            <button type="submit" disabled={authLoading}>
              {authLoading
                ? 'Please wait...'
                : registering
                  ? 'Create Account'
                  : 'Sign In'}
            </button>
          </form>

          <p className="switch-auth">
            {registering ? 'Already registered?' : 'New to Sentinel?'}
            <button
              type="button"
              onClick={() => {
                setRegistering(!registering)
                setMessage('')
              }}
            >
              {registering ? 'Sign In' : 'Create Account'}
            </button>
          </p>

          {message && <p className="message" role="status">{message}</p>}
        </div>
      </main>
    )
  }

  const pageTitles = {
    dashboard: 'Security Dashboard',
    report: 'Report a Security Incident',
    incidents: 'Security Incidents',
    profile: 'My Profile',
    users: 'User Management'
  }

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="side-brand">
          <span>S</span>
          <h2>SENTINEL</h2>
        </div>

        <p className="side-label">MAIN MENU</p>

        <a
          className={view === 'dashboard' ? 'active' : ''}
          href="#dashboard"
          onClick={e => navigate(e, 'dashboard')}
        >
          Dashboard
        </a>

        <a
          className={view === 'report' ? 'active' : ''}
          href="#report"
          onClick={e => navigate(e, 'report')}
        >
          Report Incident
        </a>

        <a
          className={view === 'incidents' ? 'active' : ''}
          href="#incidents"
          onClick={e => navigate(e, 'incidents')}
        >
          Incidents
        </a>

        <p className="side-label">ACCOUNT</p>

        <a
          className={view === 'profile' ? 'active' : ''}
          href="#profile"
          onClick={e => navigate(e, 'profile')}
        >
          My Profile
        </a>

        {user.role === 'admin' && (
          <a
            className={view === 'users' ? 'active' : ''}
            href="#users"
            onClick={e => navigate(e, 'users')}
          >
            Users
          </a>
        )}

        <div className="side-user">
          <strong>{user.name}</strong>
          <span>{user.role}</span>
          <button onClick={logout}>Sign Out</button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p>SECURITY OPERATIONS</p>
            <h1>{pageTitles[view]}</h1>
          </div>
          <span className="role-tag">{user.role.toUpperCase()}</span>
        </header>

        {message && (
          <p className="message dashboard-message" role="status">
            {message}
          </p>
        )}

        {view === 'dashboard' && (
          <>
            <section className="welcome-panel">
              <div>
                <p className="welcome-eyebrow">SENTINEL SECURITY OPERATIONS</p>
                <h2>Welcome back, {user.name}.</h2>
                <p>
                  Monitor security activity and keep track of reported incidents
                  from one place.
                </p>
              </div>
              <button
                className="welcome-button"
                onClick={() => {
                  setView('report')
                  setMessage('')
                }}
              >
                + Report an Incident
              </button>
            </section>

            <section className="stats" data-testid="dashboard-stats">
              <div className="stat-card">
                <span>Total Incidents</span>
                <strong>{stats.total}</strong>
              </div>

              <div className="stat-card">
                <span>Open Incidents</span>
                <strong>{stats.open}</strong>
              </div>

              <div className="stat-card">
                <span>Under Investigation</span>
                <strong>{stats.underInvestigation}</strong>
              </div>

              <div className="stat-card">
                <span>Resolved</span>
                <strong>{stats.resolved}</strong>
              </div>
                        </section>

            <p className="section-description">
              Sentinel provides a centralized view of security incidents and their investigation status.
            </p>

            <section className="panel recent-panel">
              <div className="panel-heading">
                <div>
                  <h2>Recent Security Incidents</h2>
                  <p className="section-description">
                    The latest activity recorded in Sentinel.
                  </p>
                </div>

                <button
                  className="refresh"
                  onClick={() => loadIncidents()}
                  disabled={loadingIncidents}
                >
                  {loadingIncidents ? 'Loading...' : 'Refresh'}
                </button>
              </div>

              {loadingIncidents ? (
                <p className="empty">Loading recent activity...</p>
              ) : recentIncidents.length === 0 ? (
                <p className="empty">
                  No incidents have been reported yet. New reports will appear here.
                </p>
              ) : (
                <div className="incident-list">
                  {recentIncidents.map(renderIncidentCard)}
                </div>
              )}

              {incidents.length > 0 && (
                <button
                  className="view-all-button"
                  onClick={() => setView('incidents')}
                >
                  View All Incidents
                </button>
              )}
            </section>
          </>
        )}

        {view === 'report' && (
          <section className="panel" id="report">
            <h2>Report a Security Incident</h2>
            <p className="section-description">
              Provide the details below to submit a new security report.
            </p>

            <form
              className="incident-form"
              data-testid="incident-form"
              onSubmit={createIncident}
            >
              <label>Incident Title</label>
              <input
                placeholder="Incident title"
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
                required
              />

              <label>Incident Category</label>
              <select
                value={form.category}
                onChange={e => setForm({ ...form, category: e.target.value })}
              >
                <option>Phishing</option>
                <option>Unauthorized Access</option>
                <option>Malware</option>
                <option>Suspicious Activity</option>
                <option>Data Exposure</option>
                <option>Other</option>
              </select>

              <label>Severity Level</label>
              <select
                value={form.severity}
                onChange={e => setForm({ ...form, severity: e.target.value })}
              >
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
                <option>Critical</option>
              </select>

              <label>Description</label>
              <textarea
                placeholder="Describe what happened..."
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
                required
              />

              <button type="submit" disabled={saving}>
                {saving ? 'Submitting...' : 'Submit Incident Report'}
              </button>
            </form>
          </section>
        )}

        {view === 'incidents' && (
          <section className="panel" id="incidents">
            <div className="panel-heading">
              <div>
                <h2>Security Incidents</h2>
                <p className="section-description">
                  Search and review reported security events.
                </p>
              </div>

              <button
                className="refresh"
                onClick={() => loadIncidents()}
                disabled={loadingIncidents}
              >
                {loadingIncidents ? 'Loading...' : 'Refresh'}
              </button>
            </div>

            <div className="incident-filters">
              <input
                type="search"
                placeholder="Search incidents..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                aria-label="Search incidents"
              />

              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                aria-label="Filter by status"
              >
                <option>All</option>
                <option>Open</option>
                <option>Under Investigation</option>
                <option>Resolved</option>
              </select>

              <select
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
              >
                <option>All</option>
                <option>Phishing</option>
                <option>Unauthorized Access</option>
                <option>Malware</option>
                <option>Suspicious Activity</option>
                <option>Data Exposure</option>
                <option>Other</option>
              </select>
            </div>

            <p className="results-count">
              Showing {filteredIncidents.length} of {incidents.length} incidents
            </p>

            {loadingIncidents ? (
              <p className="empty">Loading incidents...</p>
            ) : filteredIncidents.length === 0 ? (
              <p className="empty">
                No matching incidents found. Try changing your search or filters.
              </p>
            ) : (
              <div className="incident-list" data-testid="incident-list">
                {filteredIncidents.map(renderIncidentCard)}
              </div>
            )}
          </section>
        )}

        {view === 'profile' && (
          <section className="panel">
            <h2>Account Information</h2>
            <p className="section-description">
              Update your personal information and account details.
            </p>

            {profile ? (
              <form className="incident-form" onSubmit={updateProfile}>
                <label>Full Name</label>
                <input
                  value={profile.name || ''}
                  onChange={e => setProfile({ ...profile, name: e.target.value })}
                  required
                />

                <label>Email Address</label>
                <input
                  type="email"
                  value={profile.email || ''}
                  onChange={e => setProfile({ ...profile, email: e.target.value })}
                  required
                />

                <label>New Password</label>
                <input
                  type="password"
                  placeholder="Leave blank to keep your current password"
                  value={profile.password || ''}
                  onChange={e => setProfile({ ...profile, password: e.target.value })}
                  minLength="8"
                />

                <button type="submit" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Profile Changes'}
                </button>
              </form>
            ) : (
              <p className="empty">Loading profile information...</p>
            )}

            <div className="incident-details">
              <span>Account Role: {user.role}</span>
            </div>
          </section>
        )}

        {view === 'users' && user.role === 'admin' && (
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>Registered Users</h2>
                <p className="section-description">
                  View and manage registered Sentinel accounts.
                </p>
              </div>

              <button
                className="refresh"
                onClick={() => loadUsers()}
                disabled={loadingUsers}
              >
                {loadingUsers ? 'Loading...' : 'Refresh'}
              </button>
            </div>

            {loadingUsers ? (
              <p className="empty">Loading users...</p>
            ) : users.length === 0 ? (
              <p className="empty">No users found.</p>
            ) : (
              <div className="incident-list">
                {users.map(person => (
                  <article className="incident-card" key={person._id}>
                    <div className="incident-heading">
                      <h3>{person.name}</h3>
                      <span className="role-tag">
                        {person.role.toUpperCase()}
                      </span>
                    </div>

                    <div className="incident-details">
                      <span>Email: {person.email}</span>
                      <span>
                        Registered: {formatDate(person.createdAt)}
                      </span>
                    </div>

                    {profile && person._id !== profile._id && (
                      <div className="admin-actions">
                        <button
                          className="delete-button"
                          onClick={() => deleteUser(person._id)}
                          disabled={saving}
                        >
                          Delete User
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  )
}

export default App
