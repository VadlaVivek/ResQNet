import {Component} from 'react'

import {apiFetch, apiStatusConstants} from '../../config/api'
import Header from '../Header'
import LoadingView from '../LoadingView'
import FailureView from '../FailureView'

import './index.css'

const ROLES = [
  'CITIZEN',
  'VOLUNTEER',
  'ORGANIZATION',
  'SHELTER_MANAGER',
  'RELIEF_COORDINATOR',
  'ADMIN',
]

const DISASTER_STATUSES = ['ACTIVE', 'CONTAINED', 'RESOLVED', 'CLOSED']
const VERIFICATION_STATUSES = ['PENDING', 'VERIFIED', 'REJECTED']

class AdminSection extends Component {
  state = {
    activeTab: 'USERS',
    apiStatus: apiStatusConstants.initial,
    users: [],
    disasters: [],
    organizations: [],
    vehicles: [],
    auditLogs: [],
    userSearch: '',
    newDisaster: {
      event_name: '',
      disaster_type: '',
      affected_location: '',
      severity: 'HIGH',
      latitude: '',
      longitude: '',
    },
    newOrg: {
      name: '',
      address: '',
      contact_email: '',
      contact_phone: '',
    },
    feedback: '',
    errorMsg: '',
  }

  componentDidMount() {
    this.loadAdminData()
  }

  loadAdminData = async () => {
    this.setState({apiStatus: apiStatusConstants.inProgress})
    const [uRes, dRes, oRes, vRes, aRes] = await Promise.all([
      apiFetch('/users/'),
      apiFetch('/disasters/'),
      apiFetch('/organizations/'),
      apiFetch('/vehicles/'),
      apiFetch('/audit-logs/'),
    ])
    if (!uRes.ok && !dRes.ok) {
      this.setState({apiStatus: apiStatusConstants.failure})
      return
    }
    this.setState({
      users: uRes.ok && Array.isArray(uRes.data) ? uRes.data : [],
      disasters: dRes.ok && Array.isArray(dRes.data) ? dRes.data : [],
      organizations: oRes.ok && Array.isArray(oRes.data) ? oRes.data : [],
      vehicles: vRes.ok && Array.isArray(vRes.data) ? vRes.data : [],
      auditLogs: aRes.ok && Array.isArray(aRes.data) ? aRes.data : [],
      apiStatus: apiStatusConstants.success,
    })
  }

  mutate = async (method, path, body, successText) => {
    this.setState({feedback: '', errorMsg: ''})
    const res = await apiFetch(path, {method, body})
    if (!res.ok) {
      this.setState({errorMsg: res.error})
      return false
    }
    this.setState({feedback: successText})
    this.loadAdminData()
    return true
  }

  createDisaster = async event => {
    event.preventDefault()
    const {newDisaster} = this.state
    const payload = {
      event_name: newDisaster.event_name.trim(),
      disaster_type: newDisaster.disaster_type.trim(),
      affected_location: newDisaster.affected_location.trim(),
      severity: newDisaster.severity,
      started_at: new Date().toISOString(),
    }
    if (newDisaster.latitude !== '' && newDisaster.longitude !== '') {
      payload.latitude = Number(newDisaster.latitude)
      payload.longitude = Number(newDisaster.longitude)
    }
    const ok = await this.mutate(
      'POST',
      '/disasters/',
      payload,
      'Disaster event created.',
    )
    if (ok) {
      this.setState({
        newDisaster: {
          event_name: '',
          disaster_type: '',
          affected_location: '',
          severity: 'HIGH',
          latitude: '',
          longitude: '',
        },
      })
    }
  }

  createOrganization = async event => {
    event.preventDefault()
    const {newOrg} = this.state
    const ok = await this.mutate(
      'POST',
      '/organizations/',
      {
        name: newOrg.name.trim(),
        address: newOrg.address.trim(),
        contact_email: newOrg.contact_email.trim(),
        contact_phone: newOrg.contact_phone.trim(),
      },
      'Organization registered.',
    )
    if (ok) {
      this.setState({
        newOrg: {name: '', address: '', contact_email: '', contact_phone: ''},
      })
    }
  }

