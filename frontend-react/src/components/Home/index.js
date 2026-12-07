import {Component} from 'react'
import {Link} from 'react-router-dom'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'

import {apiFetch, apiStatusConstants} from '../../config/api'
import ResQNetContext from '../../context/ResQNetContext'
import Header from '../Header'
import LoadingView from '../LoadingView'
import FailureView from '../FailureView'

import './index.css'

const COMMAND_ENDPOINTS = {
  citizens: '/citizens/',
  disasters: '/disasters/',
  requests: '/relief-requests/',
  volunteers: '/volunteers/',
  vehicles: '/vehicles/',
  shelters: '/shelters/',
  inventory: '/inventory/',
  approvals: '/approvals/pending',
  allocations: '/allocations/',
  agentRuns: '/agent-runs/',
}

const buildChartData = (items, field) => {
  if (!Array.isArray(items) || items.length === 0) return []
  const counts = items.reduce((acc, item) => {
    const key = String(item[field] || 'UNSPECIFIED').toUpperCase()
    acc[key] = (acc[key] || 0) + 1
    return acc
  }, {})
  return Object.entries(counts)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, count]) => ({name, count}))
}

class Home extends Component {
  static contextType = ResQNetContext

  state = {
    apiStatus: apiStatusConstants.initial,
    datasets: {},
    citizenProfile: null,
    citizenProfileMissing: false,
    myRequests: [],
    disasters: [],
    volunteerProfile: null,
    organization: null,
    profileForm: {
      location: '',
      address: '',
      emergency_contact: '',
    },
    profileSaving: false,
    profileFeedback: '',
    profileError: '',
    lastLoadedRole: null,
  }

  componentDidMount() {
    const user = this.context && this.context.user
    if (user && user.role) {
      this.loadDashboard(user.role)
    }
  }

  componentDidUpdate() {
    const user = this.context && this.context.user
    const role = user && String(user.role || '').toUpperCase()
    const {lastLoadedRole, apiStatus} = this.state
    if (
      role &&
      role !== lastLoadedRole &&
      apiStatus !== apiStatusConstants.inProgress
    ) {
      this.loadDashboard(role)
    }
  }

  loadDashboard = async role => {
    const normalized = String(role || '').toUpperCase()
    if (!normalized) return

    this.setState({
      apiStatus: apiStatusConstants.inProgress,
      lastLoadedRole: normalized,
    })

    if (normalized === 'ADMIN' || normalized === 'RELIEF_COORDINATOR') {
      const entries = await Promise.all(
        Object.entries(COMMAND_ENDPOINTS).map(async ([key, path]) => {
          const res = await apiFetch(path)
          return [key, res.ok && Array.isArray(res.data) ? res.data : []]
        }),
      )
      this.setState({
        datasets: Object.fromEntries(entries),
        apiStatus: apiStatusConstants.success,
      })
      return
    }

    if (normalized === 'CITIZEN') {
      const [profileRes, reqRes, disRes] = await Promise.all([
        apiFetch('/citizens/me'),
        apiFetch('/relief-requests/my-requests'),
        apiFetch('/disasters/'),
      ])
      const missing = profileRes.status === 404
      const profile = profileRes.ok ? profileRes.data : null
      this.setState({
        citizenProfile: profile,
        citizenProfileMissing: missing,
        profileForm: {
          location: (profile && profile.location) || '',
          address: (profile && profile.address) || '',
          emergency_contact: (profile && profile.emergency_contact) || '',
        },
        myRequests: reqRes.ok && Array.isArray(reqRes.data) ? reqRes.data : [],
        disasters: disRes.ok && Array.isArray(disRes.data) ? disRes.data : [],
        apiStatus: apiStatusConstants.success,
      })
      return
    }

    if (normalized === 'VOLUNTEER') {
      const [volRes, disRes] = await Promise.all([
        apiFetch('/volunteers/me'),
        apiFetch('/disasters/'),
      ])
      this.setState({
        volunteerProfile: volRes.ok ? volRes.data : null,
        disasters: disRes.ok && Array.isArray(disRes.data) ? disRes.data : [],
        apiStatus: apiStatusConstants.success,
      })
      return
    }

    if (normalized === 'ORGANIZATION') {
      const [orgRes, disRes] = await Promise.all([
        apiFetch('/organizations/me'),
        apiFetch('/disasters/'),
      ])
      this.setState({
        organization: orgRes.ok ? orgRes.data : null,
        disasters: disRes.ok && Array.isArray(disRes.data) ? disRes.data : [],
        apiStatus: apiStatusConstants.success,
      })
      return
    }

    const disRes = await apiFetch('/disasters/')
    this.setState({
      disasters: disRes.ok && Array.isArray(disRes.data) ? disRes.data : [],
      apiStatus: disStatusOrSuccess(disRes),
    })
  }

