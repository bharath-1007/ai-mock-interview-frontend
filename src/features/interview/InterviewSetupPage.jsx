import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ActionLink from '../../components/ui/ActionLink'
import { getCandidateId, getRememberedResume } from '../account/candidateSession'
import { createInterviewSession } from './interviewApi'
import './interviewSetup.css'

const interviewTypes = [
  { value: 'TECHNICAL', label: 'Technical', description: 'Practice questions on a topic you choose.' },
  { value: 'RESUME_BASED', label: 'Resume-based', description: 'Practice questions about your skills and experience.' },
]

const difficultyLevels = [
  { value: 'EASY', label: 'Easy' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HARD', label: 'Hard' },
]

function InterviewSetupForm({ userId, resume }) {
  const submitting = useRef(false)
  const [interviewType, setInterviewType] = useState('TECHNICAL')
  const [topic, setTopic] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState(null)
  const isTechnical = interviewType === 'TECHNICAL'

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting.current) return

    const trimmedTopic = topic.trim()
    if (isTechnical && !trimmedTopic) {
      setError('Enter a topic for your technical interview.')
      return
    }
    if (!isTechnical && resume?.resumeId == null) {
      setError('Upload a resume before creating a resume-based interview.')
      return
    }

    const difficulty = new FormData(event.currentTarget).get('difficulty')
    submitting.current = true
    setPending(true)
    setError('')

    try {
      const sessionId = await createInterviewSession({
        userId,
        interviewType,
        difficulty,
        topic: trimmedTopic,
        resumeId: resume?.resumeId,
      })
      setCreated({ sessionId, difficulty, subject: isTechnical ? trimmedTopic : resume.fileName })
    } catch (requestError) {
      setError(requestError.status === 400 || requestError.status === 422
        ? 'Spring Boot rejected the interview details. Check your selection and try again.'
        : 'Could not confirm that the interview was created. Check your connection and try again.')
    } finally {
      submitting.current = false
      setPending(false)
    }
  }

  if (created) {
    return (
      <>
        <p role="status">Interview session {created.sessionId} was created.</p>
        <dl className="interview-summary">
          <dt>Interview type</dt>
          <dd>{interviewTypes.find(({ value }) => value === interviewType).label}</dd>
          <dt>{isTechnical ? 'Topic' : 'Resume'}</dt>
          <dd>{created.subject}</dd>
          <dt>Starting difficulty</dt>
          <dd>{difficultyLevels.find(({ value }) => value === created.difficulty).label}</dd>
        </dl>
        <ActionLink to={`/interview/${created.sessionId}`}>Open live interview</ActionLink>
      </>
    )
  }

  return (
    <form className="interview-setup-form" onSubmit={handleSubmit} aria-busy={pending}>
      <fieldset className="interview-types" disabled={pending}>
        <legend>Interview type</legend>
        <div className="interview-options">
          {interviewTypes.map(({ value, label, description }) => (
            <label className="interview-option" key={value}>
              <input
                type="radio"
                name="interviewType"
                value={value}
                checked={interviewType === value}
                onChange={() => {
                  setInterviewType(value)
                  setError('')
                }}
              />
              <span><strong>{label}</strong><small>{description}</small></span>
            </label>
          ))}
        </div>
      </fieldset>
      {isTechnical ? (
        <label className="interview-field" htmlFor="interview-topic">
          Topic
          <input
            id="interview-topic"
            name="topic"
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            placeholder="e.g. Java collections"
            maxLength={255}
            required
            disabled={pending}
          />
        </label>
      ) : resume?.resumeId != null ? (
        <p className="interview-resume">Using <strong>{resume.fileName}</strong>. <Link to="/profile">Change resume</Link></p>
      ) : (
        <p className="interview-resume"><Link to="/profile">Upload a PDF in your profile</Link> to use this interview type.</p>
      )}

      <label className="interview-field" htmlFor="interview-difficulty">
        Starting difficulty
        <select id="interview-difficulty" name="difficulty" defaultValue="MEDIUM" disabled={pending}>
          {difficultyLevels.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>

      <button className="action-link interview-submit" disabled={pending || (!isTechnical && resume?.resumeId == null)}>
        {pending ? 'Creating interview…' : 'Create interview'}
      </button>
      {error && <p className="interview-error" role="alert">{error}</p>}
    </form>
  )
}

export default function InterviewSetupPage() {
  const userId = getCandidateId()

  return (
    <section className="panel interview-setup">
      <h1>Interview setup</h1>
      {userId ? <InterviewSetupForm userId={userId} resume={getRememberedResume()} /> : (
        <>
          <p>Register in this browser tab to create an interview.</p>
          <ActionLink to="/register">Open registration</ActionLink>
        </>
      )}
    </section>
  )
}
