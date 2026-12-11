import { useState } from 'react'
import { getRememberedResume, rememberResume } from '../account/candidateSession'
import { uploadResume } from './resumeApi'

export default function ResumeUpload({ userId }) {
  const [resume, setResume] = useState(getRememberedResume)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    if (pending) return

    const form = event.currentTarget
    const file = new FormData(form).get('resume')
    setError('')

    if (!file?.size || !/\.pdf$/i.test(file.name) || (file.type && file.type !== 'application/pdf')) {
      setError('Choose a non-empty PDF file.')
      return
    }

    setPending(true)
    try {
      const uploaded = await uploadResume(userId, file)
      rememberResume(uploaded)
      setResume(uploaded)
      form.reset()
    } catch (requestError) {
      setError(requestError.status === 413
        ? 'This PDF exceeds the upload limit. Choose a smaller file.'
        : 'Upload could not be confirmed. Check the PDF and try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="panel candidate-panel" aria-labelledby="resume-heading">
      <h2 id="resume-heading">Resume</h2>
      <form className="candidate-form" onSubmit={handleSubmit}>
        <fieldset disabled={pending}>
          <div className="candidate-field">
            <label htmlFor="candidate-resume">Resume PDF</label>
            <input id="candidate-resume" name="resume" type="file" accept=".pdf,application/pdf" required />
          </div>
          <button className="action-link candidate-submit" type="submit">
            {pending ? 'Uploading…' : 'Upload resume'}
          </button>
        </fieldset>
      </form>
      {error && <p className="candidate-error" role="alert">{error}</p>}
      {resume && <p role="status">Uploaded resume: <strong>{resume.fileName}</strong></p>}
    </section>
  )
}
