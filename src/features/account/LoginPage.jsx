import { useEffect, useRef, useState } from 'react'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { auth } from './firebaseAuth'
import './registration.css'

function signInError(code) {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Firebase could not sign you in with that email and password.'
    case 'auth/operation-not-allowed':
      return 'Email/password sign-in needs to be enabled in Firebase Authentication.'
    case 'auth/too-many-requests':
      return 'Too many sign-in attempts. Try again later.'
    case 'auth/network-request-failed':
      return 'Could not reach Firebase. Check your connection and try again.'
    default:
      return 'Could not sign in. Please try again.'
  }
}

export default function LoginPage() {
  const [user, setUser] = useState(undefined)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const busy = useRef(false)

  useEffect(() => onAuthStateChanged(auth, setUser), [])

  async function handleSubmit(event) {
    event.preventDefault()
    if (busy.current) return

    const form = new FormData(event.currentTarget)
    busy.current = true
    setPending(true)
    setError('')
    try {
      await signInWithEmailAndPassword(auth, form.get('email').trim(), form.get('password'))
    } catch (failure) {
      setError(signInError(failure.code))
    } finally {
      busy.current = false
      setPending(false)
    }
  }

  async function handleSignOut() {
    if (busy.current) return

    busy.current = true
    setPending(true)
    setError('')
    try {
      await signOut(auth)
    } catch {
      setError('Could not sign out. Please try again.')
    } finally {
      busy.current = false
      setPending(false)
    }
  }

  return (
    <section className="panel registration">
      <h1>{user ? 'Firebase account' : 'Sign in'}</h1>
      {user === undefined ? (
        <p role="status">Checking sign-in status…</p>
      ) : user ? (
        <>
          <p role="status">Signed in to Firebase as {user.email}.</p>
          <p>Interview profiles and history still use your candidate session from registration.</p>
          <button type="button" className="action-link registration-submit" onClick={handleSignOut} disabled={pending}>
            {pending ? 'Signing out…' : 'Sign out of Firebase'}
          </button>
        </>
      ) : (
        <>
          <p>Use an email and password registered in Firebase Authentication.</p>
          <form className="registration-form" onSubmit={handleSubmit} aria-busy={pending}>
            <fieldset disabled={pending}>
              <div className="registration-field">
                <label htmlFor="login-email">Email address</label>
                <input id="login-email" name="email" type="email" autoComplete="username" required />
              </div>
              <div className="registration-field">
                <label htmlFor="login-password">Password</label>
                <input id="login-password" name="password" type="password" autoComplete="current-password" required />
              </div>
              <button type="submit" className="action-link registration-submit">
                {pending ? 'Signing in…' : 'Sign in'}
              </button>
            </fieldset>
          </form>
        </>
      )}
      {error && <p className="registration-error" role="alert">{error}</p>}
    </section>
  )
}
