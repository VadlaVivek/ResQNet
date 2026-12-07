import {Component} from 'react'
import Popup from 'reactjs-popup'
import {BsTruck, BsPlusLg} from 'react-icons/bs'

import {apiFetch, apiStatusConstants} from '../../config/api'
import Header from '../Header'
import FiltersGroup from '../FiltersGroup'
import SectionHeader from '../SectionHeader'
import LoadingView from '../LoadingView'
import FailureView from '../FailureView'

import './index.css'

const statusOptions = [
  {name: 'All Statuses', optionId: ''},
  {name: 'Approved', optionId: 'APPROVED'},
  {name: 'In Progress', optionId: 'IN_PROGRESS'},
  {name: 'Completed', optionId: 'COMPLETED'},
  {name: 'Cancelled', optionId: 'CANCELLED'},
]

const transitions = {
  APPROVED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
}

class AllAllocationsSection extends Component {
  state = {
    allocationsList: [],
    approvedPlans: [],
    selectedApprovalId: '',
    apiStatus: apiStatusConstants.initial,
    activeStatus: '',
    searchInput: '',
    feedback: '',
    errorMsg: '',
  }

  componentDidMount() {
    this.getAllocations()
  }

  getAllocations = async () => {
    this.setState({apiStatus: apiStatusConstants.inProgress})
    const [allocRes, appRes] = await Promise.all([
      apiFetch('/allocations/'),
      apiFetch('/approvals/'),
    ])
    if (!allocRes.ok) {
      this.setState({apiStatus: apiStatusConstants.failure})
      return
    }
    const eligible = (appRes.ok && Array.isArray(appRes.data) ? appRes.data : [])
      .filter(
        a => a.decision === 'APPROVED' && a.approval_type === 'ALLOCATION',
      )
    this.setState({
      allocationsList: allocRes.data || [],
      approvedPlans: eligible,
      selectedApprovalId: eligible[0] ? String(eligible[0].id) : '',
      apiStatus: apiStatusConstants.success,
    })
  }

  createAllocation = async (event, close) => {
    event.preventDefault()
    const {approvedPlans, selectedApprovalId} = this.state
    const chosen = approvedPlans.find(
      a => String(a.id) === String(selectedApprovalId),
    )
    if (!chosen) return

    const plan = chosen.proposed_plan
    const res = await apiFetch('/allocations/', {
      method: 'POST',
      body: {
        request_id: chosen.request_id,
        shelter_id: plan.shelter_id,
        volunteer_id: plan.volunteer_id,
        allocation_details: plan.allocation_details,
      },
    })
    if (!res.ok) {
      this.setState({errorMsg: res.error})
      return
    }
    this.setState({
      feedback: `Allocation #${res.data.id} created from approved plan.`,
      errorMsg: '',
    })
    close()
    this.getAllocations()
  }

  updateStatus = async (allocationId, nextStatus) => {
    const res = await apiFetch(`/allocations/${allocationId}/status`, {
      method: 'PATCH',
      body: {status: nextStatus},
    })
    if (!res.ok) {
      this.setState({errorMsg: res.error})
      return
    }
    this.setState({
      feedback: `Allocation #${allocationId} marked ${nextStatus}.`,
      errorMsg: '',
    })
    this.getAllocations()
  }

