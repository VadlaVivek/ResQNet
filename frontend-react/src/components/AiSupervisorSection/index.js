import {Component} from 'react'
import {Link} from 'react-router-dom'
import {BsCpu} from 'react-icons/bs'

import {apiFetch, apiStatusConstants} from '../../config/api'
import Header from '../Header'
import LoadingView from '../LoadingView'
import FailureView from '../FailureView'

import './index.css'

class AiSupervisorSection extends Component {
  state = {
    apiStatus: apiStatusConstants.initial,
    requestsList: [],
    agentRuns: [],
    selectedRequestId: '',
    quantitiesText: '',
    policyDocumentId: '',
    policyQuestion: '',
    reviewerId: '',
    reviewTimeoutHours: 24,
    vehicleId: '',
    running: false,
    analysisResult: null,
    proposalResult: null,
    errorMsg: '',
    successMsg: '',
  }

  componentDidMount() {
    this.loadSupervisorData()
  }

  loadSupervisorData = async () => {
    this.setState({apiStatus: apiStatusConstants.inProgress})
    const [reqRes, runsRes] = await Promise.all([
      apiFetch('/relief-requests/'),
      apiFetch('/agent-runs/'),
    ])
    if (!reqRes.ok) {
      this.setState({apiStatus: apiStatusConstants.failure})
      return
    }
    const requests = reqRes.data || []
    this.setState(prev => ({
      requestsList: requests,
      agentRuns: runsRes.ok && Array.isArray(runsRes.data) ? runsRes.data : [],
      selectedRequestId:
        prev.selectedRequestId || (requests[0] ? String(requests[0].id) : ''),
      apiStatus: apiStatusConstants.success,
    }))
  }

