import {Component} from 'react'
import Popup from 'reactjs-popup'
import {BsBuilding, BsGeoAlt, BsPlusLg} from 'react-icons/bs'

import {apiFetch, apiStatusConstants} from '../../config/api'
import ResQNetContext from '../../context/ResQNetContext'
import Header from '../Header'
import FiltersGroup from '../FiltersGroup'
import SectionHeader from '../SectionHeader'
import LoadingView from '../LoadingView'
import FailureView from '../FailureView'

import './index.css'

const availabilityOptions = [
  {name: 'All Shelters', optionId: ''},
  {name: 'Has Available Space', optionId: 'HAS_SPACE'},
  {name: 'Near Full (80%+)', optionId: 'NEAR_FULL'},
  {name: 'Full', optionId: 'FULL'},
  {name: 'Inactive / Closed', optionId: 'INACTIVE'},
]

const sortbyOptions = [
  {optionId: 'SPACE_HIGH', displayText: 'Available Space (High-Low)'},
  {optionId: 'NAME_ASC', displayText: 'Name (A-Z)'},
]

class AllSheltersSection extends Component {
  static contextType = ResQNetContext

  state = {
    sheltersList: [],
    apiStatus: apiStatusConstants.initial,
    activeOptionId: sortbyOptions[0].optionId,
    activeAvailability: '',
    searchInput: '',
    createForm: {
      name: '',
      address: '',
      total_capacity: 50,
      facilities: '',
      manager_id: '',
      latitude: '',
      longitude: '',
    },
    formError: '',
    formSubmitting: false,
    feedback: '',
  }

  componentDidMount() {
    this.getShelters()
  }

  getShelters = async () => {
    this.setState({apiStatus: apiStatusConstants.inProgress})
    const res = await apiFetch('/shelters/')
    if (!res.ok) {
      this.setState({apiStatus: apiStatusConstants.failure})
      return
    }
    const updated = (res.data || []).map(item => ({
      id: item.id,
      name: item.name,
      address: item.address,
      managerId: item.manager_id,
      totalCapacity: item.total_capacity,
      currentOccupancy: item.current_occupancy,
      facilities: Array.isArray(item.facilities)
        ? item.facilities.join(', ')
        : item.facilities || '',
      status: item.status,
      latitude: item.latitude,
      longitude: item.longitude,
    }))
    this.setState({
      sheltersList: updated,
      apiStatus: apiStatusConstants.success,
    })
  }

  createShelter = async (event, close) => {
    event.preventDefault()
    const user = this.context && this.context.user
    const role = String((user && user.role) || '').toUpperCase()
    const {createForm} = this.state

    const managerId =
      role === 'SHELTER_MANAGER' ? user.id : Number(createForm.manager_id)
    if (!managerId) {
      this.setState({formError: 'Enter a valid manager user ID.'})
      return
    }

    const payload = {
      name: createForm.name.trim(),
      address: createForm.address.trim(),
      manager_id: managerId,
      total_capacity: Number(createForm.total_capacity),
      facilities: createForm.facilities
        .split(',')
        .map(s => s.trim())
        .filter(Boolean),
    }

    if (createForm.latitude !== '' && createForm.longitude !== '') {
      payload.latitude = Number(createForm.latitude)
      payload.longitude = Number(createForm.longitude)
    }

    this.setState({formSubmitting: true, formError: ''})
    const res = await apiFetch('/shelters/', {method: 'POST', body: payload})
    if (!res.ok) {
      this.setState({formSubmitting: false, formError: res.error})
      return
    }

    this.setState({
      formSubmitting: false,
      feedback: `Shelter "${res.data.name}" registered.`,
      createForm: {
        name: '',
        address: '',
        total_capacity: 50,
        facilities: '',
        manager_id: '',
        latitude: '',
        longitude: '',
      },
    })
    close()
    this.getShelters()
  }

  updateOccupancy = async (shelterId, nextOccupancy) => {
    const res = await apiFetch(`/shelters/${shelterId}/occupancy`, {
      method: 'PATCH',
      body: {current_occupancy: Number(nextOccupancy)},
    })
    if (!res.ok) {
      this.setState({feedback: res.error})
      return
    }
    this.setState({feedback: `Updated occupancy for shelter #${shelterId}.`})
    this.getShelters()
  }

  clearFilters = () => {
    this.setState({
      searchInput: '',
      activeAvailability: '',
      activeOptionId: sortbyOptions[0].optionId,
    })
  }

