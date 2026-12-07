import {Component} from 'react'
import {BsPersonBadge} from 'react-icons/bs'

import {apiFetch, apiStatusConstants} from '../../config/api'
import ResQNetContext from '../../context/ResQNetContext'
import Header from '../Header'
import FiltersGroup from '../FiltersGroup'
import SectionHeader from '../SectionHeader'
import LoadingView from '../LoadingView'
import FailureView from '../FailureView'

import './index.css'

const availabilityOptions = [
  {name: 'All Availability', optionId: ''},
  {name: 'Available', optionId: 'AVAILABLE'},
  {name: 'On Duty', optionId: 'ON_DUTY'},
  {name: 'Unavailable', optionId: 'UNAVAILABLE'},
]

const verificationOptions = [
  {name: 'All Verification', optionId: ''},
  {name: 'Verified', optionId: 'VERIFIED'},
  {name: 'Pending', optionId: 'PENDING'},
  {name: 'Rejected', optionId: 'REJECTED'},
]

class AllVolunteersSection extends Component {
  static contextType = ResQNetContext

  state = {
    volunteersList: [],
    apiStatus: apiStatusConstants.initial,
    activeAvailability: '',
    activeVerification: '',
    searchInput: '',
    feedback: '',
  }

  componentDidMount() {
    this.getVolunteers()
  }

  getVolunteers = async () => {
    this.setState({apiStatus: apiStatusConstants.inProgress})
    const user = this.context && this.context.user
    const role = String((user && user.role) || '').toUpperCase()
    const isStaff = role === 'ADMIN' || role === 'RELIEF_COORDINATOR'

    const res = await apiFetch(isStaff ? '/volunteers/' : '/volunteers/me')
    if (!res.ok) {
      if (role === 'VOLUNTEER' && res.status === 404) {
        this.setState({
          volunteersList: [],
          apiStatus: apiStatusConstants.success,
        })
        return
      }
      this.setState({apiStatus: apiStatusConstants.failure})
      return
    }

    const list = Array.isArray(res.data) ? res.data : [res.data]
    this.setState({
      volunteersList: list.map(v => ({
        id: v.id,
        userId: v.user_id,
        organizationId: v.organization_id,
        skills: Array.isArray(v.skills) ? v.skills.join(', ') : v.skills || '',
        trainingDetails: v.training_details || '',
        availabilityStatus: v.availability_status,
        verificationStatus: v.verification_status,
      })),
      apiStatus: apiStatusConstants.success,
    })
  }

  updateMyAvailability = async nextStatus => {
    const res = await apiFetch('/volunteers/me/availability', {
      method: 'PATCH',
      body: {availability_status: nextStatus},
    })
    if (!res.ok) {
      this.setState({feedback: res.error})
      return
    }
    this.setState({feedback: `Availability updated to ${nextStatus}.`})
    this.getVolunteers()
  }

  updateVerification = async (volunteerId, verificationStatus) => {
    const res = await apiFetch(`/volunteers/${volunteerId}/verification`, {
      method: 'PATCH',
      body: {verification_status: verificationStatus},
    })
    if (!res.ok) {
      this.setState({feedback: res.error})
      return
    }
    this.setState({
      feedback: `Volunteer #${volunteerId} verification set to ${verificationStatus}.`,
    })
    this.getVolunteers()
  }

  clearFilters = () => {
    this.setState({
      searchInput: '',
      activeAvailability: '',
      activeVerification: '',
    })
  }

  getFiltered = () => {
    const {
      volunteersList,
      searchInput,
      activeAvailability,
      activeVerification,
    } = this.state
    const query = searchInput.trim().toLowerCase()

    return volunteersList.filter(v => {
      if (activeAvailability && v.availabilityStatus !== activeAvailability) {
        return false
      }
      if (activeVerification && v.verificationStatus !== activeVerification) {
        return false
      }
      if (query) {
        const text = `${v.id} ${v.userId} ${v.skills}`.toLowerCase()
        if (!text.includes(query)) return false
      }
      return true
    })
  }

