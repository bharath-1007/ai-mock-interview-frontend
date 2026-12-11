import { requestJson } from '../../lib/apiClient'

export async function createInterviewSession({ userId, interviewType, difficulty, topic, resumeId }) {
  const context = interviewType === 'TECHNICAL' ? { topic } : { resume: { resumeId } }
  const session = await requestJson('/api/interview-sessions', {
    method: 'POST',
    body: { user: { userId }, interviewType, difficulty, ...context },
  })

  if (session?.sessionId == null) {
    throw new Error('Missing interview session ID')
  }

  return session.sessionId
}

export async function readInterviewSession(sessionId, signal) {
  const session = await requestJson(`/api/interview-sessions/${sessionId}`, { signal })
  if (session == null) return null
  return { userId: session.user?.userId, status: session.status, difficulty: session.difficulty }
}

function questionFields({ questionId, questionText, difficulty }) {
  return { questionId, questionText, difficulty }
}

export async function readInterviewQuestions(sessionId, signal) {
  const questions = await requestJson(`/api/questions/session/${sessionId}`, { signal })
  return questions.map(questionFields)
}

export async function generateInterviewQuestion(sessionId) {
  const question = await requestJson(`/api/questions/generate/${sessionId}`, { method: 'POST' })
  if (question?.questionId == null || !question.questionText) throw new Error('Missing generated question')
  return questionFields(question)
}

export async function readQuestionAnswer(questionId, signal) {
  const answers = await requestJson(`/api/answers/question/${questionId}`, { signal })
  const answer = answers[0]
  return answer ? { answerId: answer.answerId, answerText: answer.answerText } : null
}

export async function submitInterviewAnswer(sessionId, questionId, answerText) {
  const answer = await requestJson('/api/answers', {
    method: 'POST',
    body: {
      interviewSession: { sessionId },
      interviewQuestion: { questionId },
      answerText,
    },
  })
  if (answer?.answerId == null) throw new Error('Missing saved answer ID')
  return { answerId: answer.answerId, answerText: answer.answerText }
}

function evaluationFields({ score, correctness, relevance, completeness, clarity, feedback, improvementSuggestion }) {
  return { score, correctness, relevance, completeness, clarity, feedback, improvementSuggestion }
}

export async function readAnswerEvaluation(answerId, signal) {
  try {
    return evaluationFields(await requestJson(`/api/evaluations/answer/${answerId}`, { signal }))
  } catch (error) {
    if (error.status === 404) return null
    throw error
  }
}

export async function evaluateInterviewAnswer(answerId) {
  return evaluationFields(await requestJson(`/api/evaluations/evaluate/${answerId}`, { method: 'POST' }))
}

export async function readCandidateInterviews(userId, signal) {
  const sessions = await requestJson(`/api/interview-sessions/user/${userId}`, { signal })
  return sessions
    .map(({ sessionId, interviewType, topic, status, startedAt }) =>
      ({ sessionId, interviewType, topic, status, startedAt }))
    .sort((first, second) => (second.startedAt ?? '').localeCompare(first.startedAt ?? ''))
}
