import './index.css'

const LoadingView = ({message = 'Loading ResQNet data...'}) => (
  <div className="rq-loader-container" data-testid="loader">
    <div className="rq-three-dots">
      <span className="rq-dot" />
      <span className="rq-dot" />
      <span className="rq-dot" />
    </div>
    <p className="rq-loader-text">{message}</p>
  </div>
)

export default LoadingView
