import { getDemoSession } from './data/demoAccount'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '')

export async function apiRequest(path, { method = 'GET', body, authenticated = true } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (authenticated) {
    const session = getDemoSession()
    if (!session?.accessToken) throw new Error('Your session has expired. Please sign in again.')
    headers.Authorization = `Bearer ${session.accessToken}`
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Error('Unable to connect to the AquaShield API. Check the backend URL and try again.')
  }

  const data = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) {
    const detail = data?.detail
    const message = Array.isArray(detail)
      ? detail.map((entry) => entry.msg).join(' ')
      : detail || `Request failed (${response.status}).`
    if (response.status === 401 && authenticated) {
      throw new Error('Your session has expired. Please sign in again.')
    }
    throw new Error(message)
  }
  return data
}

export const register = (values) => apiRequest('/api/auth/register', {
  method: 'POST',
  body: values,
  authenticated: false,
})

export const login = (values) => apiRequest('/api/auth/login', {
  method: 'POST',
  body: values,
  authenticated: false,
})

export const getSensors = (search = '') => apiRequest(`/api/sensors${search ? `?search=${encodeURIComponent(search)}` : ''}`)
export const getSensor = (id) => apiRequest(`/api/sensors/${encodeURIComponent(id)}`)
export const getDashboard = () => apiRequest('/api/dashboard')
export const createSensor = (sensor) => apiRequest('/api/sensors', { method: 'POST', body: sensor })
export const getUsage = () => apiRequest('/api/usage?limit=500')
export async function getAllUsage() {
  const records = []
  let offset = 0
  let page
  do {
    page = await apiRequest(`/api/usage?limit=500&offset=${offset}`)
    if (!Array.isArray(page)) throw new Error('The API returned an unexpected water usage response.')
    records.push(...page)
    offset += page.length
  } while (page.length === 500)
  return records
}
export const getAlerts = () => apiRequest('/api/alerts?limit=100')
export const getHistory = () => apiRequest('/api/history?limit=100')
export const getProperty = () => apiRequest('/api/properties')
export const getProfile = () => apiRequest('/api/users/me')
