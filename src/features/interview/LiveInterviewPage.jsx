import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import SpeechRecognition from '../../components/SpeechRecognition'
import ActionLink from '../../components/ui/ActionLink'
import { getCandidateId } from '../account/candidateSession'
import {
  evaluateInterviewAnswer,
  generateInterviewQuestion,
  readAnswerEvaluation,
  readInterviewQuestions,
  readInterviewSession,
  readQuestionAnswer,
  submitInterviewAnswer,
} from './interviewApi'
import { completeInterview } from '../results/resultsApi'
import './liveInterview.css'

const metrics = [
  ['correctness', 'Correctness'],
  ['relevance', 'Relevance'],
  ['completeness', 'Completeness'],
  ['clarity', 'Clarity'],
]

function questionKey(text) {
  return text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}+#]+/gu, ' ').trim()
}

function distinctQuestions(questions) {
  const seen = new Set()
  return questions.filter(({ questionText }) => {
    const key = questionKey(questionText)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function Evaluation({ evaluation }) {
  return (
    <section className="live-evaluation" aria-labelledby="evaluation-heading">
      <h2 id="evaluation-heading">Answer evaluation · {evaluation.score}/10</h2>
      <dl className="live-metrics">
        {metrics.map(([key, label]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd>{evaluation[key]}/10</dd>
          </div>
        ))}
      </dl>
      {evaluation.feedback && <p>{evaluation.feedback}</p>}
      {evaluation.improvementSuggestion && (
        <p><strong>How to improve</strong><br />{evaluation.improvementSuggestion}</p>
      )}
    </section>
  )
}

function LiveQuestion({ sessionId, initialQuestion, initialAnswer, initialEvaluation }) {
  const navigate = useNavigate()
  const [question, setQuestion] = useState(initialQuestion)
  const [answer, setAnswer] = useState(initialAnswer)
  const [evaluation, setEvaluation] = useState(initialEvaluation)
  const [draft, setDraft] = useState('')
  const [listening, setListening] = useState(false)
  const [pending, setPending] = useState('')
  const [error, setError] = useState('')
  const operation = useRef(false)

  async function runStep(label, action, message) {
    if (operation.current) return
    operation.current = true
    setPending(label)
    setError('')
    try {
      await action()
    } catch {
      setError(message)
    } finally {
      setPending('')
      operation.current = false
    }
  }

  function nextQuestion() {
    runStep('Generating', async () => {
      // A previous request may have saved the question before its response failed.
      const questions = await readInterviewQuestions(sessionId)
      const latest = distinctQuestions(questions).at(-1)
      const next = latest && latest.questionId !== question?.questionId
        ? latest
        : await generateInterviewQuestion(sessionId)
      if (next !== latest && questions.some(({ questionText }) =>
        questionKey(questionText) === questionKey(next.questionText))) {
        setError('The AI repeated an earlier question. Select Next question to try again.')
        return
      }

      const savedAnswer = await readQuestionAnswer(next.questionId)
      const savedEvaluation = savedAnswer ? await readAnswerEvaluation(savedAnswer.answerId) : null
      setQuestion(next)
      setAnswer(savedAnswer)
      setEvaluation(savedEvaluation)
      setDraft('')
    }, 'Could not load the next question. Try again.')
  }

  function finishInterview() {
    runStep('Finishing interview', async () => {
      await completeInterview(sessionId)
      navigate(`/interview/${sessionId}/results`)
    }, 'Could not confirm completion. Check that every submitted answer was evaluated, then retry.')
  }

  async function scoreAnswer(savedAnswer) {
    try {
      setEvaluation(await evaluateInterviewAnswer(savedAnswer.answerId))
    } catch {
      setError('Your answer is saved. Retry evaluation to get your score.')
    }
  }

  function submitAnswer(event) {
    event.preventDefault()
    if (listening || !draft.trim()) return

    runStep('Submitting', async () => {
      // Check for a saved answer before repeating a submission with an uncertain outcome.
      const savedAnswer = await readQuestionAnswer(question.questionId)
        ?? await submitInterviewAnswer(sessionId, question.questionId, draft.trim())
      setAnswer(savedAnswer)
      setPending('Evaluating')
      await scoreAnswer(savedAnswer)
    }, 'Could not confirm submission. Your draft is still available. Try again.')
  }

  return (
    <>
      {question && (
        <section className="live-question" aria-labelledby="question-heading">
          <h2 id="question-heading">Interview question</h2>
          {question.difficulty && <p className="live-difficulty">{question.difficulty.toLowerCase()}</p>}
          <p className="live-question-text">{question.questionText}</p>
        </section>
      )}

      {question && !answer && (
        <form onSubmit={submitAnswer} className="live-answer">
          <SpeechRecognition
            key={question.questionId}
            label="Your answer"
            value={draft}
            onChange={setDraft}
            onListeningChange={setListening}
            disabled={Boolean(pending)}
          />
          <button className="action-link live-action" type="submit" disabled={Boolean(pending) || listening || !draft.trim()}>
            Submit answer
          </button>
        </form>
      )}

      {answer && (
        <section className="live-answer" aria-labelledby="submitted-answer-heading">
          <h2 id="submitted-answer-heading">Your submitted answer</h2>
          <p>{answer.answerText}</p>
        </section>
      )}

      {evaluation && <Evaluation evaluation={evaluation} />}
      {pending && <p role="status">{pending}…</p>}
      {error && <p className="speech-error" role="alert">{error}</p>}

      {answer && !evaluation && !pending && (
        <button className="action-link live-action" type="button" onClick={() => runStep('Evaluating', () => scoreAnswer(answer))}>
          {error ? 'Retry evaluation' : 'Evaluate answer'}
        </button>
      )}

      {evaluation && (
        <button className="action-link live-action" type="button" onClick={finishInterview} disabled={Boolean(pending)}>
          Finish interview
        </button>
      )}

      {(!question || evaluation) && (
        <button className="action-link live-action" type="button" onClick={nextQuestion} disabled={Boolean(pending)}>
          {question ? 'Next question' : 'Generate first question'}
        </button>
      )}
    </>
  )
}

function InterviewSession({ sessionId, userId }) {
  const [loaded, setLoaded] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    async function loadSession() {
      try {
        const session = await readInterviewSession(sessionId, signal)
        if (String(session?.userId) !== userId) {
          if (!signal.aborted) setLoaded({ unavailable: true })
          return
        }
        if (session.status !== 'IN_PROGRESS') {
          if (!signal.aborted) setLoaded({ closed: true })
          return
        }

        const questions = await readInterviewQuestions(sessionId, signal)
        const question = distinctQuestions(questions).at(-1) ?? null
        const answer = question ? await readQuestionAnswer(question.questionId, signal) : null
        const evaluation = answer ? await readAnswerEvaluation(answer.answerId, signal) : null
        if (!signal.aborted) setLoaded({ question, answer, evaluation })
      } catch {
        if (!signal.aborted) setError('Could not load the interview session.')
      }
    }

    loadSession()
    return () => controller.abort()
  }, [sessionId, userId, attempt])

  if (error) {
    return (
      <>
        <p className="speech-error" role="alert">{error}</p>
        <button className="action-link live-action" type="button" onClick={() => {
          setError('')
          setAttempt((previous) => previous + 1)
        }}>Retry</button>
      </>
    )
  }
  if (!loaded) return <p role="status">Loading interview…</p>
  if (loaded.unavailable || loaded.closed) {
    return (
      <>
        <p>{loaded.closed ? 'This interview is closed.' : 'This interview is unavailable for the candidate in this tab.'}</p>
        <ActionLink to={loaded.closed ? `/interview/${sessionId}/results` : '/interview/setup'}>
          {loaded.closed ? 'View results' : 'Interview setup'}
        </ActionLink>
      </>
    )
  }

  return (
    <LiveQuestion
      sessionId={sessionId}
      initialQuestion={loaded.question}
      initialAnswer={loaded.answer}
      initialEvaluation={loaded.evaluation}
    />
  )
}

export default function LiveInterviewPage() {
  const { sessionId } = useParams()
  const userId = getCandidateId()

  return (
    <section className="panel live-interview">
      <h1>Live interview</h1>
      {userId && /^[1-9]\d*$/.test(sessionId) ? (
        <InterviewSession key={sessionId} sessionId={sessionId} userId={userId} />
      ) : (
        <>
          <p>Use interview setup in your registration tab to open an interview.</p>
          <ActionLink to="/interview/setup">Interview setup</ActionLink>
        </>
      )}
    </section>
  )
}
