export class ApiError extends Error {
  constructor(status) {
    super(`Request failed with status ${status}`)
    this.name = 'ApiError'
    this.status = status
  }
}

const apiBaseUrl = (import.meta.env.DEV ? '' : (import.meta.env.VITE_API_BASE_URL ?? '')).replace(/\/+$/, '')

export async function requestJson(path, { method = 'GET', body, signal } = {}) {
  const headers = { Accept: 'application/json' }

  const isFormData = body instanceof FormData

  if (body !== undefined && !isFormData) {
    headers['Content-Type'] = 'application/json'
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    method,
    headers,
    body: isFormData || body === undefined ? body : JSON.stringify(body),
    signal,
  })

  if (!response.ok) {
    throw new ApiError(response.status)
  }

  return response.status === 204 ? null : response.json()
}
