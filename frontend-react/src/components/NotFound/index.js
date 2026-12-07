import {Link} from 'react-router-dom'
import './index.css'

const NotFound = () => (
  <div className="rq-not-found-container">
    <h1 className="rq-not-found-code">404</h1>
    <h2 className="rq-not-found-title">Page Not Found</h2>
    <p className="rq-not-found-desc">
      The ResQNet view you requested does not exist or has moved.
    </p>
    <Link to="/" className="rq-btn-primary">
      Return to Dashboard
    </Link>
  </div>
)

export default NotFound
