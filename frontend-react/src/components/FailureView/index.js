import {FiAlertTriangle, FiRefreshCw} from 'react-icons/fi'
import './index.css'

const FailureView = ({
  title = 'Oops! Something Went Wrong',
  description = 'We are having trouble loading data from the ResQNet API.',
  onRetry,
}) => (
  <div className="rq-failure-view-container">
    <div className="rq-failure-icon-wrap">
      <FiAlertTriangle className="rq-failure-icon" />
    </div>
    <h2 className="rq-failure-heading">{title}</h2>
    <p className="rq-failure-description">{description}</p>
    {onRetry && (
      <button type="button" className="rq-btn-primary" onClick={onRetry}>
        <FiRefreshCw /> Retry
      </button>
    )}
  </div>
)

export default FailureView
