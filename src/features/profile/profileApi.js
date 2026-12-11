import { requestJson } from '../../lib/apiClient'

function profilePath(userId) {
  return `/api/candidate-profiles/${userId}`
}

export async function readProfile(userId, signal) {
  const profile = await requestJson(profilePath(userId), { signal })
  return profileFields(profile)
}

export async function saveProfile(userId, details, exists) {
  const profile = await requestJson(profilePath(userId), {
    method: exists ? 'PUT' : 'POST',
    body: details,
  })
  return profileFields(profile)
}

function profileFields({ skills, experienceYears, education }) {
  return { skills, experienceYears, education }
}