  getFilteredShelters = () => {
    const {
      sheltersList,
      searchInput,
      activeAvailability,
      activeOptionId,
    } = this.state
    const query = searchInput.trim().toLowerCase()

    const filtered = sheltersList.filter(s => {
      const free = Math.max(0, s.totalCapacity - s.currentOccupancy)
      if (
        activeAvailability === 'HAS_SPACE' &&
        (s.status !== 'ACTIVE' || free === 0)
      ) {
        return false
      }
      if (
        activeAvailability === 'NEAR_FULL' &&
        !(free > 0 && s.currentOccupancy / s.totalCapacity >= 0.8)
      ) {
        return false
      }
      if (activeAvailability === 'FULL' && free > 0) return false
      if (activeAvailability === 'INACTIVE' && s.status === 'ACTIVE') {
        return false
      }
      if (query) {
        const text = `${s.name} ${s.address} ${s.facilities}`.toLowerCase()
        if (!text.includes(query)) return false
      }
      return true
    })

    return [...filtered].sort((a, b) => {
      if (activeOptionId === 'NAME_ASC') return a.name.localeCompare(b.name)
      const freeA = Math.max(0, a.totalCapacity - a.currentOccupancy)
      const freeB = Math.max(0, b.totalCapacity - b.currentOccupancy)
      return freeB - freeA
    })
  }

  renderCreateModal = role => {
    if (!['ADMIN', 'SHELTER_MANAGER'].includes(role)) return null
    const {createForm, formError, formSubmitting} = this.state

    return (
      <Popup
        modal
        trigger={
          <button type="button" className="rq-btn-primary">
            <BsPlusLg /> Register Shelter
          </button>
        }
      >
        {close => (
          <div className="rq-modal-body">
            <div className="rq-modal-header">
              <h3>Register New Shelter</h3>
              <button
                type="button"
                className="rq-btn-secondary"
                onClick={close}
              >
                Close
              </button>
            </div>
            {formError && <div className="rq-alert-error">{formError}</div>}
            <form onSubmit={e => this.createShelter(e, close)}>
              <div className="rq-form-group">
                <label className="rq-field-label">Shelter Name</label>
                <input
                  type="text"
                  required
                  className="rq-input"
                  value={createForm.name}
                  onChange={e =>
                    this.setState(prev => ({
                      createForm: {...prev.createForm, name: e.target.value},
                    }))
                  }
                />
              </div>
              <div className="rq-form-group">
                <label className="rq-field-label">Address</label>
                <textarea
                  rows={2}
                  required
                  className="rq-textarea"
                  value={createForm.address}
                  onChange={e =>
                    this.setState(prev => ({
                      createForm: {
                        ...prev.createForm,
                        address: e.target.value,
                      },
                    }))
                  }
                />
              </div>
              <div className="rq-modal-two-col">
                <div className="rq-form-group">
                  <label className="rq-field-label">Total Capacity</label>
                  <input
                    type="number"
                    min={1}
                    required
                    className="rq-input"
                    value={createForm.total_capacity}
                    onChange={e =>
                      this.setState(prev => ({
                        createForm: {
                          ...prev.createForm,
                          total_capacity: e.target.value,
                        },
                      }))
                    }
                  />
                </div>
                {role !== 'SHELTER_MANAGER' && (
                  <div className="rq-form-group">
                    <label className="rq-field-label">Manager User ID</label>
                    <input
                      type="number"
                      min={1}
                      required
                      className="rq-input"
                      value={createForm.manager_id}
                      onChange={e =>
                        this.setState(prev => ({
                          createForm: {
                            ...prev.createForm,
                            manager_id: e.target.value,
                          },
                        }))
                      }
                    />
                  </div>
                )}
              </div>
              <div className="rq-form-group">
                <label className="rq-field-label">
                  Facilities (comma separated)
                </label>
                <input
                  type="text"
                  className="rq-input"
                  value={createForm.facilities}
                  onChange={e =>
                    this.setState(prev => ({
                      createForm: {
                        ...prev.createForm,
                        facilities: e.target.value,
                      },
                    }))
                  }
                  placeholder="Medical, Beds, Drinking Water"
                />
              </div>
              <div className="rq-modal-two-col">
                <div className="rq-form-group">
                  <label className="rq-field-label">Latitude (optional)</label>
                  <input
                    type="number"
                    step="any"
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
                {formSubmitting ? 'Saving...' : 'Create Shelter'}
              </button>
            </form>
          </div>
        )}
      </Popup>
    )
  }

