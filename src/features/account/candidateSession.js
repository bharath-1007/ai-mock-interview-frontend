const candidateKey = 'mock-interview.candidate'
const resumeKey = 'mock-interview.resume'

export function rememberCandidate(userId) {
  sessionStorage.setItem(candidateKey, String(userId))
  sessionStorage.removeItem(resumeKey)
}

export function getCandidateId() {
  const userId = sessionStorage.getItem(candidateKey)
  return /^[1-9]\d*$/.test(userId ?? '') ? userId : null
}

export function rememberResume(resume) {
  sessionStorage.setItem(resumeKey, JSON.stringify(resume))
}

export function getRememberedResume() {
  try {
    return JSON.parse(sessionStorage.getItem(resumeKey))
  } catch {
    return null
  }
}
