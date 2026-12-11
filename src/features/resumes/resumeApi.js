import { requestJson } from '../../lib/apiClient'

export async function uploadResume(userId, file) {
  const body = new FormData()
  body.append('file', file)

  const { resumeId, fileName } = await requestJson(`/api/resumes/upload/${userId}`, {
    method: 'POST',
    body,
  })

  if (resumeId == null) throw new Error('Missing resume ID')
  return { resumeId, fileName: fileName || file.name }
}