  renderActiveTab = () => {
    const {
      activeTab,
      users,
      disasters,
      organizations,
      vehicles,
      auditLogs,
      userSearch,
      newDisaster,
      newOrg,
    } = this.state

    if (activeTab === 'USERS') {
      const q = userSearch.trim().toLowerCase()
      const visible = users.filter(u =>
        `${u.full_name} ${u.email} ${u.role}`.toLowerCase().includes(q),
      )
      return (
        <div className="rq-card">
          <div className="rq-admin-tab-top">
            <h3 className="rq-card-title">User Accounts ({visible.length})</h3>
            <input
              type="search"
              className="rq-input rq-admin-search"
              placeholder="Filter users by name, email, role..."
              value={userSearch}
              onChange={e => this.setState({userSearch: e.target.value})}
            />
          </div>
          <div className="rq-table-wrap">
            <table className="rq-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {visible.map(u => (
                  <tr key={u.id}>
                    <td>#{u.id}</td>
                    <td>{u.full_name}</td>
                    <td>{u.email}</td>
                    <td>
                      <select
                        className="rq-select"
                        value={u.role}
                        onChange={e =>
                          this.mutate(
                            'PATCH',
                            `/users/${u.id}/role`,
                            {role: e.target.value},
                            `Updated role for ${u.full_name}.`,
                          )
                        }
                      >
                        {ROLES.map(r => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={
                          u.is_active ? 'rq-btn-danger' : 'rq-btn-success'
                        }
                        onClick={() =>
                          this.mutate(
                            'PATCH',
                            `/users/${u.id}/status`,
                            {is_active: !u.is_active},
                            `Account #${u.id} ${
                              u.is_active ? 'deactivated' : 'activated'
                            }.`,
                          )
                        }
                      >
                        {u.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )
    }

    if (activeTab === 'DISASTERS') {
      return (
        <div className="rq-two-col-grid">
          <div className="rq-card">
            <h3 className="rq-card-title">Disaster Events</h3>
            <div className="rq-table-wrap">
              <table className="rq-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Event</th>
                    <th>Severity</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {disasters.map(d => (
                    <tr key={d.id}>
                      <td>#{d.id}</td>
                      <td>
                        <strong>{d.event_name}</strong>
                        <br />
                        <span className="rq-muted-text">
                          {d.affected_location}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`rq-badge rq-badge-${String(
                            d.severity,
                          ).toLowerCase()}`}
                        >
                          {d.severity}
                        </span>
                      </td>
                      <td>
                        <select
                          className="rq-select"
                          value={d.status}
                          onChange={e =>
                            this.mutate(
                              'PATCH',
                              `/disasters/${d.id}/status`,
                              {status: e.target.value},
                              `Disaster #${d.id} marked ${e.target.value}.`,
                            )
                          }
                        >
                          {DISASTER_STATUSES.map(s => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rq-card">
            <h3 className="rq-card-title">Create Disaster Event</h3>
            <form onSubmit={this.createDisaster}>
              <div className="rq-form-group">
                <label className="rq-field-label">Event Name</label>
                <input
                  required
                  className="rq-input"
                  value={newDisaster.event_name}
                  onChange={e =>
                    this.setState(p => ({
                      newDisaster: {
                        ...p.newDisaster,
                        event_name: e.target.value,
                      },
                    }))
                  }
                />
              </div>
              <div className="rq-modal-two-col">
                <div className="rq-form-group">
                  <label className="rq-field-label">Type</label>
                  <input
                    required
                    className="rq-input"
                    value={newDisaster.disaster_type}
                    onChange={e =>
                      this.setState(p => ({
                        newDisaster: {
                          ...p.newDisaster,
                          disaster_type: e.target.value,
                        },
                      }))
                    }
                    placeholder="Flood, Cyclone..."
                  />
                </div>
                <div className="rq-form-group">
                  <label className="rq-field-label">Severity</label>
                  <select
                    className="rq-select"
                    value={newDisaster.severity}
                    onChange={e =>
                      this.setState(p => ({
                        newDisaster: {
                          ...p.newDisaster,
                          severity: e.target.value,
                        },
                      }))
                    }
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                </div>
              </div>
              <div className="rq-form-group">
                <label className="rq-field-label">Affected Location</label>
                <input
                  required
                  className="rq-input"
                  value={newDisaster.affected_location}
                  onChange={e =>
                    this.setState(p => ({
                      newDisaster: {
                        ...p.newDisaster,
                        affected_location: e.target.value,
                      },
                    }))
                  }
                />
              </div>
              <div className="rq-modal-two-col">
                <div className="rq-form-group">
                  <label className="rq-field-label">Latitude (optional)</label>
                  <input
                    type="number"
                    step="any"
                    className="rq-input"
                    value={newDisaster.latitude}
                    onChange={e =>
                      this.setState(p => ({
                        newDisaster: {
                          ...p.newDisaster,
                          latitude: e.target.value,
                        },
                      }))
                    }
                  />
                </div>
                <div className="rq-form-group">
                  <label className="rq-field-label">Longitude (optional)</label>
                  <input
                    type="number"
                    step="any"
                    className="rq-input"
                    value={newDisaster.longitude}
                    onChange={e =>
                      this.setState(p => ({
                        newDisaster: {
                          ...p.newDisaster,
                          longitude: e.target.value,
                        },
                      }))
                    }
                  />
                </div>
              </div>
              <button type="submit" className="rq-btn-primary">
                Create Disaster
              </button>
            </form>
          </div>
        </div>
      )
    }

    if (activeTab === 'ORGANIZATIONS') {
      return (
        <div className="rq-two-col-grid">
          <div className="rq-card">
            <h3 className="rq-card-title">Organizations</h3>
            <div className="rq-table-wrap">
              <table className="rq-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Verification</th>
                  </tr>
                </thead>
                <tbody>
                  {organizations.map(org => (
                    <tr key={org.id}>
                      <td>#{org.id}</td>
                      <td>
                        <strong>{org.name}</strong>
                        <br />
                        <span className="rq-muted-text">
                          {org.contact_email}
                        </span>
                      </td>
                      <td>
                        <select
                          className="rq-select"
                          value={org.verification_status}
                          onChange={e =>
                            this.mutate(
                              'PATCH',
                              `/organizations/${org.id}/verification`,
                              {verification_status: e.target.value},
                              `Organization #${org.id} updated.`,
                            )
                          }
                        >
                          {VERIFICATION_STATUSES.map(v => (
                            <option key={v} value={v}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rq-card">
            <h3 className="rq-card-title">Register Organization</h3>
            <form onSubmit={this.createOrganization}>
              <div className="rq-form-group">
                <label className="rq-field-label">Organization Name</label>
                <input
                  required
                  className="rq-input"
                  value={newOrg.name}
                  onChange={e =>
                    this.setState(p => ({
                      newOrg: {...p.newOrg, name: e.target.value},
                    }))
                  }
                />
              </div>
              <div className="rq-form-group">
                <label className="rq-field-label">Address</label>
                <input
                  required
                  className="rq-input"
                  value={newOrg.address}
                  onChange={e =>
                    this.setState(p => ({
                      newOrg: {...p.newOrg, address: e.target.value},
                    }))
                  }
                />
              </div>
              <div className="rq-modal-two-col">
                <div className="rq-form-group">
                  <label className="rq-field-label">Contact Email</label>
                  <input
                    type="email"
                    required
                    className="rq-input"
                    value={newOrg.contact_email}
                    onChange={e =>
                      this.setState(p => ({
                        newOrg: {...p.newOrg, contact_email: e.target.value},
                      }))
                    }
                  />
                </div>
                <div className="rq-form-group">
                  <label className="rq-field-label">Contact Phone</label>
                  <input
                    required
                    className="rq-input"
                    value={newOrg.contact_phone}
                    onChange={e =>
                      this.setState(p => ({
                        newOrg: {...p.newOrg, contact_phone: e.target.value},
                      }))
                    }
                  />
                </div>
              </div>
              <button type="submit" className="rq-btn-primary">
                Register Organization
              </button>
            </form>
          </div>
        </div>
      )
    }

    if (activeTab === 'VEHICLES') {
      return (
        <div className="rq-card">
          <h3 className="rq-card-title">Fleet Vehicles ({vehicles.length})</h3>
          <div className="rq-table-wrap">
            <table className="rq-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Type</th>
                  <th>Registration</th>
                  <th>Capacity</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.map(v => (
                  <tr key={v.id}>
                    <td>#{v.id}</td>
                    <td>{v.vehicle_type}</td>
                    <td>{v.registration_number}</td>
                    <td>{v.capacity}</td>
                    <td>
                      <span
                        className={`rq-badge rq-badge-${String(
                          v.availability_status,
                        ).toLowerCase()}`}
                      >
                        {v.availability_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )
    }

    return (
      <div className="rq-card">
        <h3 className="rq-card-title">Audit Logs ({auditLogs.length})</h3>
        <div className="rq-table-wrap">
          <table className="rq-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>User</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.slice(0, 50).map(log => (
                <tr key={log.id}>
                  <td>#{log.id}</td>
                  <td>User #{log.user_id}</td>
                  <td>{log.action}</td>
                  <td>
                    {log.entity_type} #{log.entity_id}
                  </td>
                  <td>
                    {log.created_at
                      ? new Date(log.created_at).toLocaleString()
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  render() {
    const {
      activeTab,
      apiStatus,
      users,
      disasters,
      organizations,
      vehicles,
      feedback,
      errorMsg,
    } = this.state

    return (
      <>
        <Header />
        <main className="rq-page-container">
          <div className="rq-hero-banner">
            <div>
              <h1 className="rq-hero-title">ResQNet Administration</h1>
              <p className="rq-hero-subtitle">
                Manage user roles, disaster declarations, NGO verification,
                fleet vehicles, and audit logs.
              </p>
            </div>
          </div>

          <div className="rq-kpi-grid">
            <div className="rq-kpi-card rq-kpi-blue">
              <span className="rq-kpi-label">Registered Users</span>
              <strong className="rq-kpi-value">{users.length}</strong>
            </div>
            <div className="rq-kpi-card rq-kpi-orange">
              <span className="rq-kpi-label">Active Disasters</span>
              <strong className="rq-kpi-value">
                {disasters.filter(d => d.status === 'ACTIVE').length}
              </strong>
            </div>
            <div className="rq-kpi-card rq-kpi-green">
              <span className="rq-kpi-label">Organizations</span>
              <strong className="rq-kpi-value">{organizations.length}</strong>
            </div>
            <div className="rq-kpi-card rq-kpi-teal">
              <span className="rq-kpi-label">Vehicles</span>
              <strong className="rq-kpi-value">{vehicles.length}</strong>
            </div>
          </div>

          <div className="rq-admin-tabs">
            {['USERS', 'DISASTERS', 'ORGANIZATIONS', 'VEHICLES', 'AUDIT'].map(
              tab => (
                <button
                  key={tab}
                  type="button"
                  className={`rq-admin-tab ${
                    activeTab === tab ? 'rq-admin-tab-active' : ''
                  }`}
                  onClick={() => this.setState({activeTab: tab})}
                >
                  {tab}
                </button>
              ),
            )}
          </div>

          {feedback && <div className="rq-alert-success">{feedback}</div>}
          {errorMsg && <div className="rq-alert-error">{errorMsg}</div>}

          {apiStatus === apiStatusConstants.inProgress && (
            <LoadingView message="Loading administrative records..." />
          )}
          {apiStatus === apiStatusConstants.failure && (
            <FailureView onRetry={this.loadAdminData} />
          )}
          {apiStatus === apiStatusConstants.success && this.renderActiveTab()}
        </main>
      </>
    )
  }
}

export default AdminSection
