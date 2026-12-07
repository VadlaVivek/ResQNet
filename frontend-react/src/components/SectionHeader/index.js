import {BsFilterRight} from 'react-icons/bs'
import './index.css'

const SectionHeader = ({
  title,
  count,
  sortbyOptions = [],
  activeOptionId,
  changeSortby,
  rightAction,
}) => (
  <div className="rq-section-header">
    <div className="rq-section-title-group">
      <h2 className="rq-section-heading">{title}</h2>
      {count !== undefined && (
        <span className="rq-section-count">{count}</span>
      )}
    </div>

    <div className="rq-section-actions">
      {sortbyOptions.length > 0 && (
        <div className="rq-sort-by-container">
          <BsFilterRight className="rq-sort-by-icon" />
          <p className="rq-sort-by-label">Sort by</p>
          <select
            className="rq-sort-by-select"
            value={activeOptionId}
            onChange={e => changeSortby(e.target.value)}
          >
            {sortbyOptions.map(option => (
              <option key={option.optionId} value={option.optionId}>
                {option.displayText}
              </option>
            ))}
          </select>
        </div>
      )}
      {rightAction}
    </div>
  </div>
)

export default SectionHeader
