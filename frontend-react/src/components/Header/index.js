import {Component} from 'react'
import {Link, withRouter} from 'react-router-dom'
import Popup from 'reactjs-popup'
import {
  BsBell,
  BsShieldCheck,
  BsBoxArrowRight,
  BsCheck2All,
} from 'react-icons/bs'

import ResQNetContext from '../../context/ResQNetContext'
import './index.css'

const getNavLinks = role => {
  const normalized = String(role || '').toUpperCase()
  const links = [{label: 'Dashboard', path: '/'}]

  if (['CITIZEN', 'ADMIN', 'RELIEF_COORDINATOR'].includes(normalized)) {
    links.push({label: 'Relief Map', path: '/relief-map'})
  }
  if (normalized === 'CITIZEN') {
    links.push(
      {label: 'My Requests', path: '/relief-requests-center'},
      {label: 'Shelters', path: '/shelter-center'},
    )
  } else if (normalized === 'VOLUNTEER') {
    links.push({label: 'Volunteer Profile', path: '/volunteer-center'})
  } else if (normalized === 'SHELTER_MANAGER') {
    links.push({label: 'Shelters', path: '/shelter-center'})
  } else if (['ADMIN', 'RELIEF_COORDINATOR'].includes(normalized)) {
    links.push(
      {label: 'Requests', path: '/relief-requests-center'},
      {label: 'Shelters', path: '/shelter-center'},
      {label: 'Volunteers', path: '/volunteer-center'},
      {label: 'Resources', path: '/resource-center'},
      {label: 'Allocations', path: '/allocation-center'},
      {label: 'Approvals', path: '/approval-center'},
      {label: 'AI Supervisor', path: '/ai-supervisor'},
      {label: 'Docs & RAG', path: '/documents-rag'},
    )
  }
  if (normalized === 'ADMIN') {
    links.push({label: 'Admin', path: '/administration'})
  }
  return links
}

class Header extends Component {
  render() {
    const {location, history} = this.props

    return (
      <ResQNetContext.Consumer>
        {value => {
          const {
            user,
            notifications,
            unreadCount,
            markNotificationRead,
            refreshNotifications,
            logout,
          } = value
          const links = getNavLinks(user && user.role)

          const onClickLogout = () => {
            logout()
            history.replace('/login')
          }

          return (
            <header className="rq-navbar">
              <div className="rq-navbar-inner">
                <div className="rq-navbar-top">
                  <Link to="/" className="rq-brand-link">
                    <div className="rq-brand-icon">
                      <BsShieldCheck />
                    </div>
                    <div>
                      <span className="rq-brand-name">
                        ResQ<span>Net</span>
                      </span>
                      <span className="rq-brand-sub">Disaster Relief AI</span>
                    </div>
                  </Link>

                  <div className="rq-navbar-right">
                    {user && (
                      <div className="rq-user-chip">
                        <span className="rq-user-name">{user.full_name}</span>
                        <span className="rq-role-pill">
                          {String(user.role || '').replace('_', ' ')}
                        </span>
                      </div>
                    )}

                    <Popup
                      modal
                      trigger={
                        <button
                          type="button"
                          className="rq-icon-btn"
                          title="Notifications"
                          onClick={refreshNotifications}
                        >
                          <BsBell />
                          {unreadCount > 0 && (
                            <span className="rq-notif-badge">
                              {unreadCount}
                            </span>
                          )}
                        </button>
                      }
                    >
                      {close => (
                        <div className="rq-notif-modal">
                          <div className="rq-notif-modal-header">
                            <h3>Notifications ({unreadCount} unread)</h3>
                            <button
                              type="button"
                              className="rq-btn-secondary"
                              onClick={close}
                            >
                              Close
                            </button>
                          </div>
                          <div className="rq-notif-list">
                            {notifications.length === 0 ? (
                              <p className="rq-notif-empty">
                                You have no notifications.
                              </p>
                            ) : (
                              notifications.map(item => (
                                <div
                                  key={item.id}
                                  className={`rq-notif-item ${
                                    item.is_read ? '' : 'rq-notif-unread'
                                  }`}
                                >
                                  <div className="rq-notif-item-head">
                                    <strong>{item.title}</strong>
                                    {!item.is_read && (
                                      <button
                                        type="button"
                                        className="rq-mark-read-btn"
                                        onClick={() =>
                                          markNotificationRead(item.id)
                                        }
                                      >
                                        <BsCheck2All /> Mark read
                                      </button>
                                    )}
                                  </div>
                                  <p className="rq-notif-msg">{item.message}</p>
                                  <span className="rq-notif-meta">
                                    {item.created_at
                                      ? new Date(
                                          item.created_at,
                                        ).toLocaleString()
                                      : ''}{' '}
                                    · Email: {item.email_status || 'NOT_REQUIRED'}
                                  </span>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      )}
                    </Popup>

                    <button
                      type="button"
                      className="rq-logout-btn"
                      onClick={onClickLogout}
                    >
                      <BsBoxArrowRight />
                      <span>Logout</span>
                    </button>
                  </div>
                </div>

                <nav className="rq-nav-links-row">
                  {links.map(link => {
                    const isActive = location.pathname === link.path
                    return (
                      <Link
                        key={link.path}
                        to={link.path}
                        className={`rq-nav-link ${
                          isActive ? 'rq-nav-link-active' : ''
                        }`}
                      >
                        {link.label}
                      </Link>
                    )
                  })}
                </nav>
              </div>
            </header>
          )
        }}
      </ResQNetContext.Consumer>
    )
  }
}

export default withRouter(Header)
