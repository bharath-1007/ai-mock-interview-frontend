import { useRef, useState } from 'react'
import ActionLink from '../../components/ui/ActionLink'
import { ApiError } from '../../lib/apiClient'
import { registerCandidate } from './accountApi'
import { rememberCandidate } from './candidateSession'
import './registration.css'

function registrationError(error) {
  if (error instanceof ApiError) {
    if (error.status === 409) return 'An account already uses this email address.'
    if (error.status === 400 || error.status === 422) {
      return 'Check your name, email, and password, then try again.'
    }
    return 'Registration could not be confirmed. Check your details and try again later.'
  }

  return 'Registration could not be confirmed. Check your connection and try again later.'
}

export default function RegisterPage() {
  const submitting = useRef(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [account, setAccount] = useState(null)

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting.current) return

    const fields = new FormData(event.currentTarget)
    const fullName = fields.get('fullName').trim()
    const email = fields.get('email').trim()
    const password = fields.get('password')

    if (!fullName || !email || !password.trim() || password.length < 8) {
      setError('Enter your name, a valid email address, and a password of at least 8 characters.')
      return
    }

    submitting.current = true
    setPending(true)
    setError('')

    try {
      const candidate = await registerCandidate({ fullName, email, password })
      if (candidate?.userId == null || typeof candidate.email !== 'string') {
        throw new Error('Unexpected registration response')
      }
      rememberCandidate(candidate.userId)
      setAccount(candidate)
    } catch (requestError) {
      setError(registrationError(requestError))
    } finally {
      submitting.current = false
      setPending(false)
    }
  }

  return (
    <section className="panel registration">
      <h1>{account ? 'Account created' : 'Create your account'}</h1>
      {account ? (
        <>
          <p role="status">Your candidate account was created for {account.email}.</p>
          <ActionLink to="/profile">Set up candidate profile</ActionLink>
        </>
      ) : (
        <form className="registration-form" onSubmit={handleSubmit} aria-busy={pending}>
          <fieldset disabled={pending}>
            <div className="registration-field">
              <label htmlFor="registration-name">Full name</label>
              <input id="registration-name" name="fullName" autoComplete="name" required />
            </div>
            <div className="registration-field">
              <label htmlFor="registration-email">Email address</label>
              <input id="registration-email" name="email" type="email" autoComplete="email" required />
            </div>
            <div className="registration-field">
              <label htmlFor="registration-password">Password</label>
              <input
                id="registration-password"
                name="password"
                type="password"
                autoComplete="new-password"
                aria-describedby="registration-password-hint"
                minLength={8}
                required
              />
              <small id="registration-password-hint">Use at least 8 characters.</small>
            </div>
            <button className="action-link registration-submit" type="submit">
              {pending ? 'Creating account…' : 'Create account'}
            </button>
          </fieldset>
          {error && <p className="registration-error" role="alert">{error}</p>}
        </form>
      )}
    </section>
  )
}
