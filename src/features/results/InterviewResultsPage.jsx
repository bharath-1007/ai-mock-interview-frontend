import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import ActionLink from '../../components/ui/ActionLink'
import { getCandidateId } from '../account/candidateSession'
import { readInterviewSession } from '../interview/interviewApi'
import { generateInterviewFeedback, readInterviewFeedback, readInterviewResult } from './resultsApi'
import './results.css'

const scores = [
  ['averageCorrectness', 'Correctness'],
  ['averageRelevance', 'Relevance'],
  ['averageCompleteness', 'Completeness'],
  ['averageClarity', 'Clarity'],
]

const feedbackSections = [
  ['strengths', 'Strengths'],
  ['weaknesses', 'Areas to improve'],
  ['improvementSuggestions', 'What to practice'],
  ['recommendedTopics', 'Recommended topics'],
]

function feedbackItems(value) {
  if (Array.isArray(value)) return value
  if (typeof value !== 'string' || !value.trim()) return []
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : [value]
  } catch {
    return [value]
  }
}

function ResultSummary({ result }) {
  return (
    <>
      <div className="results-summary">
        <div className="results-score">
          <span>Overall score</span>
          <strong>{result.finalScore}<small> / 100</small></strong>
        </div>
        <dl className="results-counts">
          {[
            ['Questions', result.totalQuestions],
            ['Answered', result.answeredQuestions],
            ['Evaluated', result.evaluatedQuestions],
          ].map(([label, count]) => (
            <div key={label}><dt>{label}</dt><dd>{count}</dd></div>
          ))}
        </dl>
      </div>
      <section aria-labelledby="score-breakdown">
        <h2 id="score-breakdown">Score breakdown</h2>
        <div className="results-grid">
          {scores.map(([key, label]) => (
            <article className="results-card results-metric" key={key}>
              <h3>{label}</h3>
              <strong>{result[key]} <small>/ 10</small></strong>
              <meter aria-label={label} min={0} max={10} value={result[key]} />
            </article>
          ))}
        </div>
      </section>
    </>
  )
}

function FeedbackSection({ sessionId }) {
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const busy = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    readInterviewFeedback(sessionId, controller.signal).then((data) => {
      if (!controller.signal.aborted) setReport(data)
    }).catch(() => {
      if (!controller.signal.aborted) setError('Could not load saved feedback.')
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [sessionId])

  async function generate() {
    if (busy.current) return
    busy.current = true
    setGenerating(true)
    setError('')
    try {
      // Recover a saved report before asking the AI to generate another one.
      const existing = await readInterviewFeedback(sessionId)
      setReport(existing ?? await generateInterviewFeedback(sessionId))
    } catch {
      setError('Feedback could not be confirmed. You can retry without changing your score.')
    } finally {
      busy.current = false
      setGenerating(false)
    }
  }

  return (
    <section className="results-feedback" aria-labelledby="feedback-heading">
      <h2 id="feedback-heading">Interview feedback</h2>
      {loading && <p role="status">Loading feedback…</p>}
      {generating && <p role="status">Preparing your feedback…</p>}
      {error && <p className="results-error" role="alert">{error}</p>}
      {!loading && !report && (
        <button className="action-link" type="button" onClick={generate} disabled={generating}>
          {error ? 'Retry feedback' : 'Generate feedback'}
        </button>
      )}
      {report && (
        <>
          <div className="results-card">
            {report.readinessLevel && <span className="results-readiness">{report.readinessLevel.replaceAll('_', ' ').toLowerCase()}</span>}
            <p>{report.overallFeedback}</p>
          </div>
          <div className="results-grid">
            {feedbackSections.map(([key, title]) => {
              const items = feedbackItems(report[key])
              return items.length > 0 && (
                <article className="results-card" key={key}>
                  <h3>{title}</h3>
                  <ul>{items.map((item, index) => <li key={index}>{item}</li>)}</ul>
                </article>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}

function SessionResults({ sessionId, userId }) {
  const [result, setResult] = useState(null)
  const [status, setStatus] = useState('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const session = await readInterviewSession(sessionId, controller.signal)
        if (controller.signal.aborted) return
        if (String(session?.userId) !== userId) {
          setStatus('unavailable')
          return
        }
        const data = await readInterviewResult(sessionId, controller.signal)
        if (controller.signal.aborted) return
        setResult(data)
        setStatus('ready')
      } catch (error) {
        if (!controller.signal.aborted) setStatus(error.status === 404 ? 'missing' : 'error')
      }
    }
    load()
    return () => controller.abort()
  }, [sessionId, userId, attempt])

  if (status === 'loading') return <p role="status">Loading results…</p>
  if (status === 'unavailable') return <p>This interview is unavailable for the candidate in this tab.</p>
  if (status === 'missing') return (
    <>
      <p>There is no saved result for this interview.</p>
      <ActionLink to={`/interview/${sessionId}`}>Open interview</ActionLink>
    </>
  )
  if (status === 'error') return (
    <>
      <p className="results-error" role="alert">Could not load interview results.</p>
      <button className="action-link" type="button" onClick={() => {
        setStatus('loading')
        setAttempt((previous) => previous + 1)
      }}>Retry</button>
    </>
  )

  return (
    <>
      <ResultSummary result={result} />
      <FeedbackSection sessionId={sessionId} />
      <footer className="results-footer"><ActionLink to="/interview/setup">Start another interview</ActionLink></footer>
    </>
  )
}

export default function InterviewResultsPage() {
  const { sessionId } = useParams()
  const userId = getCandidateId()
  return (
    <div className="results-page">
      <h1>Interview results</h1>
      {userId && /^[1-9]\d*$/.test(sessionId) ? (
        <SessionResults key={sessionId} sessionId={sessionId} userId={userId} />
      ) : (
        <>
          <p>Open the interview from the browser tab where you registered.</p>
          <ActionLink to="/interview/setup">Interview setup</ActionLink>
        </>
      )}
    </div>
  )
}
