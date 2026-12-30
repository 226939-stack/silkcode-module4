const BASE = '/api'

async function request(path, options = {}) {
  const fetchOptions = {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  }

  if (options.body && typeof options.body !== 'string') {
    fetchOptions.body = JSON.stringify(options.body)
  }

  const res = await fetch(`${BASE}${path}`, fetchOptions)

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`API ${res.status}: ${text}`)
  }

  return res.status === 204 ? null : res.json()
}

export { request }

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  del: (path) => request(path, { method: 'DELETE' }),
  upload: async (path, formData) => {
    const res = await fetch(`${BASE}${path}`, {
      method: 'POST',
      body: formData
    })
    if (!res.ok) {
      throw new Error(`Upload ${res.status}: ${await res.text()}`)
    }
    return res.json()
  }
}