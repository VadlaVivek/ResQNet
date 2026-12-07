import {Component} from 'react'
import {Route, Switch, Redirect} from 'react-router-dom'
import Cookies from 'js-cookie'

import {apiFetch, apiStatusConstants} from './config/api'
import ResQNetContext from './context/ResQNetContext'
import ProtectedRoute from './components/ProtectedRoute'
import LoginForm from './components/LoginForm'
import Home from './components/Home'
import DisasterReliefMap from './components/DisasterReliefMap'
import AllRequestsSection from './components/AllRequestsSection'
import AllSheltersSection from './components/AllSheltersSection'
import AllVolunteersSection from './components/AllVolunteersSection'
import AllResourcesSection from './components/AllResourcesSection'
import AllAllocationsSection from './components/AllAllocationsSection'
import AllApprovalsSection from './components/AllApprovalsSection'
import AiSupervisorSection from './components/AiSupervisorSection'
import DocumentsRagSection from './components/DocumentsRagSection'
import AdminSection from './components/AdminSection'
import NotFound from './components/NotFound'

class App extends Component {
  state = {
    user: null,
    authStatus: apiStatusConstants.initial,
    notifications: [],
  }

  componentDidMount() {
    window.addEventListener('resqnet:unauthorized', this.handleUnauthorized)
    if (Cookies.get('jwt_token')) {
      this.refreshUser()
    } else {
      this.setState({authStatus: apiStatusConstants.success})
    }
  }

  componentWillUnmount() {
    window.removeEventListener('resqnet:unauthorized', this.handleUnauthorized)
  }

  handleUnauthorized = () => {
    this.setState({
      user: null,
      notifications: [],
      authStatus: apiStatusConstants.success,
    })
  }

  refreshUser = async () => {
    const token = Cookies.get('jwt_token')
    if (!token) {
      this.setState({
        user: null,
        notifications: [],
        authStatus: apiStatusConstants.success,
      })
      return
    }

    this.setState({authStatus: apiStatusConstants.inProgress})
    const res = await apiFetch('/users/me')
    if (!res.ok) {
      Cookies.remove('jwt_token')
      this.setState({
        user: null,
        notifications: [],
        authStatus: apiStatusConstants.failure,
      })
      return
    }

    this.setState({
      user: res.data,
      authStatus: apiStatusConstants.success,
    })
    this.refreshNotifications()
  }

  refreshNotifications = async () => {
    if (!Cookies.get('jwt_token')) return
    const res = await apiFetch('/notifications/me')
    if (res.ok && Array.isArray(res.data)) {
      this.setState({notifications: res.data})
    }
  }

  markNotificationRead = async notificationId => {
    const res = await apiFetch(`/notifications/${notificationId}/read`, {
      method: 'PATCH',
    })
    if (res.ok) {
      this.setState(prev => ({
        notifications: prev.notifications.map(item =>
          item.id === notificationId ? {...item, is_read: true} : item,
        ),
      }))
    }
  }

  logout = () => {
    Cookies.remove('jwt_token')
    this.setState({
      user: null,
      notifications: [],
      authStatus: apiStatusConstants.success,
    })
  }

  render() {
    const {user, authStatus, notifications} = this.state
    const unreadCount = notifications.filter(item => !item.is_read).length

    return (
      <ResQNetContext.Provider
        value={{
          user,
          authStatus,
          notifications,
          unreadCount,
          refreshUser: this.refreshUser,
          refreshNotifications: this.refreshNotifications,
          markNotificationRead: this.markNotificationRead,
          logout: this.logout,
        }}
      >
        <Switch>
          <Route exact path="/login" component={LoginForm} />
          <ProtectedRoute exact path="/" component={Home} />
          <ProtectedRoute
            exact
            path="/relief-map"
            allowedRoles={['CITIZEN', 'RELIEF_COORDINATOR', 'ADMIN']}
            component={DisasterReliefMap}
          />
          <ProtectedRoute
            exact
            path="/relief-requests-center"
            allowedRoles={['CITIZEN', 'RELIEF_COORDINATOR', 'ADMIN']}
            component={AllRequestsSection}
          />
          <ProtectedRoute
            exact
            path="/shelter-center"
            allowedRoles={[
              'CITIZEN',
              'SHELTER_MANAGER',
              'RELIEF_COORDINATOR',
              'ADMIN',
            ]}
            component={AllSheltersSection}
          />
          <ProtectedRoute
            exact
            path="/volunteer-center"
            allowedRoles={['VOLUNTEER', 'RELIEF_COORDINATOR', 'ADMIN']}
            component={AllVolunteersSection}
          />
          <ProtectedRoute
            exact
            path="/resource-center"
            allowedRoles={['RELIEF_COORDINATOR', 'ADMIN']}
            component={AllResourcesSection}
          />
          <ProtectedRoute
            exact
            path="/allocation-center"
            allowedRoles={['RELIEF_COORDINATOR', 'ADMIN']}
            component={AllAllocationsSection}
          />
          <ProtectedRoute
            exact
            path="/approval-center"
            allowedRoles={['RELIEF_COORDINATOR', 'ADMIN']}
            component={AllApprovalsSection}
          />
          <ProtectedRoute
            exact
            path="/ai-supervisor"
            allowedRoles={['RELIEF_COORDINATOR', 'ADMIN']}
            component={AiSupervisorSection}
          />
          <ProtectedRoute
            exact
            path="/documents-rag"
            allowedRoles={['RELIEF_COORDINATOR', 'ADMIN']}
            component={DocumentsRagSection}
          />
          <ProtectedRoute
            exact
            path="/administration"
            allowedRoles={['ADMIN']}
            component={AdminSection}
          />
          <Route exact path="/not-found" component={NotFound} />
          <Redirect to="/not-found" />
        </Switch>
      </ResQNetContext.Provider>
    )
  }
}

export default App