  parseQuantities = text => {
    const quantities = {}
    const parts = text
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)
    for (let i = 0; i < parts.length; i += 1) {
      const [idStr, qtyStr] = parts[i].split(':')
      const invId = Number(idStr)
      const qty = Number(qtyStr)
      if (!Number.isInteger(invId) || invId <= 0 || !Number.isInteger(qty) || qty <= 0) {
        return null
      }
      quantities[invId] = qty
    }
    return quantities
  }

  runSupervisor = async prepareProposal => {
    const {
      selectedRequestId,
      quantitiesText,
      policyDocumentId,
      policyQuestion,
      reviewerId,
      reviewTimeoutHours,
      vehicleId,
    } = this.state

    if (!selectedRequestId) {
      this.setState({errorMsg: 'Select a relief request first.'})
      return
    }

    const quantities = this.parseQuantities(quantitiesText)
    if (quantities === null) {
      this.setState({
        errorMsg:
          'Use comma-separated inventory_id:quantity positive integer pairs (e.g. 12:5, 18:2).',
      })
      return
    }

    const payload = {
      request_id: Number(selectedRequestId),
      requested_quantities: quantities,
    }

    if (policyDocumentId) {
      payload.policy_document_id = Number(policyDocumentId)
      payload.policy_question = policyQuestion.trim()
    }

    if (prepareProposal) {
      payload.reviewer_id = reviewerId ? Number(reviewerId) : null
      payload.review_timeout_hours = Number(reviewTimeoutHours) || 24
      payload.vehicle_id = vehicleId ? Number(vehicleId) : null
    }

    this.setState({
      running: true,
      errorMsg: '',
      successMsg: '',
    })

    const endpoint = prepareProposal
      ? '/ai/supervisor/proposals'
      : '/ai/supervisor/analyze'

    const res = await apiFetch(endpoint, {method: 'POST', body: payload})
    if (!res.ok) {
      this.setState({running: false, errorMsg: res.error})
      return
    }

    if (prepareProposal) {
      this.setState({
        running: false,
        proposalResult: res.data,
        successMsg: `Approval proposal #${res.data.id} saved for human review.`,
      })
      this.loadSupervisorData()
    } else {
      this.setState({
        running: false,
        analysisResult: res.data,
        successMsg: 'Read-only Supervisor analysis completed.',
      })
    }
  }

  renderBody = () => {
    const {
      requestsList,
      agentRuns,
      selectedRequestId,
      quantitiesText,
      policyDocumentId,
      policyQuestion,
      reviewerId,
      reviewTimeoutHours,
      vehicleId,
      running,
      analysisResult,
      proposalResult,
      errorMsg,
      successMsg,
    } = this.state

    return (
      <>
        <div className="rq-two-col-grid">
          <div className="rq-card">
            <h3 className="rq-card-title">
              <BsCpu /> Configure Supervisor Analysis
            </h3>
            {errorMsg && <div className="rq-alert-error">{errorMsg}</div>}
            {successMsg && <div className="rq-alert-success">{successMsg}</div>}

            <div className="rq-form-group">
              <label className="rq-field-label">Relief Request</label>
              <select
                className="rq-select"
                value={selectedRequestId}
                onChange={e =>
                  this.setState({selectedRequestId: e.target.value})
                }
              >
                <option value="">Select request...</option>
                {requestsList.map(r => (
                  <option key={r.id} value={r.id}>
                    #{r.id} · {r.priority} · {r.status} · {r.location}
                  </option>
                ))}
              </select>
            </div>

            <div className="rq-form-group">
              <label className="rq-field-label">
                Requested Inventory Quantities (optional)
              </label>
              <input
                type="text"
                className="rq-input"
                value={quantitiesText}
                onChange={e => this.setState({quantitiesText: e.target.value})}
                placeholder="e.g. 1:5, 2:10"
              />
            </div>

            <div className="rq-modal-two-col">
              <div className="rq-form-group">
                <label className="rq-field-label">
                  Policy Doc ID (optional)
                </label>
                <input
                  type="number"
                  min={1}
                  className="rq-input"
                  value={policyDocumentId}
                  onChange={e =>
                    this.setState({policyDocumentId: e.target.value})
                  }
                />
              </div>
              <div className="rq-form-group">
                <label className="rq-field-label">Vehicle ID (optional)</label>
                <input
                  type="number"
                  min={1}
                  className="rq-input"
                  value={vehicleId}
                  onChange={e => this.setState({vehicleId: e.target.value})}
                />
              </div>
            </div>

            <div className="rq-form-group">
              <label className="rq-field-label">
                Policy Question (with Doc ID)
              </label>
              <input
                type="text"
                className="rq-input"
                value={policyQuestion}
                onChange={e => this.setState({policyQuestion: e.target.value})}
              />
            </div>

            <div className="rq-modal-two-col">
              <div className="rq-form-group">
                <label className="rq-field-label">
                  Reviewer User ID (optional)
                </label>
                <input
                  type="number"
                  min={1}
                  className="rq-input"
                  value={reviewerId}
                  onChange={e => this.setState({reviewerId: e.target.value})}
                />
              </div>
              <div className="rq-form-group">
                <label className="rq-field-label">Review Timeout (hrs)</label>
                <input
                  type="number"
                  min={1}
                  max={168}
                  className="rq-input"
                  value={reviewTimeoutHours}
                  onChange={e =>
                    this.setState({reviewTimeoutHours: e.target.value})
                  }
                />
              </div>
            </div>

            <div className="rq-sup-actions">
              <button
                type="button"
                className="rq-btn-primary"
                disabled={running}
                onClick={() => this.runSupervisor(false)}
              >
                {running ? 'Running Agents...' : 'Run Read-Only Analysis'}
              </button>
              <button
                type="button"
                className="rq-btn-secondary"
                disabled={running}
                onClick={() => this.runSupervisor(true)}
              >
                Analyze & Prepare Approval
              </button>
            </div>
          </div>

          <div className="rq-card">
            <div className="rq-sup-result-head">
              <h3 className="rq-card-title">Recommendation Output</h3>
              {proposalResult && (
                <Link to="/approval-center" className="rq-btn-secondary">
                  Open Approval Center
                </Link>
              )}
            </div>

            {!analysisResult && !proposalResult ? (
              <p className="rq-muted-text">
                Run an analysis or prepare an approval proposal to inspect
                multi-agent recommendations here.
              </p>
            ) : (
              <pre className="rq-json-preview">
                {JSON.stringify(proposalResult || analysisResult, null, 2)}
              </pre>
            )}
          </div>
        </div>

        <div className="rq-card rq-sup-runs-card">
          <h3 className="rq-card-title">
            Recorded Agent Runs ({agentRuns.length})
          </h3>
          {agentRuns.length === 0 ? (
            <p className="rq-muted-text">No agent runs recorded yet.</p>
          ) : (
            <div className="rq-table-wrap">
              <table className="rq-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Agent</th>
                    <th>Workflow</th>
                    <th>Request</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {agentRuns.slice(0, 15).map(run => (
                    <tr key={run.id}>
                      <td>#{run.id}</td>
                      <td>{run.agent_name}</td>
                      <td>{run.workflow_id}</td>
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
      </>
    )
  }

  render() {
    const {apiStatus} = this.state

    return (
      <>
        <Header />
        <main className="rq-page-container">
          <div className="rq-hero-banner">
            <div>
              <h1 className="rq-hero-title">ResQNet AI Supervisor</h1>
              <p className="rq-hero-subtitle">
                Run multi-agent relief analysis or stage a formal proposal for
                human approval. No allocation executes automatically.
              </p>
            </div>
          </div>

          {apiStatus === apiStatusConstants.inProgress && (
            <LoadingView message="Loading AI Supervisor workbench..." />
          )}
          {apiStatus === apiStatusConstants.failure && (
            <FailureView onRetry={this.loadSupervisorData} />
          )}
          {apiStatus === apiStatusConstants.success && this.renderBody()}
        </main>
      </>
    )
  }
}

export default AiSupervisorSection
