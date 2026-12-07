import {Component} from 'react'
import Popup from 'reactjs-popup'
import {BsBoxSeam, BsPlusLg} from 'react-icons/bs'

import {apiFetch, apiStatusConstants} from '../../config/api'
import ResQNetContext from '../../context/ResQNetContext'
import Header from '../Header'
import FiltersGroup from '../FiltersGroup'
import SectionHeader from '../SectionHeader'
import LoadingView from '../LoadingView'
import FailureView from '../FailureView'

import './index.css'

const stockOptions = [
  {name: 'All Inventory', optionId: ''},
  {name: 'In Stock (> 0)', optionId: 'IN_STOCK'},
  {name: 'Out of Stock (0)', optionId: 'EMPTY'},
]

class AllResourcesSection extends Component {
  static contextType = ResQNetContext

  state = {
    resourcesList: [],
    inventoryList: [],
    apiStatus: apiStatusConstants.initial,
    activeStock: '',
    searchInput: '',
    newResource: {resource_name: '', category: '', unit: '', description: ''},
    newInventory: {
      organization_id: 1,
      resource_id: 1,
      available_quantity: 0,
      reserved_quantity: 0,
    },
    feedback: '',
    formError: '',
  }

  componentDidMount() {
    this.getResourcesAndInventory()
  }

  getResourcesAndInventory = async () => {
    this.setState({apiStatus: apiStatusConstants.inProgress})
    const [resRes, invRes] = await Promise.all([
      apiFetch('/resources/'),
      apiFetch('/inventory/'),
    ])
    if (!resRes.ok && !invRes.ok) {
      this.setState({apiStatus: apiStatusConstants.failure})
      return
    }
    this.setState({
      resourcesList: resRes.ok && Array.isArray(resRes.data) ? resRes.data : [],
      inventoryList: invRes.ok && Array.isArray(invRes.data) ? invRes.data : [],
      apiStatus: apiStatusConstants.success,
    })
  }

  createResource = async (event, close) => {
    event.preventDefault()
    const {newResource} = this.state
    const res = await apiFetch('/resources/', {
      method: 'POST',
      body: {
        resource_name: newResource.resource_name.trim(),
        category: newResource.category.trim(),
        unit: newResource.unit.trim(),
        description: newResource.description.trim() || null,
      },
    })
    if (!res.ok) {
      this.setState({formError: res.error})
      return
    }
    this.setState({
      feedback: `Resource "${res.data.resource_name}" created.`,
      formError: '',
      newResource: {resource_name: '', category: '', unit: '', description: ''},
    })
    close()
    this.getResourcesAndInventory()
  }

  createInventory = async (event, close) => {
    event.preventDefault()
    const {newInventory} = this.state
    const res = await apiFetch('/inventory/', {
      method: 'POST',
      body: {
        organization_id: Number(newInventory.organization_id),
        resource_id: Number(newInventory.resource_id),
        available_quantity: Number(newInventory.available_quantity),
        reserved_quantity: 0,
      },
    })
    if (!res.ok) {
      this.setState({formError: res.error})
      return
    }
    this.setState({
      feedback: `Inventory #${res.data.id} created.`,
      formError: '',
    })
    close()
    this.getResourcesAndInventory()
  }

  updateInventory = async (inventoryId, available, reserved, close) => {
    const res = await apiFetch(`/inventory/${inventoryId}`, {
      method: 'PUT',
      body: {
        available_quantity: Number(available),
        reserved_quantity: Number(reserved),
      },
    })
    if (!res.ok) {
      this.setState({formError: res.error})
      return
    }
    this.setState({
      feedback: `Inventory #${inventoryId} updated.`,
      formError: '',
    })
    close()
    this.getResourcesAndInventory()
  }

  clearFilters = () => {
    this.setState({searchInput: '', activeStock: ''})
  }