  renderList = () => {
    const {feedback} = this.state
    const user = this.context && this.context.user
    const role = String((user && user.role) || '').toUpperCase()
    const isAdmin = role === 'ADMIN'
    const filtered = this.getFiltered()

    return (
      <div className="rq-section-main">
        <SectionHeader
          title={
            role === 'VOLUNTEER'
              ? 'My Volunteer Profile'
              : 'Volunteer Directory'
          }
          count={filtered.length}
        />
        {feedback && <div className="rq-alert-success">{feedback}</div>}
        {filtered.length === 0 ? (
          <div className="rq-empty-state">
            <h3>No Volunteer Profiles Found</h3>
            <p>Adjust filters or complete volunteer onboarding.</p>
          </div>
        ) : (
          <ul className="rq-cards-grid">
            {filtered.map(v => (
              <li key={v.id} className="rq-entity-card">
                <div className="rq-entity-card-top">
                  <span className="rq-entity-id">
                    Volunteer #{v.id} (User #{v.userId})
                  </span>
                  <div className="rq-badge-pair">
                    <span
                      className={`rq-badge rq-badge-${String(
                        v.availabilityStatus,
                      ).toLowerCase()}`}
                    >
                      {v.availabilityStatus}
                    </span>
                    <span
                      className={`rq-badge rq-badge-${String(
                        v.verificationStatus,
                      ).toLowerCase()}`}
                    >
                      {v.verificationStatus}
                    </span>
                  </div>
                </div>
                <h4 className="rq-entity-title">
                  <BsPersonBadge /> {v.skills || 'General Support'}
                </h4>
                {v.trainingDetails && (
                  <p className="rq-entity-desc">{v.trainingDetails}</p>
                )}

                {role === 'VOLUNTEER' && (
                  <div className="rq-vol-actions">
                    <label className="rq-field-label">My Availability</label>
                    <select
                      className="rq-select"
                      value={v.availabilityStatus}
                      onChange={e => this.updateMyAvailability(e.target.value)}
                    >
                      {availabilityOptions
                        .filter(o => o.optionId)
                        .map(o => (
                          <option key={o.optionId} value={o.optionId}>
                            {o.name}
                          </option>
                        ))}
                    </select>
                  </div>
                )}

                {isAdmin && (
                  <div className="rq-vol-actions">
                    <label className="rq-field-label">Verification</label>
                    <select
                      className="rq-select"
                      value={v.verificationStatus}
                      onChange={e =>
                        this.updateVerification(v.id, e.target.value)
                      }
                    >
                      {verificationOptions
                        .filter(o => o.optionId)
                        .map(o => (
                          <option key={o.optionId} value={o.optionId}>
                            {o.name}
                          </option>
                        ))}
                    </select>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }

  render() {
    const {
      apiStatus,
      searchInput,
      activeAvailability,
      activeVerification,
    } = this.state

    const filterGroups = [
      {
        id: 'availability',
        title: 'Availability',
        options: availabilityOptions,
        activeValue: activeAvailability,
        onChange: id => this.setState({activeAvailability: id}),
      },
      {
        id: 'verification',
        title: 'Verification',
        options: verificationOptions,
        activeValue: activeVerification,
        onChange: id => this.setState({activeVerification: id}),
      },
    ]

    return (
      <>
        <Header />
        <main className="rq-page-container">
          <div className="rq-hero-banner">
            <div>
              <h1 className="rq-hero-title">Volunteer Management</h1>
              <p className="rq-hero-subtitle">
                Coordinate verified field responders, skills, and duty status.
              </p>
            </div>
          </div>
          <div className="rq-split-section">
            <FiltersGroup
              searchInput={searchInput}
              searchPlaceholder="Search ID or skills"
              changeSearchInput={val => this.setState({searchInput: val})}
              filterGroups={filterGroups}
              clearFilters={this.clearFilters}
            />
            {apiStatus === apiStatusConstants.inProgress && (
              <LoadingView message="Loading volunteers..." />
            )}
            {apiStatus === apiStatusConstants.failure && (
              <FailureView onRetry={this.getVolunteers} />
            )}
            {apiStatus === apiStatusConstants.success && this.renderList()}
          </div>
        </main>
      </>
    )
  }
}

export default AllVolunteersSection
