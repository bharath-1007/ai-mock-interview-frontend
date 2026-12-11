import { requestJson } from '../../lib/apiClient'

export async function completeInterview(sessionId) {
  await requestJson(`/api/results/complete/${sessionId}`, { method: 'POST' })
}

export function readInterviewResult(sessionId, signal) {
  return requestJson(`/api/results/session/${sessionId}`, { signal })
}

export async function readInterviewFeedback(sessionId, signal) {
  try {
    return await requestJson(`/api/feedback/session/${sessionId}`, { signal })
  } catch (error) {
    if (error.status === 404) return null
    throw error
  }
}

export function generateInterviewFeedback(sessionId) {
  return requestJson(`/api/feedback/generate/${sessionId}`, { method: 'POST' })
}
