export const API_BASE = '/api'

async function request(path, options = {}) {
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData
  const headers = { ...(options.headers || {}) }
  if (!isFormData && !headers['Content-Type']) headers['Content-Type'] = 'application/json'

  const fetchOptions = { ...options, headers }

  if (options.body && typeof options.body !== 'string' && !isFormData) {
    fetchOptions.body = JSON.stringify(options.body)
  }

  const res = await fetch(`${API_BASE}${path}`, fetchOptions)

  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try {
      const text = await res.text()
      if (text) {
        try {
          const parsed = JSON.parse(text)
          if (parsed && parsed.error) message = parsed.error
          else message = `${message}: ${text}`
        } catch {
          message = `${message}: ${text}`
        }
      }
    } catch {
      // keep the generic status message
    }
    throw new Error(message)
  }

  return res.status === 204 ? null : res.json()
}

export { request }

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  del: (path) => request(path, { method: 'DELETE' }),
}
