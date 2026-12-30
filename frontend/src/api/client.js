// VITE_API_BASE_URL may be an origin (https://api.example.com) or include /api.
// Local dev falls back to the Vite proxy at /api -> http://localhost:3000/api.
const configured = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '')
export const API_BASE = configured
  ? (configured.endsWith('/api') ? configured : `${configured}/api`)
  : '/api'

// A hung backend/proxy must never leave a page stuck on its loading state.
const REQUEST_TIMEOUT_MS = 12000

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  const callerSignal = options.signal
  if (callerSignal) {
    if (callerSignal.aborted) controller.abort()
    else callerSignal.addEventListener('abort', () => controller.abort(), { once: true })
  }
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } catch (err) {
    if (controller.signal.aborted && !(callerSignal && callerSignal.aborted)) {
      throw new Error(`API request timed out after ${REQUEST_TIMEOUT_MS / 1000}s. Check that the backend is running and try again.`)
    }
    throw err
  } finally {
    clearTimeout(timer)
  }
}

async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) }
  if (options.body instanceof FormData) {
    delete headers['Content-Type']
  }
  const fetchOptions = { ...options, headers }

  if (options.body && !(options.body instanceof FormData) && typeof options.body !== 'string') {
    fetchOptions.body = JSON.stringify(options.body)
  }

  const res = await fetchWithTimeout(`${API_BASE}${path}`, fetchOptions)

  if (!res.ok) {
    const text = await res.text()
    let message = text
    try {
      const parsed = JSON.parse(text)
      if (parsed && parsed.error) message = parsed.error
    } catch {
      // Keep raw response text when it is not JSON.
    }
    throw new Error(`API ${res.status}: ${message}`)
  }

  return res.status === 204 ? null : res.json()
}

export { request }

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
  del: (path) => request(path, { method: 'DELETE' }),
  upload: async (path, formData) => {
    const res = await fetchWithTimeout(`${API_BASE}${path}`, {
      method: 'POST',
      body: formData
    })
    if (!res.ok) {
      throw new Error(`Upload ${res.status}: ${await res.text()}`)
    }
    return res.json()
  }
}
