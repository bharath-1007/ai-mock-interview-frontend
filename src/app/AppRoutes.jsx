import { Route, Routes } from 'react-router-dom'
import SpeechRecognition from '../components/SpeechRecognition'
import ActionLink from '../components/ui/ActionLink'
import LoginPage from '../features/account/LoginPage'
import RegisterPage from '../features/account/RegisterPage'
import ProfilePage from '../features/profile/ProfilePage'
import InterviewSetupPage from '../features/interview/InterviewSetupPage'
import LiveInterviewPage from '../features/interview/LiveInterviewPage'
import InterviewResultsPage from '../features/results/InterviewResultsPage'
import InterviewHistoryPage from '../features/interview/InterviewHistoryPage'
import AppLayout from '../layouts/AppLayout'

function Overview() {
  return (
    <section className="panel overview">
      <h1>Agentic AI Driven<br className="wide-break" /> Mock Interview Platform</h1>
      <p>Practice answering interview questions out loud and review your transcript.</p>
      <ActionLink to="/speech-practice">Open speech practice</ActionLink>
    </section>
  )
}

function SpeechPractice() {
  return (
    <section className="panel">
      <h1>Speech practice</h1>
      <p>Dictate an answer or type directly in the transcript.</p>
      <SpeechRecognition />
    </section>
  )
}

function NotFound() {
  return (
    <section className="panel">
      <h1>Page not found</h1>
      <p>Check the address or return to the overview.</p>
      <ActionLink to="/">Back to overview</ActionLink>
    </section>
  )
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Overview />} />
        <Route path="speech-practice" element={<SpeechPractice />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="interview/history" element={<InterviewHistoryPage />} />
        <Route path="interview/setup" element={<InterviewSetupPage />} />
        <Route path="interview/:sessionId" element={<LiveInterviewPage />} />
        <Route path="interview/:sessionId/results" element={<InterviewResultsPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
