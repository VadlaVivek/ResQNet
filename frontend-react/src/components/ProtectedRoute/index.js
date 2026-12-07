import {Redirect, Route} from 'react-router-dom'
import Cookies from 'js-cookie'
import ResQNetContext from '../../context/ResQNetContext'
import LoadingView from '../LoadingView'

const ProtectedRoute = ({allowedRoles, component: RouteComponent, ...rest}) => {
  const token = Cookies.get('jwt_token')

  if (token === undefined) {
    return <Redirect to="/login" />
  }

  return (
    <ResQNetContext.Consumer>
      {value => {
        const {user, authStatus} = value
        if (authStatus === 'IN_PROGRESS' || authStatus === 'INITIAL') {
          return <LoadingView message="Verifying ResQNet session..." />
        }
        if (!user) {
          return <Redirect to="/login" />
        }
        const role = String(user.role || '').toUpperCase()
        if (
          allowedRoles &&
          !allowedRoles.map(r => r.toUpperCase()).includes(role)
        ) {
          return <Redirect to="/" />
        }
        return <Route {...rest} component={RouteComponent} />
      }}
    </ResQNetContext.Consumer>
  )
}

export default ProtectedRoute