  renderMain = () => {
    const {
      allocationsList,
      approvedPlans,
      selectedApprovalId,
      activeStatus,
      searchInput,
      feedback,
      errorMsg,
    } = this.state

    const query = searchInput.trim().toLowerCase()
    const filtered = allocationsList.filter(a => {
      if (activeStatus && a.status !== activeStatus) return false
      if (query) {
        const text = `${a.id} ${a.request_id} ${JSON.stringify(a.allocation_details)}`.toLowerCase()
        if (!text.includes(query)) return false
      }
      return true
    })

    const selectedPlan = approvedPlans.find(
      p => String(p.id) === String(selectedApprovalId),
    )

    return (
      <div className="rq-section-main">
        <SectionHeader
          title="Relief Allocations"
          count={filtered.length}
          rightAction={
            <Popup
              modal
              trigger={
                <button type="button" className="rq-btn-primary">
                  <BsPlusLg /> Execute Approved Plan
                </button>
              }
            >
              {close => (
                <div className="rq-modal-body">
                  <div className="rq-modal-header">
                    <h3>Create Allocation from Approved Plan</h3>
                    <button
                      type="button"
                      className="rq-btn-secondary"
                      onClick={close}
                    >
                      Close
                    </button>
                  </div>
                  {errorMsg && <div className="rq-alert-error">{errorMsg}</div>}
                  {approvedPlans.length === 0 ? (
                    <p className="rq-muted-text">
                      No approved allocation plans are available yet.
                    </p>
                  ) : (
                    <form onSubmit={e => this.createAllocation(e, close)}>
                      <div className="rq-form-group">
                        <label className="rq-field-label">
                          Select Approved Proposal
                        </label>
                        <select
                          className="rq-select"
                          value={selectedApprovalId}
                          onChange={e =>
                            this.setState({selectedApprovalId: e.target.value})
                          }
                        >
                          {approvedPlans.map(p => (
                            <option key={p.id} value={p.id}>
                              Approval #{p.id} · Request #{p.request_id}
                            </option>
                          ))}
                        </select>
                      </div>
                      {selectedPlan && (
                        <pre className="rq-json-preview">
                          {JSON.stringify(selectedPlan.proposed_plan, null, 2)}
                        </pre>
                      )}
                      <button type="submit" className="rq-btn-primary">
                        Create Validated Allocation
                      </button>
                    </form>
                  )}
                </div>
              )}
            </Popup>
          }
        />

        {feedback && <div className="rq-alert-success">{feedback}</div>}
        {errorMsg && <div className="rq-alert-error">{errorMsg}</div>}

        {filtered.length === 0 ? (
          <div className="rq-empty-state">
            <h3>No Allocations Found</h3>
            <p>Approved plans executed into allocations appear here.</p>
          </div>
        ) : (
          <ul className="rq-cards-grid">
            {filtered.map(a => {
              const nextOptions = transitions[a.status] || []
              return (
                <li key={a.id} className="rq-entity-card">
                  <div className="rq-entity-card-top">
                    <span className="rq-entity-id">
                      Allocation #{a.id} · Request #{a.request_id}
                    </span>
                    <span
                      className={`rq-badge rq-badge-${String(
                        a.status,
                      ).toLowerCase()}`}
                    >
                      {a.status}
                    </span>
                  </div>
                  <h4 className="rq-entity-title">
                    <BsTruck /> Shelter: {a.shelter_id || '—'} · Volunteer:{' '}
                    {a.volunteer_id || '—'}
                  </h4>
                  <pre className="rq-json-compact">
                    {JSON.stringify(a.allocation_details, null, 2)}
                  </pre>
                  {nextOptions.length > 0 && (
                    <div className="rq-alloc-actions">
                      {nextOptions.map(nextStatus => (
                        <button
                          key={nextStatus}
                          type="button"
                          className="rq-btn-secondary"
                          onClick={() => this.updateStatus(a.id, nextStatus)}
                        >
                          Mark {nextStatus.replace('_', ' ')}
                        </button>
                      ))}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    )
  }

  render() {
    const {apiStatus, searchInput, activeStatus} = this.state
    const filterGroups = [
      {
        id: 'status',
        title: 'Allocation Status',
        options: statusOptions,
        activeValue: activeStatus,
        onChange: id => this.setState({activeStatus: id}),
      },
    ]

    return (
      <>
        <Header />
        <main className="rq-page-container">
          <div className="rq-hero-banner">
            <div>
              <h1 className="rq-hero-title">Relief Allocation Tracking</h1>
              <p className="rq-hero-subtitle">
                Only allocations matching a human-approved plan can be created.
              </p>
            </div>
          </div>
          <div className="rq-split-section">
            <FiltersGroup
              searchInput={searchInput}
              searchPlaceholder="Search allocation or request ID"
              changeSearchInput={val => this.setState({searchInput: val})}
              filterGroups={filterGroups}
              clearFilters={() =>
                this.setState({searchInput: '', activeStatus: ''})
              }
            />
            {apiStatus === apiStatusConstants.inProgress && (
              <LoadingView message="Loading allocations..." />
            )}
            {apiStatus === apiStatusConstants.failure && (
              <FailureView onRetry={this.getAllocations} />
            )}
            {apiStatus === apiStatusConstants.success && this.renderMain()}
          </div>
        </main>
      </>
    )
  }
}

export default AllAllocationsSection