  renderMain = () => {
    const {
      resourcesList,
      inventoryList,
      searchInput,
      activeStock,
      newResource,
      newInventory,
      feedback,
      formError,
    } = this.state
    const user = this.context && this.context.user
    const isAdmin = String((user && user.role) || '').toUpperCase() === 'ADMIN'

    const resourceById = Object.fromEntries(
      resourcesList.map(r => [r.id, r]),
    )

    const query = searchInput.trim().toLowerCase()
    const filteredInv = inventoryList.filter(inv => {
      if (activeStock === 'IN_STOCK' && Number(inv.available_quantity) <= 0) {
        return false
      }
      if (activeStock === 'EMPTY' && Number(inv.available_quantity) > 0) {
        return false
      }
      if (query) {
        const resObj = resourceById[inv.resource_id] || {}
        const text = `${inv.id} ${resObj.resource_name || ''} ${resObj.category || ''}`.toLowerCase()
        if (!text.includes(query)) return false
      }
      return true
    })

    return (
      <div className="rq-section-main">
        <SectionHeader
          title="Inventory & Resource Catalog"
          count={filteredInv.length}
          rightAction={
            isAdmin ? (
              <div className="rq-resource-actions">
                <Popup
                  modal
                  trigger={
                    <button type="button" className="rq-btn-secondary">
                      <BsPlusLg /> Resource Type
                    </button>
                  }
                >
                  {close => (
                    <div className="rq-modal-body">
                      <div className="rq-modal-header">
                        <h3>Create Resource Type</h3>
                        <button
                          type="button"
                          className="rq-btn-secondary"
                          onClick={close}
                        >
                          Close
                        </button>
                      </div>
                      {formError && (
                        <div className="rq-alert-error">{formError}</div>
                      )}
                      <form onSubmit={e => this.createResource(e, close)}>
                        <div className="rq-form-group">
                          <label className="rq-field-label">Resource Name</label>
                          <input
                            required
                            className="rq-input"
                            value={newResource.resource_name}
                            onChange={e =>
                              this.setState(p => ({
                                newResource: {
                                  ...p.newResource,
                                  resource_name: e.target.value,
                                },
                              }))
                            }
                          />
                        </div>
                        <div className="rq-modal-two-col">
                          <div className="rq-form-group">
                            <label className="rq-field-label">Category</label>
                            <input
                              required
                              className="rq-input"
                              value={newResource.category}
                              onChange={e =>
                                this.setState(p => ({
                                  newResource: {
                                    ...p.newResource,
                                    category: e.target.value,
                                  },
                                }))
                              }
                            />
                          </div>
                          <div className="rq-form-group">
                            <label className="rq-field-label">Unit</label>
                            <input
                              required
                              className="rq-input"
                              value={newResource.unit}
                              onChange={e =>
                                this.setState(p => ({
                                  newResource: {
                                    ...p.newResource,
                                    unit: e.target.value,
                                  },
                                }))
                              }
                              placeholder="kits, litres, packets"
                            />
                          </div>
                        </div>
                        <div className="rq-form-group">
                          <label className="rq-field-label">Description</label>
                          <textarea
                            rows={2}
                            className="rq-textarea"
                            value={newResource.description}
                            onChange={e =>
                              this.setState(p => ({
                                newResource: {
                                  ...p.newResource,
                                  description: e.target.value,
                                },
                              }))
                            }
                          />
                        </div>
                        <button type="submit" className="rq-btn-primary">
                          Create Resource
                        </button>
                      </form>
                    </div>
                  )}
                </Popup>

                <Popup
                  modal
                  trigger={
                    <button type="button" className="rq-btn-primary">
                      <BsPlusLg /> Add Inventory
                    </button>
                  }
                >
                  {close => (
                    <div className="rq-modal-body">
                      <div className="rq-modal-header">
                        <h3>Create Inventory Record</h3>
                        <button
                          type="button"
                          className="rq-btn-secondary"
                          onClick={close}
                        >
                          Close
                        </button>
                      </div>
                      {formError && (
                        <div className="rq-alert-error">{formError}</div>
                      )}
                      <form onSubmit={e => this.createInventory(e, close)}>
                        <div className="rq-modal-two-col">
                          <div className="rq-form-group">
                            <label className="rq-field-label">
                              Organization ID
                            </label>
                            <input
                              type="number"
                              min={1}
                              required
                              className="rq-input"
                              value={newInventory.organization_id}
                              onChange={e =>
                                this.setState(p => ({
                                  newInventory: {
                                    ...p.newInventory,
                                    organization_id: e.target.value,
                                  },
                                }))
                              }
                            />
                          </div>
                          <div className="rq-form-group">
                            <label className="rq-field-label">Resource ID</label>
                            <input
                              type="number"
                              min={1}
                              required
                              className="rq-input"
                              value={newInventory.resource_id}
                              onChange={e =>
                                this.setState(p => ({
                                  newInventory: {
                                    ...p.newInventory,
                                    resource_id: e.target.value,
                                  },
                                }))
                              }
                            />
                          </div>
                        </div>
                        <div className="rq-form-group">
                          <label className="rq-field-label">
                            Initial Available Quantity
                          </label>
                          <input
                            type="number"
                            min={0}
                            required
                            className="rq-input"
                            value={newInventory.available_quantity}
                            onChange={e =>
                              this.setState(p => ({
                                newInventory: {
                                  ...p.newInventory,
                                  available_quantity: e.target.value,
                                },
                              }))
                            }
                          />
                        </div>
                        <button type="submit" className="rq-btn-primary">
                          Create Inventory
                        </button>
                      </form>
                    </div>
                  )}
                </Popup>
              </div>
            ) : null
          }
        />

        {feedback && <div className="rq-alert-success">{feedback}</div>}

        {filteredInv.length === 0 ? (
          <div className="rq-empty-state">
            <h3>No Inventory Records</h3>
            <p>No inventory entries match the active filters.</p>
          </div>
        ) : (
          <ul className="rq-cards-grid">
            {filteredInv.map(inv => {
              const resObj = resourceById[inv.resource_id]
              return (
                <li key={inv.id} className="rq-entity-card">
                  <div className="rq-entity-card-top">
                    <span className="rq-entity-id">
                      Inventory #{inv.id} · Org #{inv.organization_id}
                    </span>
                    <span
                      className={`rq-badge ${
                        inv.available_quantity > 0
                          ? 'rq-badge-available'
                          : 'rq-badge-full'
                      }`}
                    >
                      {inv.available_quantity > 0 ? 'IN STOCK' : 'DEPLETED'}
                    </span>
                  </div>
                  <h4 className="rq-entity-title">
                    <BsBoxSeam />{' '}
                    {(resObj && resObj.resource_name) ||
                      `Resource #${inv.resource_id}`}
                  </h4>
                  <div className="rq-entity-meta">
                    <span>
                      Available: <strong>{inv.available_quantity}</strong>{' '}
                      {(resObj && resObj.unit) || 'units'}
                    </span>
                    <span>Reserved: {inv.reserved_quantity}</span>
                  </div>
                  {isAdmin && (
                    <Popup
                      modal
                      trigger={
                        <button type="button" className="rq-btn-secondary">
                          Adjust Stock
                        </button>
                      }
                    >
                      {close => (
                        <div className="rq-modal-body">
                          <div className="rq-modal-header">
                            <h3>Update Inventory #{inv.id}</h3>
                            <button
                              type="button"
                              className="rq-btn-secondary"
                              onClick={close}
                            >
                              Close
                            </button>
                          </div>
                          <form
                            onSubmit={e => {
                              e.preventDefault()
                              this.updateInventory(
                                inv.id,
                                e.target.available.value,
                                e.target.reserved.value,
                                close,
                              )
                            }}
                          >
                            <div className="rq-modal-two-col">
                              <div className="rq-form-group">
                                <label className="rq-field-label">
                                  Available
                                </label>
                                <input
                                  name="available"
                                  type="number"
                                  min={0}
                                  defaultValue={inv.available_quantity}
                                  className="rq-input"
                                />
                              </div>
                              <div className="rq-form-group">
                                <label className="rq-field-label">
                                  Reserved
                                </label>
                                <input
                                  name="reserved"
                                  type="number"
                                  min={0}
                                  defaultValue={inv.reserved_quantity}
                                  className="rq-input"
                                />
                              </div>
                            </div>
                            <button type="submit" className="rq-btn-primary">
                              Save Stock
                            </button>
                          </form>
                        </div>
                      )}
                    </Popup>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        <div className="rq-card rq-catalog-table-card">
          <h3 className="rq-card-title">
            Registered Resource Types ({resourcesList.length})
          </h3>
          {resourcesList.length === 0 ? (
            <p className="rq-muted-text">No resource types defined.</p>
          ) : (
            <div className="rq-table-wrap">
              <table className="rq-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Category</th>
                    <th>Unit</th>
                  </tr>
                </thead>
                <tbody>
                  {resourcesList.map(r => (
                    <tr key={r.id}>
                      <td>#{r.id}</td>
                      <td>{r.resource_name}</td>
                      <td>{r.category}</td>
                      <td>{r.unit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    )
  }

  render() {
    const {apiStatus, searchInput, activeStock} = this.state
    const filterGroups = [
      {
        id: 'stock',
        title: 'Stock Availability',
        options: stockOptions,
        activeValue: activeStock,
        onChange: id => this.setState({activeStock: id}),
      },
    ]

    return (
      <>
        <Header />
        <main className="rq-page-container">
          <div className="rq-hero-banner">
            <div>
              <h1 className="rq-hero-title">Resource & Inventory Management</h1>
              <p className="rq-hero-subtitle">
                Track supply types, available quantities, and reserved stock
                across organizations.
              </p>
            </div>
          </div>
          <div className="rq-split-section">
            <FiltersGroup
              searchInput={searchInput}
              searchPlaceholder="Search resource or category"
              changeSearchInput={val => this.setState({searchInput: val})}
              filterGroups={filterGroups}
              clearFilters={this.clearFilters}
            />
            {apiStatus === apiStatusConstants.inProgress && (
              <LoadingView message="Loading resources & inventory..." />
            )}
            {apiStatus === apiStatusConstants.failure && (
              <FailureView onRetry={this.getResourcesAndInventory} />
            )}
            {apiStatus === apiStatusConstants.success && this.renderMain()}
          </div>
        </main>
      </>
    )
  }
}

export default AllResourcesSection
