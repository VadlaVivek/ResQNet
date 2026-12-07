import {Component} from 'react'
import Popup from 'reactjs-popup'
import {BsCheckCircle} from 'react-icons/bs'

import {apiFetch, apiStatusConstants} from '../../config/api'
import Header from '../Header'
import FiltersGroup from '../FiltersGroup'
import SectionHeader from '../SectionHeader'
import LoadingView from '../LoadingView'
import FailureView from '../FailureView'

import './index.css'

const decisionOptions = [
  {name: 'Pending Review', optionId: 'PENDING'},
  {name: 'Approved', optionId: 'APPROVED'},
  {name: 'Rejected', optionId: 'REJECTED'},
  {name: 'All Approvals', optionId: ''},
]

class AllApprovalsSection extends Component {
  state = {
    approvalsList: [],
    apiStatus: apiStatusConstants.initial,
    activeDecision: 'PENDING',
    searchInput: '',
    workflowById: {},
    remarksById: {},
    feedback: '',
    errorMsg: '',
  }

  componentDidMount() {
    this.getApprovals()
  }

  getApprovals = async () => {
    this.setState({apiStatus: apiStatusConstants.inProgress})
    const res = await apiFetch('/approvals/')
    if (!res.ok) {
      this.setState({apiStatus: apiStatusConstants.failure})
      return
    }
    this.setState({
      approvalsList: res.data || [],
      apiStatus: apiStatusConstants.success,
    })
  }

  loadWorkflow = async approvalId => {
    const res = await apiFetch(`/approvals/${approvalId}/workflow`)
    this.setState(prev => ({
      workflowById: {
        ...prev.workflowById,
        [approvalId]: res.ok
          ? res.data
          : {status: 'UNAVAILABLE', error: res.error},
      },
    }))
  }

  restoreWorkflow = async approvalId => {
    const res = await apiFetch(`/approvals/${approvalId}/workflow/start`, {
      method: 'POST',
    })
    if (!res.ok) {
      this.setState({errorMsg: res.error})
      return
    }
    this.setState({feedback: `Workflow restored for approval #${approvalId}.`})
    this.loadWorkflow(approvalId)
  }

  expireApproval = async approvalId => {
    const res = await apiFetch(`/approvals/${approvalId}/expire`, {
      method: 'POST',
    })
    if (!res.ok) {
      this.setState({errorMsg: res.error})
      return
    }
    this.setState({feedback: `Approval #${approvalId} checked for expiry.`})
    this.getApprovals()
  }

  submitDecision = async (approvalId, decision, close) => {
    const remarks = (this.state.remarksById[approvalId] || '').trim() || null
    const res = await apiFetch(`/approvals/${approvalId}/decision`, {
      method: 'PATCH',
      body: {decision, remarks},
    })
    if (!res.ok) {
      this.setState({errorMsg: res.error})
      return
    }
    this.setState({
      feedback: `Approval #${approvalId} recorded as ${decision}.`,
      errorMsg: '',
    })
    close()
    this.getApprovals()
  }

