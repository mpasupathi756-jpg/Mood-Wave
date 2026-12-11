import axios from 'axios'

const isSafeApiUrl = value => {
  try {
    const url = new URL(value, typeof window !== 'undefined' ? window.location.origin : 'http://localhost')
    const localHost = ['localhost', '127.0.0.1'].includes(url.hostname)
    return url.protocol === 'https:' || (url.protocol === 'http:' && localHost)
  } catch {
    return false
  }
}

const normalizeApiUrl = value => {
  const raw = String(value || '').trim()
  if (!raw) return '/api'

  const clean = raw.replace(/\/+$/, '')
  if (!isSafeApiUrl(clean)) return '/api'
  return clean.endsWith('/api') ? clean : clean + '/api'
}

export const getApiBaseUrl = () => {
  const userUrl = typeof window !== 'undefined' ? localStorage.getItem('mw_api_url') : null
  return normalizeApiUrl(userUrl || import.meta.env.VITE_API_URL || '/api')
}

const api = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 12000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use(cfg => {
  cfg.baseURL = getApiBaseUrl()
  const token = typeof window !== 'undefined' ? localStorage.getItem('mw_token') : null
  if (token) cfg.headers.Authorization = 'Bearer ' + token
  return cfg
})

api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      const path = typeof window !== 'undefined' ? window.location.pathname : ''
      if (path !== '/login' && path !== '/register') {
        localStorage.removeItem('mw_token')
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

export default api
