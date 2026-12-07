import {Component} from 'react'
import Popup from 'reactjs-popup'
import {BsPlusLg, BsGeoAlt, BsPeople} from 'react-icons/bs'

import {apiFetch, apiStatusConstants} from '../../config/api'
import ResQNetContext from '../../context/ResQNetContext'
import Header from '../Header'
import FiltersGroup from '../FiltersGroup'
import SectionHeader from '../SectionHeader'
import LoadingView from '../LoadingView'
import FailureView from '../FailureView'

import './index.css'

const statusOptions = [
  {name: 'All Statuses', optionId: ''},
  {name: 'Pending', optionId: 'PENDING'},
  {name: 'Under Review', optionId: 'UNDER_REVIEW'},
  {name: 'Approved', optionId: 'APPROVED'},
  {name: 'Allocated', optionId: 'ALLOCATED'},
  {name: 'Completed', optionId: 'COMPLETED'},
  {name: 'Rejected', optionId: 'REJECTED'},
]

const priorityOptions = [
  {name: 'All Priorities', optionId: ''},
  {name: 'Critical', optionId: 'CRITICAL'},
  {name: 'High', optionId: 'HIGH'},
  {name: 'Medium', optionId: 'MEDIUM'},
  {name: 'Low', optionId: 'LOW'},
]

const sortbyOptions = [
  {optionId: 'NEWEST', displayText: 'Newest First'},
  {optionId: 'OLDEST', displayText: 'Oldest First'},
  {optionId: 'PEOPLE_HIGH', displayText: 'People Count (High-Low)'},
]

class AllRequestsSection extends Component {
  static contextType = ResQNetContext

  state = {
    requestsList: [],
    disastersList: [],
    apiStatus: apiStatusConstants.initial,
    activeOptionId: sortbyOptions[0].optionId,
    activeStatusId: '',
    activePriorityId: '',
    searchInput: '',
    createForm: {
      disaster_id: '',
      location: '',
      people_count: 1,
      assistance_type: 'Food, Water, Medical Aid',
      description: '',
      latitude: '',
      longitude: '',
    },
    formError: '',
    formSubmitting: false,
    actionFeedback: '',
  }

  componentDidMount() {
    this.getReliefRequests()
  }

  getReliefRequests = async () => {
    this.setState({apiStatus: apiStatusConstants.inProgress})
    const user = this.context && this.context.user
    const role = String((user && user.role) || '').toUpperCase()
    const endpoint =
      role === 'CITIZEN' ? '/relief-requests/my-requests' : '/relief-requests/'

    const [reqRes, disRes] = await Promise.all([
      apiFetch(endpoint),
      apiFetch('/disasters/'),
    ])

    if (!reqRes.ok) {
      this.setState({apiStatus: apiStatusConstants.failure})
      return
    }

    const updatedRequests = (reqRes.data || []).map(item => ({
      id: item.id,
      citizenId: item.citizen_id,
      disasterId: item.disaster_id,
      description: item.description,
      location: item.location,
      peopleCount: item.people_count,
      assistanceType: Array.isArray(item.assistance_type)
        ? item.assistance_type.join(', ')
        : String(item.assistance_type || ''),
      latitude: item.latitude,
      longitude: item.longitude,
      priority: item.priority,
      status: item.status,
      createdAt: item.created_at,
    }))

    const disastersList = disRes.ok && Array.isArray(disRes.data) ? disRes.data : []

    this.setState(prev => ({
      requestsList: updatedRequests,
      disastersList,
      apiStatus: apiStatusConstants.success,
      createForm: {
        ...prev.createForm,
        disaster_id:
          prev.createForm.disaster_id ||
          (disastersList[0] ? String(disastersList[0].id) : ''),
      },
    }))
  }

