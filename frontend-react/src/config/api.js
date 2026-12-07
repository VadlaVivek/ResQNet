import Cookies from 'js-cookie'

export const API_BASE_URL = (
  process.env.REACT_APP_API_BASE_URL || ''
).replace(/\/$/, '')

export const apiStatusConstants = {
  initial: 'INITIAL',
  success: 'SUCCESS',
  failure: 'FAILURE',
  inProgress: 'IN_PROGRESS',
}

export function extractApiError(data, fallbackStatus) {
  const detail = data && data.detail
  if (typeof detail === 'string') {
    return detail
  }
  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map(err => {
        const field =
          Array.isArray(err.loc) && err.loc.length > 0
            ? err.loc[err.loc.length - 1]
            : 'Field'
        return `${field}: ${err.msg}`
      })
      .join(', ')
  }
  if (data && typeof data.message === 'string') {
    return data.message
  }
  return fallbackStatus
    ? `Request failed (HTTP ${fallbackStatus}).`
    : 'Unable to reach ResQNet backend.'
}

export async function apiFetch(
  path,
  {method = 'GET', body, formData, skipAuth = false} = {},
) {
  const headers = {
    Accept: 'application/json',
  }

  if (!skipAuth) {
    const jwtToken = Cookies.get('jwt_token')
    if (!jwtToken) {
      return {ok: false, status: 401, data: null, error: 'Please sign in first.'}
    }
    headers.Authorization = `Bearer ${jwtToken}`
  }

  const options = {method, headers}

  if (formData) {
    options.body = formData
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    options.body = JSON.stringify(body)
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, options)
    let data = null
    const text = await response.text()
    if (text) {
      try {
        data = JSON.parse(text)
      } catch (e) {
        data = null
      }
    }

    if (response.status === 401 && !skipAuth) {
      Cookies.remove('jwt_token')
      window.dispatchEvent(new Event('resqnet:unauthorized'))
      return {
        ok: false,
        status: 401,
        data,
        error: 'Session expired. Please sign in again.',
      }
    }

    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        data,
        error: extractApiError(data, response.status),
      }
    }

    return {ok: true, status: response.status, data, error: null}
  } catch (err) {
    return {
      ok: false,
      status: 0,
      data: null,
      error: 'Cannot connect to the ResQNet backend. Ensure FastAPI is running.',
    }
  }
}
