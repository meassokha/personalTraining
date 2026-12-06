import { webApp } from './telegram'

export class ApiError extends Error {
  constructor(status, code) {
    super(code)
    this.status = status
    this.code = code
  }
}

const authorization = () => `tma ${webApp?.initData ?? ''}`

/** Downloads a protected file; a plain <img src> could not send the sign-in header. */
export async function apiBlob(path) {
  const response = await fetch(`/api/${path}`, { headers: { authorization: authorization() } })
  if (!response.ok) throw new ApiError(response.status, 'network')
  return response.blob()
}

/** Calls our own /api functions, proving identity with the signed Telegram launch data. */
export async function api(path, { method = 'GET', body, keepalive } = {}) {
  const response = await fetch(`/api/${path}`, {
    method,
    keepalive,
    headers: { authorization: authorization(), ...(body && { 'content-type': 'application/json' }) },
    body: body && JSON.stringify(body),
  })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) throw new ApiError(response.status, data?.error ?? 'network')
  return data
}