  submitNewRequest = async (event, close) => {
    event.preventDefault()
    const {createForm} = this.state

    if (!createForm.disaster_id) {
      this.setState({formError: 'Select an active disaster event.'})
      return
    }

    const payload = {
      disaster_id: Number(createForm.disaster_id),
      location: createForm.location.trim(),
      people_count: Number(createForm.people_count),
      assistance_type: createForm.assistance_type
        .split(',')
        .map(s => s.trim())
        .filter(Boolean),
      description: createForm.description.trim(),
    }

    if (createForm.latitude !== '' && createForm.longitude !== '') {
      payload.latitude = Number(createForm.latitude)
      payload.longitude = Number(createForm.longitude)
    }

    this.setState({formSubmitting: true, formError: ''})
    const res = await apiFetch('/relief-requests/', {
      method: 'POST',
      body: payload,
    })

    if (!res.ok) {
      this.setState({formSubmitting: false, formError: res.error})
      return
    }

    this.setState({
      formSubmitting: false,
      actionFeedback: `Relief request #${res.data.id} submitted successfully.`,
      createForm: {
        ...createForm,
        location: '',
        description: '',
        latitude: '',
        longitude: '',
      },
    })
    close()
    this.getReliefRequests()
  }

  updateRequestField = async (requestId, fieldPath, body) => {
    const res = await apiFetch(`/relief-requests/${requestId}/${fieldPath}`, {
      method: 'PATCH',
      body,
    })
    if (!res.ok) {
      this.setState({actionFeedback: `Update failed: ${res.error}`})
      return
    }
    this.setState({
      actionFeedback: `Request #${requestId} updated.`,
    })
    this.getReliefRequests()
  }

  clearFilters = () => {
    this.setState({
      searchInput: '',
      activeStatusId: '',
      activePriorityId: '',
      activeOptionId: sortbyOptions[0].optionId,
    })
  }

  getFilteredRequests = () => {
    const {
      requestsList,
      searchInput,
      activeStatusId,
      activePriorityId,
      activeOptionId,
    } = this.state

    const query = searchInput.trim().toLowerCase()
    const filtered = requestsList.filter(item => {
      if (activeStatusId && item.status !== activeStatusId) return false
      if (activePriorityId && item.priority !== activePriorityId) return false
      if (query) {
        const haystack = `${item.id} ${item.location} ${item.description} ${item.assistanceType}`.toLowerCase()
        if (!haystack.includes(query)) return false
      }
      return true
    })

    return [...filtered].sort((a, b) => {
      if (activeOptionId === 'OLDEST') return a.id - b.id
      if (activeOptionId === 'PEOPLE_HIGH') return b.peopleCount - a.peopleCount
      return b.id - a.id
    })
  }