  saveCitizenProfile = async event => {
    event.preventDefault()
    const {profileForm, citizenProfileMissing} = this.state
    this.setState({
      profileSaving: true,
      profileFeedback: '',
      profileError: '',
    })

    const method = citizenProfileMissing ? 'POST' : 'PUT'
    const endpoint = citizenProfileMissing ? '/citizens/' : '/citizens/me'
    const payload = {
      location: profileForm.location.trim(),
      address: profileForm.address.trim() || null,
      emergency_contact: profileForm.emergency_contact.trim() || null,
    }

    const res = await apiFetch(endpoint, {method, body: payload})
    if (!res.ok) {
      this.setState({profileSaving: false, profileError: res.error})
      return
    }

    this.setState({
      profileSaving: false,
      citizenProfile: res.data,
      citizenProfileMissing: false,
      profileFeedback: 'Citizen profile saved successfully.',
    })
  }

  renderChartCard = (title, data, color) => (
    <div className="rq-card rq-chart-card">
      <h3 className="rq-card-title">{title}</h3>
      {data.length === 0 ? (
        <p className="rq-muted-text">No records available yet.</p>
      ) : (
        <div className="rq-chart-box">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart
              data={data}
              margin={{top: 10, right: 12, left: -18, bottom: 4}}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{fontSize: 11, fill: '#475569'}} />
              <YAxis allowDecimals={false} tick={{fontSize: 11, fill: '#475569'}} />
              <Tooltip />
              <Bar dataKey="count" fill={color} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )

  renderCommandCenter = user => {
    const {datasets} = this.state
    const {
      citizens = [],
      disasters = [],
      requests = [],
      volunteers = [],
      vehicles = [],
      shelters = [],
      inventory = [],
      approvals = [],
      allocations = [],
      agentRuns = [],
    } = datasets

    const kpis = [
      {label: 'Registered Citizens', value: citizens.length, tone: 'blue'},
      {
        label: 'Active Disasters',
        value: disasters.filter(d => d.status === 'ACTIVE').length,
        tone: 'orange',
      },
      {label: 'Relief Requests', value: requests.length, tone: 'sky'},
      {
        label: 'Pending Requests',
        value: requests.filter(r => r.status === 'PENDING').length,
        tone: 'amber',
      },
      {
        label: 'High / Critical Requests',
        value: requests.filter(r =>
          ['HIGH', 'CRITICAL'].includes(String(r.priority).toUpperCase()),
        ).length,
        tone: 'red',
      },
      {
        label: 'Available Volunteers',
        value: volunteers.filter(v => v.availability_status === 'AVAILABLE')
          .length,
        tone: 'green',
      },
      {
        label: 'Available Vehicles',
        value: vehicles.filter(v => v.availability_status === 'AVAILABLE')
          .length,
        tone: 'teal',
      },
      {
        label: 'Available Shelters',
        value: shelters.filter(
          s =>
            s.status === 'ACTIVE' &&
            Number(s.current_occupancy) < Number(s.total_capacity),
        ).length,
        tone: 'green',
      },
      {
        label: 'Available Resources',
        value: inventory.filter(i => Number(i.available_quantity) > 0).length,
        tone: 'purple',
      },
      {label: 'Pending Approvals', value: approvals.length, tone: 'amber'},
      {
        label: 'Active Allocations',
        value: allocations.filter(a =>
          ['APPROVED', 'IN_PROGRESS'].includes(a.status),
        ).length,
        tone: 'blue',
      },
      {
        label: 'Completed Allocations',
        value: allocations.filter(a => a.status === 'COMPLETED').length,
        tone: 'green',
      },
    ]

    return (
      <>
        <div className="rq-hero-banner">
          <div>
            <h1 className="rq-hero-title">Operations Command Center</h1>
            <p className="rq-hero-subtitle">
              Live operational telemetry from ResQNet API. AI recommendations
              remain advisory until an authorized human approves an allocation.
            </p>
          </div>
          <div className="rq-hero-actions">
            <Link to="/ai-supervisor" className="rq-btn-primary">
              Launch AI Supervisor
            </Link>
            <Link to="/approval-center" className="rq-btn-secondary">
              Review Approvals ({approvals.length})
            </Link>
          </div>
        </div>

        <div className="rq-kpi-grid">
          {kpis.map(kpi => (
            <div key={kpi.label} className={`rq-kpi-card rq-kpi-${kpi.tone}`}>
              <span className="rq-kpi-label">{kpi.label}</span>
              <strong className="rq-kpi-value">{kpi.value}</strong>
            </div>
          ))}
        </div>

        <div className="rq-charts-grid">
          {this.renderChartCard(
            'Requests by Status',
            buildChartData(requests, 'status'),
            '#0b69ff',
          )}
          {this.renderChartCard(
            'Requests by Priority',
            buildChartData(requests, 'priority'),
            '#f97316',
          )}
          {this.renderChartCard(
            'Disaster Severity',
            buildChartData(disasters, 'severity'),
            '#dc2626',
          )}
          {this.renderChartCard(
            'Allocation Overview',
            buildChartData(allocations, 'status'),
            '#16a34a',
          )}
          {this.renderChartCard(
            'Volunteer Availability',
            buildChartData(volunteers, 'availability_status'),
            '#0d9488',
          )}
          {this.renderChartCard(
            'Agent Execution Status',
            buildChartData(agentRuns, 'execution_status'),
            '#7c3aed',
          )}
        </div>

        <div className="rq-two-col-grid">
          <div className="rq-card">
            <h3 className="rq-card-title">Shelter Occupancy</h3>
            {shelters.length === 0 ? (
              <p className="rq-muted-text">No shelters registered.</p>
            ) : (
              <div className="rq-table-wrap">
                <table className="rq-table">
                  <thead>
                    <tr>
                      <th>Shelter</th>
                      <th>Occupied</th>
                      <th>Capacity</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shelters.slice(0, 6).map(s => (
                      <tr key={s.id}>
                        <td>{s.name}</td>
                        <td>{s.current_occupancy}</td>
                        <td>{s.total_capacity}</td>
                        <td>
                          <span
                            className={`rq-badge rq-badge-${String(
                              s.status,
                            ).toLowerCase()}`}
                          >
                            {s.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="rq-card">
            <h3 className="rq-card-title">Recent Agent Runs</h3>
            {agentRuns.length === 0 ? (
              <p className="rq-muted-text">No agent executions recorded.</p>
            ) : (
              <div className="rq-table-wrap">
                <table className="rq-table">
                  <thead>
                    <tr>
                      <th>Agent</th>
                      <th>Request</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {agentRuns.slice(0, 6).map(run => (
                      <tr key={run.id}>
                        <td>{run.agent_name}</td>
                        <td>#{run.request_id || '—'}</td>
                        <td>
                          <span
                            className={`rq-badge rq-badge-${String(
                              run.execution_status,
                            ).toLowerCase()}`}
                          >
                            {run.execution_status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </>
    )
  }

  renderCitizenDashboard = user => {
    const {
      myRequests,
      disasters,
      profileForm,
      citizenProfileMissing,
      profileSaving,
      profileFeedback,
      profileError,
    } = this.state

    const activeDisasters = disasters.filter(d => d.status === 'ACTIVE')

    return (
      <>
        <div className="rq-hero-banner">
          <div>
            <h1 className="rq-hero-title">
              Welcome, {user.full_name || 'Citizen'}
            </h1>
            <p className="rq-hero-subtitle">
              Track your emergency relief requests, monitor active disasters,
              and keep your contact location updated for faster dispatch.
            </p>
          </div>
          <Link to="/relief-requests-center" className="rq-btn-primary">
            Manage / Submit Relief Request
          </Link>
        </div>

        <div className="rq-kpi-grid rq-kpi-grid-3">
          <div className="rq-kpi-card rq-kpi-blue">
            <span className="rq-kpi-label">My Relief Requests</span>
            <strong className="rq-kpi-value">{myRequests.length}</strong>
          </div>
          <div className="rq-kpi-card rq-kpi-orange">
            <span className="rq-kpi-label">Active Disasters</span>
            <strong className="rq-kpi-value">{activeDisasters.length}</strong>
          </div>
          <div className="rq-kpi-card rq-kpi-green">
            <span className="rq-kpi-label">Profile Status</span>
            <strong className="rq-kpi-value">
              {citizenProfileMissing ? 'Incomplete' : 'Verified'}
            </strong>
          </div>
        </div>

        <div className="rq-two-col-grid">
          <div className="rq-card">
            <h3 className="rq-card-title">
              {citizenProfileMissing
                ? 'Complete Your Citizen Profile'
                : 'My Citizen Profile'}
            </h3>
            {profileFeedback && (
              <div className="rq-alert-success">{profileFeedback}</div>
            )}
            {profileError && (
              <div className="rq-alert-error">{profileError}</div>
            )}
            <form onSubmit={this.saveCitizenProfile}>
              <div className="rq-form-group">
                <label className="rq-field-label">Location / City</label>
                <input
                  type="text"
                  required
                  className="rq-input"
                  value={profileForm.location}
                  onChange={e =>
                    this.setState(prev => ({
                      profileForm: {
                        ...prev.profileForm,
                        location: e.target.value,
                      },
                    }))
                  }
                />
              </div>
              <div className="rq-form-group">
                <label className="rq-field-label">Address</label>
                <textarea
                  rows={2}
                  className="rq-textarea"
                  value={profileForm.address}
                  onChange={e =>
                    this.setState(prev => ({
                      profileForm: {
                        ...prev.profileForm,
                        address: e.target.value,
                      },
                    }))
                  }
                />
              </div>
              <div className="rq-form-group">
                <label className="rq-field-label">Emergency Contact</label>
                <input
                  type="text"
                  className="rq-input"
                  value={profileForm.emergency_contact}
                  onChange={e =>
                    this.setState(prev => ({
                      profileForm: {
                        ...prev.profileForm,
                        emergency_contact: e.target.value,
                      },
                    }))
                  }
                />
              </div>
              <button
                type="submit"
                className="rq-btn-primary"
                disabled={profileSaving}
              >
                {profileSaving ? 'Saving...' : 'Save Citizen Profile'}
              </button>
            </form>
          </div>

          <div className="rq-card">
            <h3 className="rq-card-title">Active Disasters</h3>
            {activeDisasters.length === 0 ? (
              <p className="rq-muted-text">No active disasters currently.</p>
            ) : (
              <div className="rq-table-wrap">
                <table className="rq-table">
                  <thead>
                    <tr>
                      <th>Event</th>
                      <th>Location</th>
                      <th>Severity</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeDisasters.map(d => (
                      <tr key={d.id}>
                        <td>{d.event_name}</td>
                        <td>{d.affected_location}</td>
                        <td>
                          <span
                            className={`rq-badge rq-badge-${String(
                              d.severity,
                            ).toLowerCase()}`}
                          >
                            {d.severity}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </>
    )
  }

  renderRoleDashboard = user => {
    const {volunteerProfile, organization, disasters} = this.state
    const role = String(user.role || '').toUpperCase()

    return (
      <>
        <div className="rq-hero-banner">
          <div>
            <h1 className="rq-hero-title">
              {role.replace('_', ' ')} Workspace
            </h1>
            <p className="rq-hero-subtitle">
              Use the navigation links above to manage your authorized
              operations.
            </p>
          </div>
        </div>

        {role === 'VOLUNTEER' && (
          <div className="rq-card">
            <h3 className="rq-card-title">Volunteer Verification & Status</h3>
            {volunteerProfile ? (
              <div className="rq-role-summary">
                <p>
                  <strong>Availability:</strong>{' '}
                  {volunteerProfile.availability_status}
                </p>
                <p>
                  <strong>Verification:</strong>{' '}
                  {volunteerProfile.verification_status}
                </p>
                <p>
                  <strong>Skills:</strong>{' '}
                  {Array.isArray(volunteerProfile.skills)
                    ? volunteerProfile.skills.join(', ')
                    : volunteerProfile.skills || 'None'}
                </p>
                <Link to="/volunteer-center" className="rq-btn-primary">
                  Update Volunteer Profile
                </Link>
              </div>
            ) : (
              <Link to="/volunteer-center" className="rq-btn-primary">
                Complete Volunteer Profile
              </Link>
            )}
          </div>
        )}

        {role === 'ORGANIZATION' && (
          <div className="rq-card">
            <h3 className="rq-card-title">
              {(organization && organization.name) || 'Organization Status'}
            </h3>
            {organization ? (
              <>
                <p>
                  <strong>Verification Status:</strong>{' '}
                  <span
                    className={`rq-badge rq-badge-${String(
                      organization.verification_status,
                    ).toLowerCase()}`}
                  >
                    {organization.verification_status}
                  </span>
                </p>
                <p className="rq-muted-text">
                  Operational access requires administrator verification.
                </p>
              </>
            ) : (
              <p className="rq-muted-text">
                Organization profile details are currently unavailable.
              </p>
            )}
          </div>
        )}

        {role === 'SHELTER_MANAGER' && (
          <div className="rq-card">
            <h3 className="rq-card-title">Active Disasters Overview</h3>
            <p className="rq-muted-text">
              {disasters.length} disaster events recorded. Open Shelters to
              manage capacity and occupancy.
            </p>
            <Link to="/shelter-center" className="rq-btn-primary">
              Open Shelter Management
            </Link>
          </div>
        )}
      </>
    )
  }

  renderBody = user => {
    const {apiStatus} = this.state
    const role = user && String(user.role || '').toUpperCase()

    switch (apiStatus) {
      case apiStatusConstants.inProgress:
      case apiStatusConstants.initial:
        return <LoadingView message="Loading dashboard telemetry..." />
      case apiStatusConstants.failure:
        return (
          <FailureView onRetry={() => this.loadDashboard(user && user.role)} />
        )
      case apiStatusConstants.success:
        if (role === 'ADMIN' || role === 'RELIEF_COORDINATOR') {
          return this.renderCommandCenter(user)
        }
        if (role === 'CITIZEN') {
          return this.renderCitizenDashboard(user)
        }
        return this.renderRoleDashboard(user)
      default:
        return null
    }
  }

  render() {
    return (
      <ResQNetContext.Consumer>
        {value => (
          <>
            <Header />
            <main className="rq-page-container">
              {value.user ? this.renderBody(value.user) : <LoadingView />}
            </main>
          </>
        )}
      </ResQNetContext.Consumer>
    )
  }
}

function disStatusOrSuccess(res) {
  return res.ok ? apiStatusConstants.success : apiStatusConstants.failure
}

export default Home
