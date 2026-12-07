import React from 'react'

const ResQNetContext = React.createContext({
  user: null,
  authStatus: 'INITIAL',
  notifications: [],
  unreadCount: 0,
  refreshUser: () => {},
  refreshNotifications: () => {},
  markNotificationRead: () => {},
  logout: () => {},
})

export default ResQNetContext