  renderMain = () => {
    const {
      approvalsList,
      activeDecision,
      searchInput,
      workflowById,
      remarksById,
      feedback,
      errorMsg,
    } = this.state

    const query = searchInput.trim().toLowerCase()
    const filtered = approvalsList.filter(item => {
      if (activeDecision && item.decision !== activeDecision) return false
      if (query) {
        const text = `${item.id} ${item.request_id} ${item.approval_type} ${item.workflow_id}`.toLowerCase()
        if (!text.includes(query)) return false
      }
      return true
    })

    return (
      <div className="rq-section-main">
        <SectionHeader
          title="Human Approval Queue"
          count={filtered.length}
        />

        {feedback && <div className="rq-alert-success">{feedback}</div>}
        {errorMsg && <div className="rq-alert-error">{errorMsg}</div>}

        {filtered.length === 0 ? (
          <div className="rq-empty-state">
            <h3>No Approval Requests Found</h3>
            <p>
              AI proposals awaiting human sign-off appear under Pending Review.
            </p>
          </div>
        ) : (
          <ul className="rq-cards-grid">
            {filtered.map(item => {
              const workflow = workflowById[item.id]
              const canDecide =
                item.decision === 'PENDING' &&
                (!workflow ||
                  ['AWAITING_APPROVAL', 'NOT_MANAGED'].includes(
                    workflow.status,
                  ))

              return (
                <li key={item.id} className="rq-entity-card">
                  <div className="rq-entity-card-top">
                    <span className="rq-entity-id">
                      Approval #{item.id} · Request #{item.request_id}
                    </span>
                    <span
                      className={`rq-badge rq-badge-${String(
                        item.decision,
                      ).toLowerCase()}`}
                    >
                      {item.decision}
                    </span>
                  </div>
                  <h4 className="rq-entity-title">
                    <BsCheckCircle /> {item.approval_type}
                  </h4>
                  <pre className="rq-json-compact">
                    {JSON.stringify(item.proposed_plan, null, 2)}
                  </pre>

                  <Popup
                    modal
                    onOpen={() => this.loadWorkflow(item.id)}
                    trigger={
                      <button type="button" className="rq-btn-primary">
                        {item.decision === 'PENDING'
                          ? 'Review & Decide'
                          : 'View Details'}
                      </button>
                    }
                  >
                    {close => (
                      <div className="rq-modal-body">
                        <div className="rq-modal-header">
                          <h3>
                            Approval #{item.id} · Request #{item.request_id}
                          </h3>
                          <button
                            type="button"
                            className="rq-btn-secondary"
                            onClick={close}
                          >
                            Close
                          </button>
                        </div>

                        <p className="rq-muted-text">
                          Workflow ID: {item.workflow_id}
                        </p>

                        {workflow && (
                          <div className="rq-workflow-box">
                            <span>
                              <strong>Workflow State:</strong>{' '}
                              {workflow.status || 'Unknown'}
                            </span>
                            {workflow.status === 'NOT_STARTED' && (
                              <button
                                type="button"
                                className="rq-btn-secondary"
                                onClick={() => this.restoreWorkflow(item.id)}
                              >
                                Restore Workflow
                              </button>
                            )}
                            {workflow.expires_at &&
                              item.decision === 'PENDING' && (
                                <button
                                  type="button"
                                  className="rq-btn-secondary"
                                  onClick={() => this.expireApproval(item.id)}
                                >
                                  Expire if Past Deadline
                                </button>
                              )}
                          </div>
                        )}

                        <pre className="rq-json-preview">
                          {JSON.stringify(item.proposed_plan, null, 2)}
                        </pre>

                        {item.decision === 'PENDING' ? (
                          <>
                            <div className="rq-form-group">
                              <label className="rq-field-label">
                                Decision Remarks (optional)
                              </label>
                              <textarea
                                rows={2}
                                className="rq-textarea"
                                value={remarksById[item.id] || ''}
                                onChange={e =>
                                  this.setState(prev => ({
                                    remarksById: {
                                      ...prev.remarksById,
                                      [item.id]: e.target.value,
                                    },
                                  }))
                                }
                                placeholder="Reason for approval or rejection..."
                              />
                            </div>
                            <div className="rq-decision-actions">
                              <button
                                type="button"
                                className="rq-btn-success"
                                disabled={!canDecide}
                                onClick={() =>
                                  this.submitDecision(
                                    item.id,
                                    'APPROVED',
                                    close,
                                  )
                                }
                              >
                                Approve Plan
                              </button>
                              <button
                                type="button"
                                className="rq-btn-danger"
                                disabled={!canDecide}
                                onClick={() =>
                                  this.submitDecision(
                                    item.id,
                                    'REJECTED',
                                    close,
                                  )
                                }
                              >
                                Reject Plan
                              </button>
                            </div>
                          </>
                        ) : (
                          <p>
                            <strong>Remarks:</strong> {item.remarks || 'None'}
                          </p>
                        )}
                      </div>
                    )}
                  </Popup>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    )
  }

  render() {
    const {apiStatus, searchInput, activeDecision} = this.state
    const filterGroups = [
      {
        id: 'decision',
        title: 'Decision Status',
        options: decisionOptions,
        activeValue: activeDecision,
        onChange: id => this.setState({activeDecision: id}),
      },
    ]

    return (
      <>
        <Header />
        <main className="rq-page-container">
          <div className="rq-hero-banner">
            <div>
              <h1 className="rq-hero-title">Human Approval Center</h1>
              <p className="rq-hero-subtitle">
                AI recommendations are advisory. A human decision is required
                before an allocation can be created.
              </p>
            </div>
          </div>
          <div className="rq-split-section">
            <FiltersGroup
              searchInput={searchInput}
              searchPlaceholder="Search approval or request ID"
              changeSearchInput={val => this.setState({searchInput: val})}
              filterGroups={filterGroups}
              clearFilters={() =>
                this.setState({searchInput: '', activeDecision: 'PENDING'})
              }
            />
            {apiStatus === apiStatusConstants.inProgress && (
              <LoadingView message="Loading approval requests..." />
            )}
            {apiStatus === apiStatusConstants.failure && (
              <FailureView onRetry={this.getApprovals} />
            )}
            {apiStatus === apiStatusConstants.success && this.renderMain()}
          </div>
        </main>
      </>
    )
  }
}

export default AllApprovalsSection
