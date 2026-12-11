import { useEffect, useState } from 'react'
import ActionLink from '../../components/ui/ActionLink'
import { getCandidateId } from '../account/candidateSession'
import ResumeUpload from '../resumes/ResumeUpload'
import { readProfile, saveProfile } from './profileApi'
import './profile.css'

function ProfileForm({ userId, initialProfile }) {
  const [exists, setExists] = useState(initialProfile !== null)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    if (pending) return

    const fields = new FormData(event.currentTarget)
    const experience = fields.get('experienceYears')
    setPending(true)
    setError('')
    setMessage('')

    try {
      await saveProfile(userId, {
        skills: fields.get('skills').trim(),
        experienceYears: experience === '' ? null : Number(experience),
        education: fields.get('education').trim(),
      }, exists)
      setExists(true)
      setMessage('Profile saved.')
    } catch (requestError) {
      setError(requestError.status === 409
        ? 'A profile already exists. Reload this page before editing it.'
        : 'Profile could not be saved. Please try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="candidate-form" onSubmit={handleSubmit}>
      <fieldset disabled={pending}>
        <div className="candidate-field">
          <label htmlFor="candidate-skills">Skills</label>
          <textarea id="candidate-skills" name="skills" rows={4} defaultValue={initialProfile?.skills ?? ''} />
        </div>
        <div className="candidate-field">
          <label htmlFor="candidate-experience">Years of experience</label>
          <input id="candidate-experience" name="experienceYears" type="number" min="0" max="2147483647" step="1" defaultValue={initialProfile?.experienceYears ?? ''} />
        </div>
        <div className="candidate-field">
          <label htmlFor="candidate-education">Education</label>
          <input id="candidate-education" name="education" maxLength={255} defaultValue={initialProfile?.education ?? ''} />
        </div>
        <button className="action-link candidate-submit" type="submit">
          {pending ? 'Saving…' : 'Save profile'}
        </button>
      </fieldset>
      {error && <p className="candidate-error" role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
    </form>
  )
}

function ProfileDetails({ userId }) {
  const [profile, setProfile] = useState(undefined)
  const [loadError, setLoadError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    readProfile(userId, controller.signal).then((data) => {
      if (!controller.signal.aborted) setProfile(data)
    }).catch((error) => {
      if (controller.signal.aborted) return
      if (error.status === 404) setProfile(null)
      else setLoadError(true)
    })
    return () => controller.abort()
  }, [userId, attempt])

  return (
    <section className="panel candidate-panel" aria-labelledby="details-heading">
      <h2 id="details-heading">Candidate details</h2>
      {loadError ? (
        <>
          <p className="candidate-error" role="alert">Profile could not be loaded.</p>
          <button className="action-link candidate-submit" type="button" onClick={() => {
            setLoadError(false)
            setAttempt((current) => current + 1)
          }}>Retry</button>
        </>
      ) : profile === undefined ? (
        <p role="status">Loading profile…</p>
      ) : (
        <ProfileForm userId={userId} initialProfile={profile} />
      )}
    </section>
  )
}

export default function ProfilePage() {
  const userId = getCandidateId()

  if (!userId) {
    return (
      <section className="panel">
        <h1>Candidate profile</h1>
        <p>Register in this browser tab to set up your profile and upload a resume.</p>
        <ActionLink to="/register">Open registration</ActionLink>
      </section>
    )
  }

  return (
    <div className="candidate-page">
      <h1>Candidate profile</h1>
      <div className="candidate-grid">
        <ProfileDetails userId={userId} />
        <ResumeUpload userId={userId} />
      </div>
    </div>
  )
}
