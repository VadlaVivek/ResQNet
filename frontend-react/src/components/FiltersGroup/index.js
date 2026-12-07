import {BsSearch} from 'react-icons/bs'
import './index.css'

const FiltersGroup = ({
  searchInput,
  searchPlaceholder = 'Search...',
  changeSearchInput,
  enterSearchInput,
  filterGroups = [],
  clearFilters,
}) => {
  const onEnterSearchInput = event => {
    if (event.key === 'Enter' && enterSearchInput) {
      enterSearchInput()
    }
  }

  return (
    <div className="rq-filters-group-container">
      <div className="rq-search-input-container">
        <input
          value={searchInput}
          type="search"
          className="rq-search-input"
          placeholder={searchPlaceholder}
          onChange={e => changeSearchInput(e.target.value)}
          onKeyDown={onEnterSearchInput}
        />
        <BsSearch className="rq-search-icon" />
      </div>

      {filterGroups.map(group => (
        <div key={group.id} className="rq-filter-section">
          <h3 className="rq-filter-heading">{group.title}</h3>
          <ul className="rq-filter-list">
            {group.options.map(option => {
              const isActive = option.optionId === group.activeValue
              return (
                <li
                  key={option.optionId}
                  className="rq-filter-item"
                  onClick={() => group.onChange(option.optionId)}
                >
                  <button
                    type="button"
                    className={`rq-filter-btn ${
                      isActive ? 'rq-active-filter' : ''
                    }`}
                  >
                    {option.name}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ))}

      <button
        type="button"
        className="rq-clear-filters-btn"
        onClick={clearFilters}
      >
        Clear Filters
      </button>
    </div>
  )
}

export default FiltersGroup
