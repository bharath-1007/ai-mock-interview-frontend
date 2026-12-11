import { useEffect, useState } from 'react'
import ActionLink from '../../components/ui/ActionLink'
import { getCandidateId } from '../account/candidateSession'
import { readCandidateInterviews } from './interviewApi'
import '../results/results.css'
import './interviewHistory.css'

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

function InterviewCard({ session }) {
  const { sessionId, interviewType, topic, status, startedAt } = session
  const completed = status === 'COMPLETED'
  const active = status === 'IN_PROGRESS'
  const date = new Date(startedAt)
  const title = topic || (interviewType === 'RESUME_BASED' ? 'Resume-based interview' : 'Technical interview')

  return (
    <article className="results-card history-card">
      <h2>{title}</h2>
      <p>{completed ? 'Completed' : active ? 'In progress' : 'Status unavailable'}</p>
      {startedAt && !Number.isNaN(date.getTime()) && (
        <time dateTime={startedAt}>{dateFormat.format(date)}</time>
      )}
      {(active || completed) && (
        <ActionLink to={`/interview/${sessionId}${completed ? '/results' : ''}`}>
          {completed ? 'View results' : 'Resume interview'}
        </ActionLink>
      )}
    </article>
  )
}

function CandidateHistory({ userId }) {
  const [sessions, setSessions] = useState(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    readCandidateInterviews(userId, controller.signal).then((data) => {
      if (!controller.signal.aborted) setSessions(data)
    }).catch(() => {
      if (!controller.signal.aborted) setError(true)
    })
    return () => controller.abort()
  }, [userId, attempt])

  if (error) {
    return (
      <>
        <p className="results-error" role="alert">Could not load your interviews.</p>
        <button className="action-link" type="button" onClick={() => {
          setError(false)
          setAttempt((previous) => previous + 1)
        }}>Retry</button>
      </>
    )
  }

  if (!sessions) return <p role="status">Loading interview history…</p>
  if (sessions.length === 0) return <p>Your interviews will appear here once you create one.</p>

  return (
    <div className="results-grid history-grid">
      {sessions.map((session) => <InterviewCard key={session.sessionId} session={session} />)}
    </div>
  )
}

export default function InterviewHistoryPage() {
  const userId = getCandidateId()

  return (
    <section className="results-page interview-history">
      <h1>Interview history</h1>
      {userId ? (
        <>
          <div className="history-actions"><ActionLink to="/interview/setup">New interview</ActionLink></div>
          <CandidateHistory key={userId} userId={userId} />
        </>
      ) : (
        <p>Open this page in the browser tab where you registered to see your interviews.</p>
      )}
    </section>
  )
}
