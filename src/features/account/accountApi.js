import { requestJson } from '../../lib/apiClient'

export function registerCandidate(details) {
  return requestJson('/api/user/register', { method: 'POST', body: details })
}