  renderSheltersView = () => {
    const {activeOptionId, feedback} = this.state
    const user = this.context && this.context.user
    const role = String((user && user.role) || '').toUpperCase()
    const canManage = ['ADMIN', 'SHELTER_MANAGER'].includes(role)
    const filtered = this.getFilteredShelters()

    return (
      <div className="rq-section-main">
        <SectionHeader
          title="Shelter Directory"
          count={filtered.length}
          sortbyOptions={sortbyOptions}
          activeOptionId={activeOptionId}
          changeSortby={id => this.setState({activeOptionId: id})}
          rightAction={this.renderCreateModal(role)}
        />
        {feedback && <div className="rq-alert-success">{feedback}</div>}
        {filtered.length === 0 ? (
          <div className="rq-empty-state">
            <h3>No Shelters Match</h3>
            <p>Adjust your availability filter or search text.</p>
          </div>
        ) : (
          <ul className="rq-cards-grid">
            {filtered.map(s => {
              const free = Math.max(0, s.totalCapacity - s.currentOccupancy)
              const pct =
                s.totalCapacity > 0
                  ? Math.min(100, Math.round((s.currentOccupancy / s.totalCapacity) * 100))
                  : 0
              return (
                <li key={s.id} className="rq-entity-card">
                  <div className="rq-entity-card-top">
                    <span className="rq-entity-id">Shelter #{s.id}</span>
                    <span
                      className={`rq-badge rq-badge-${String(
                        s.status,
                      ).toLowerCase()}`}
                    >
                      {s.status}
                    </span>
                  </div>
                  <h4 className="rq-entity-title">
                    <BsBuilding /> {s.name}
                  </h4>
                  <p className="rq-entity-desc">
                    <BsGeoAlt /> {s.address}
                  </p>
                  <div className="rq-shelter-meter-wrap">
                    <div className="rq-shelter-meter-labels">
                      <span>
                        Occupancy: {s.currentOccupancy} / {s.totalCapacity}
                      </span>
                      <strong>{free} free</strong>
                    </div>
                    <div className="rq-progress-track">
                      <div
                        className="rq-progress-fill"
                        style={{
                          width: `${pct}%`,
                          backgroundColor:
                            pct >= 90 ? '#dc2626' : pct >= 75 ? '#f97316' : '#16a34a',
                        }}
                      />
                    </div>
                  </div>
                  <div className="rq-entity-footer">
                    <span className="rq-assistance-tag">
                      {s.facilities || 'Standard Shelter'}
                    </span>
                    {canManage && (
                      <Popup
                        modal
                        trigger={
                          <button type="button" className="rq-btn-secondary">
                            Occupancy
                          </button>
                        }
                      >
                        {close => (
                          <div className="rq-modal-body">
                            <div className="rq-modal-header">
                              <h3>Update Occupancy · {s.name}</h3>
                              <button
                                type="button"
                                className="rq-btn-secondary"
                                onClick={close}
                              >
                                Close
                              </button>
                            </div>
                            <form
                              onSubmit={async e => {
                                e.preventDefault()
                                const val = e.target.occupancy.value
                                await this.updateOccupancy(s.id, val)
                                close()
                              }}
                            >
                              <div className="rq-form-group">
                                <label className="rq-field-label">
                                  Current Occupancy (Max {s.totalCapacity})
                                </label>
                                <input
                                  name="occupancy"
                                  type="number"
                                  min={0}
                                  max={s.totalCapacity}
                                  defaultValue={s.currentOccupancy}
                                  className="rq-input"
                                />
                              </div>
                              <button type="submit" className="rq-btn-primary">
                                Save Occupancy
                              </button>
                            </form>
                          </div>
                        )}
                      </Popup>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    )
  }

  render() {
    const {apiStatus, searchInput, activeAvailability} = this.state
    const filterGroups = [
      {
        id: 'availability',
        title: 'Availability',
        options: availabilityOptions,
        activeValue: activeAvailability,
        onChange: id => this.setState({activeAvailability: id}),
      },
    ]

    return (
      <>
        <Header />
        <main className="rq-page-container">
          <div className="rq-hero-banner">
            <div>
              <h1 className="rq-hero-title">Shelter Management Center</h1>
              <p className="rq-hero-subtitle">
                Monitor real-time shelter capacity, facilities, and occupancy
                levels.
              </p>
            </div>
          </div>
          <div className="rq-split-section">
            <FiltersGroup
              searchInput={searchInput}
              searchPlaceholder="Search name, address, facilities"
              changeSearchInput={val => this.setState({searchInput: val})}
              filterGroups={filterGroups}
              clearFilters={this.clearFilters}
            />
            {apiStatus === apiStatusConstants.inProgress && (
              <LoadingView message="Loading shelters..." />
            )}
            {apiStatus === apiStatusConstants.failure && (
              <FailureView onRetry={this.getShelters} />
            )}
            {apiStatus === apiStatusConstants.success &&
              this.renderSheltersView()}
          </div>
        </main>
      </>
    )
  }
}

export default AllSheltersSection
