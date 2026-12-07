import {Component} from 'react'
import {MapContainer, TileLayer, CircleMarker, Popup} from 'react-leaflet'

import {apiFetch, apiStatusConstants} from '../../config/api'
import ResQNetContext from '../../context/ResQNetContext'
import Header from '../Header'
import LoadingView from '../LoadingView'
import FailureView from '../FailureView'

import './index.css'

const hasGps = item =>
  item.latitude !== null &&
  item.latitude !== undefined &&
  item.longitude !== null &&
  item.longitude !== undefined

class DisasterReliefMap extends Component {
  static contextType = ResQNetContext

  state = {
    apiStatus: apiStatusConstants.initial,
    disasters: [],
    shelters: [],
    requests: [],
    showDisasters: true,
    showShelters: true,
    showRequests: true,
  }

  componentDidMount() {
    this.loadMapLayers()
  }

  loadMapLayers = async () => {
    this.setState({apiStatus: apiStatusConstants.inProgress})
    const user = this.context && this.context.user
    const role = String((user && user.role) || '').toUpperCase()
    const isStaff = role === 'ADMIN' || role === 'RELIEF_COORDINATOR'

    const [disRes, sheRes, reqRes] = await Promise.all([
      apiFetch('/disasters/'),
      apiFetch('/shelters/'),
      isStaff ? apiFetch('/relief-requests/') : Promise.resolve({ok: true, data: []}),
    ])

    if (!disRes.ok && !sheRes.ok) {
      this.setState({apiStatus: apiStatusConstants.failure})
      return
    }

    this.setState({
      disasters: disRes.ok && Array.isArray(disRes.data) ? disRes.data : [],
      shelters: sheRes.ok && Array.isArray(sheRes.data) ? sheRes.data : [],
      requests: reqRes.ok && Array.isArray(reqRes.data) ? reqRes.data : [],
      apiStatus: apiStatusConstants.success,
    })
  }

  renderMap = () => {
    const {
      disasters,
      shelters,
      requests,
      showDisasters,
      showShelters,
      showRequests,
    } = this.state

    const user = this.context && this.context.user
    const role = String((user && user.role) || '').toUpperCase()
    const isStaff = role === 'ADMIN' || role === 'RELIEF_COORDINATOR'

    const visibleDisasters = showDisasters ? disasters.filter(hasGps) : []
    const visibleShelters = showShelters ? shelters.filter(hasGps) : []
    const visibleRequests =
      showRequests && isStaff ? requests.filter(hasGps) : []

    const allPoints = [
      ...visibleDisasters,
      ...visibleShelters,
      ...visibleRequests,
    ]

    const center =
      allPoints.length > 0
        ? [
            allPoints.reduce((sum, p) => sum + p.latitude, 0) / allPoints.length,
            allPoints.reduce((sum, p) => sum + p.longitude, 0) /
              allPoints.length,
          ]
        : [20.5937, 78.9629]

    const zoom = allPoints.length > 0 ? 7 : 5

    return (
      <>
        <div className="rq-map-toolbar rq-card">
          <div className="rq-map-toggles">
            <label className="rq-map-toggle">
              <input
                type="checkbox"
                checked={showDisasters}
                onChange={e =>
                  this.setState({showDisasters: e.target.checked})
                }
              />
              <span className="rq-legend-dot rq-dot-red" />
              Disasters ({disasters.filter(hasGps).length})
            </label>

            <label className="rq-map-toggle">
              <input
                type="checkbox"
                checked={showShelters}
                onChange={e => this.setState({showShelters: e.target.checked})}
              />
              <span className="rq-legend-dot rq-dot-green" />
              Shelters ({shelters.filter(hasGps).length})
            </label>

            {isStaff && (
              <label className="rq-map-toggle">
                <input
                  type="checkbox"
                  checked={showRequests}
                  onChange={e =>
                    this.setState({showRequests: e.target.checked})
                  }
                />
                <span className="rq-legend-dot rq-dot-blue" />
                Relief Requests ({requests.filter(hasGps).length})
              </label>
            )}
          </div>

          <button
            type="button"
            className="rq-btn-secondary"
            onClick={this.loadMapLayers}
          >
            Refresh Coordinates
          </button>
        </div>

        <div className="rq-map-frame">
          <MapContainer
            center={center}
            zoom={zoom}
            style={{height: '520px', width: '100%', borderRadius: '14px'}}
          >
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {visibleDisasters.map(d => (
              <CircleMarker
                key={`dis-${d.id}`}
                center={[d.latitude, d.longitude]}
                radius={11}
                pathOptions={{
                  color: '#b91c1c',
                  fillColor: '#ef4444',
                  fillOpacity: 0.75,
                }}
              >
                <Popup>
                  <strong>
                    Disaster #{d.id}: {d.event_name}
                  </strong>
                  <br />
                  Severity: {d.severity} · Status: {d.status}
                  <br />
                  {d.affected_location}
                </Popup>
              </CircleMarker>
            ))}

            {visibleShelters.map(s => (
              <CircleMarker
                key={`she-${s.id}`}
                center={[s.latitude, s.longitude]}
                radius={9}
                pathOptions={{
                  color: '#15803d',
                  fillColor: '#22c55e',
                  fillOpacity: 0.8,
                }}
              >
                <Popup>
                  <strong>
                    Shelter #{s.id}: {s.name}
                  </strong>
                  <br />
                  Occupancy: {s.current_occupancy} / {s.total_capacity}
                  <br />
                  Status: {s.status}
                </Popup>
              </CircleMarker>
            ))}

            {visibleRequests.map(r => (
              <CircleMarker
                key={`req-${r.id}`}
                center={[r.latitude, r.longitude]}
                radius={8}
                pathOptions={{
                  color: '#1d4ed8',
                  fillColor: '#3b82f6',
                  fillOpacity: 0.8,
                }}
              >
                <Popup>
                  <strong>Relief Request #{r.id}</strong>
                  <br />
                  Priority: {r.priority} · Status: {r.status}
                  <br />
                  {r.location} ({r.people_count} people)
                </Popup>
              </CircleMarker>
            ))}
          </MapContainer>
        </div>

        {allPoints.length === 0 && (
          <p className="rq-map-note">
            No verified GPS coordinates are available for the selected layers.
          </p>
        )}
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
              <h1 className="rq-hero-title">Disaster Relief GIS Map</h1>
              <p className="rq-hero-subtitle">
                Only verified GPS coordinates stored by FastAPI are plotted.
              </p>
            </div>
          </div>

          {apiStatus === apiStatusConstants.inProgress && (
            <LoadingView message="Loading verified GPS layers..." />
          )}
          {apiStatus === apiStatusConstants.failure && (
            <FailureView onRetry={this.loadMapLayers} />
          )}
          {apiStatus === apiStatusConstants.success && this.renderMap()}
        </main>
      </>
    )
  }
}

export default DisasterReliefMap