  renderCreateModal = () => {
    const {disastersList, createForm, formError, formSubmitting} = this.state

    return (
      <Popup
        modal
        trigger={
          <button type="button" className="rq-btn-primary">
            <BsPlusLg /> Submit Relief Request
          </button>
        }
      >
        {close => (
          <div className="rq-modal-body">
            <div className="rq-modal-header">
              <h3>New Emergency Relief Request</h3>
              <button
                type="button"
                className="rq-btn-secondary"
                onClick={close}
              >
                Close
              </button>
            </div>
            {formError && <div className="rq-alert-error">{formError}</div>}
            <form onSubmit={e => this.submitNewRequest(e, close)}>
              <div className="rq-form-group">
                <label className="rq-field-label">Disaster Event</label>
                <select
                  className="rq-select"
                  required
                  value={createForm.disaster_id}
                  onChange={e =>
                    this.setState(prev => ({
                      createForm: {
                        ...prev.createForm,
                        disaster_id: e.target.value,
                      },
                    }))
                  }
                >
                  <option value="">Select disaster...</option>
                  {disastersList.map(d => (
                    <option key={d.id} value={d.id}>
                      #{d.id} · {d.event_name} ({d.severity})
                    </option>
                  ))}
                </select>
              </div>
              <div className="rq-modal-two-col">
                <div className="rq-form-group">
                  <label className="rq-field-label">Location</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    className="rq-input"
                    value={createForm.location}
                    onChange={e =>
                      this.setState(prev => ({
                        createForm: {
                          ...prev.createForm,
                          location: e.target.value,
                        },
                      }))
                    }
                    placeholder="Area / Landmark"
                  />
                </div>
                <div className="rq-form-group">
                  <label className="rq-field-label">People Affected</label>
                  <input
                    type="number"
                    min={1}
                    required
                    className="rq-input"
                    value={createForm.people_count}
                    onChange={e =>
                      this.setState(prev => ({
                        createForm: {
                          ...prev.createForm,
                          people_count: e.target.value,
                        },
                      }))
                    }
                  />
                </div>
              </div>
              <div className="rq-form-group">
                <label className="rq-field-label">
                  Assistance Needed (comma separated)
                </label>
                <input
                  type="text"
                  required
                  className="rq-input"
                  value={createForm.assistance_type}
                  onChange={e =>
                    this.setState(prev => ({
                      createForm: {
                        ...prev.createForm,
                        assistance_type: e.target.value,
                      },
                    }))
                  }
                />
              </div>
              <div className="rq-form-group">
                <label className="rq-field-label">Description</label>
                <textarea
                  rows={3}
                  minLength={5}
                  required
                  className="rq-textarea"
                  value={createForm.description}
                  onChange={e =>
                    this.setState(prev => ({
                      createForm: {
                        ...prev.createForm,
                        description: e.target.value,
                      },
                    }))
                  }
                  placeholder="Describe immediate needs and situation..."
                />
              </div>
              <div className="rq-modal-two-col">
                <div className="rq-form-group">
                  <label className="rq-field-label">Latitude (optional)</label>
                  <input
                    type="number"
                    step="any"
                    min={-90}
                    max={90}
                    className="rq-input"
                    value={createForm.latitude}
                    onChange={e =>
                      this.setState(prev => ({
                        createForm: {
                          ...prev.createForm,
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
                    min={-180}
                    max={180}
                    className="rq-input"
                    value={createForm.longitude}
                    onChange={e =>
                      this.setState(prev => ({
                        createForm: {
                          ...prev.createForm,
                          longitude: e.target.value,
                        },
                      }))
                    }
                  />
                </div>
              </div>
              <button
                type="submit"
                className="rq-btn-primary"
                disabled={formSubmitting}
              >
                {formSubmitting ? 'Submitting...' : 'Submit Relief Request'}
              </button>
            </form>
          </div>
        )}
      </Popup>
    )
  }

  renderRequestsListView = () => {
    const {activeOptionId, actionFeedback} = this.state
    const user = this.context && this.context.user
    const role = String((user && user.role) || '').toUpperCase()
    const isStaff = role === 'ADMIN' || role === 'RELIEF_COORDINATOR'
    const filteredRequests = this.getFilteredRequests()

    return (
      <div className="rq-section-main">
        <SectionHeader
          title={role === 'CITIZEN' ? 'My Relief Requests' : 'All Relief Requests'}
          count={filteredRequests.length}
          sortbyOptions={sortbyOptions}
          activeOptionId={activeOptionId}
          changeSortby={id => this.setState({activeOptionId: id})}
          rightAction={
            role === 'CITIZEN' ? this.renderCreateModal() : null
          }
        />

        {actionFeedback && (
          <div className="rq-alert-success">{actionFeedback}</div>
        )}

        {filteredRequests.length === 0 ? (
          <div className="rq-empty-state">
            <h3>No Relief Requests Found</h3>
            <p>
              Try adjusting your status or priority filters, or submit a new
              request.
            </p>
          </div>
        ) : (
          <ul className="rq-cards-grid">
            {filteredRequests.map(req => (
              <li key={req.id} className="rq-entity-card">
                <div className="rq-entity-card-top">
                  <span className="rq-entity-id">Request #{req.id}</span>
                  <div className="rq-badge-pair">
                    <span
                      className={`rq-badge rq-badge-${String(
                        req.priority,
                      ).toLowerCase()}`}
                    >
                      {req.priority}
                    </span>
                    <span
                      className={`rq-badge rq-badge-${String(
                        req.status,
                      ).toLowerCase()}`}
                    >
                      {req.status}
                    </span>
                  </div>
                </div>

                <h4 className="rq-entity-title">
                  <BsGeoAlt /> {req.location}
                </h4>
                <p className="rq-entity-desc">{req.description}</p>

                <div className="rq-entity-meta">
                  <span>
                    <BsPeople /> {req.peopleCount} people
                  </span>
                  <span>Disaster #{req.disasterId}</span>
                </div>

                <div className="rq-entity-footer">
                  <span className="rq-assistance-tag">
                    {req.assistanceType || 'General Aid'}
                  </span>

                  <Popup
                    modal
                    trigger={
                      <button type="button" className="rq-btn-secondary">
                        Inspect
                      </button>
                    }
                  >
                    {close => (
                      <div className="rq-modal-body">
                        <div className="rq-modal-header">
                          <h3>Relief Request #{req.id}</h3>
                          <button
                            type="button"
                            className="rq-btn-secondary"
                            onClick={close}
                          >
                            Close
                          </button>
                        </div>
                        <p>
                          <strong>Location:</strong> {req.location}
                        </p>
                        <p>
                          <strong>People Affected:</strong> {req.peopleCount}
                        </p>
                        <p>
                          <strong>Assistance:</strong> {req.assistanceType}
                        </p>
                        <p>
                          <strong>Description:</strong> {req.description}
                        </p>
                        {req.latitude !== null && req.longitude !== null && (
                          <p>
                            <strong>GPS:</strong> {req.latitude}, {req.longitude}
                          </p>
                        )}
                        {isStaff && (
                          <div className="rq-staff-controls">
                            <div className="rq-form-group">
                              <label className="rq-field-label">
                                Update Priority
                              </label>
                              <select
                                className="rq-select"
                                value={req.priority}
                                onChange={e =>
                                  this.updateRequestField(req.id, 'priority', {
                                    priority: e.target.value,
                                  })
                                }
                              >
                                {priorityOptions
                                  .filter(o => o.optionId)
                                  .map(o => (
                                    <option key={o.optionId} value={o.optionId}>
                                      {o.name}
                                    </option>
                                  ))}
                              </select>
                            </div>
                            <div className="rq-form-group">
                              <label className="rq-field-label">
                                Update Status
                              </label>
                              <select
                                className="rq-select"
                                value={req.status}
                                onChange={e =>
                                  this.updateRequestField(req.id, 'status', {
                                    status: e.target.value,
                                  })
                                }
                              >
                                {statusOptions
                                  .filter(o => o.optionId)
                                  .map(o => (
                                    <option key={o.optionId} value={o.optionId}>
                                      {o.name}
                                    </option>
                                  ))}
                              </select>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </Popup>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }

  renderAllRequests = () => {
    const {apiStatus} = this.state

    switch (apiStatus) {
      case apiStatusConstants.success:
        return this.renderRequestsListView()
      case apiStatusConstants.failure:
        return <FailureView onRetry={this.getReliefRequests} />
      case apiStatusConstants.inProgress:
        return <LoadingView message="Loading relief requests..." />
      default:
        return null
    }
  }

  render() {
    const {searchInput, activeStatusId, activePriorityId} = this.state
    const filterGroups = [
      {
        id: 'status',
        title: 'Status',
        options: statusOptions,
        activeValue: activeStatusId,
        onChange: id => this.setState({activeStatusId: id}),
      },
      {
        id: 'priority',
        title: 'Priority',
        options: priorityOptions,
        activeValue: activePriorityId,
        onChange: id => this.setState({activePriorityId: id}),
      },
    ]

    return (
      <>
        <Header />
        <main className="rq-page-container">
          <div className="rq-hero-banner">
            <div>
              <h1 className="rq-hero-title">Relief Request Center</h1>
              <p className="rq-hero-subtitle">
                Submit emergencies, filter by priority, and monitor dispatch
                progress in real time.
              </p>
            </div>
          </div>

          <div className="rq-split-section">
            <FiltersGroup
              searchInput={searchInput}
              searchPlaceholder="Search location, need, or ID"
              changeSearchInput={val => this.setState({searchInput: val})}
              filterGroups={filterGroups}
              clearFilters={this.clearFilters}
            />
            {this.renderAllRequests()}
          </div>
        </main>
      </>
    )
  }
}

export default AllRequestsSection
