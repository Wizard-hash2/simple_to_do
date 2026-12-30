import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { client } from './firebase'
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth'
import { FirebaseError } from 'firebase/app'
import { Brand, Fields } from './Brand'

function authError(code?: string) {
  switch (code) {
    case 'auth/email-already-in-use':
      return 'This email is already registered. Sign in instead.'
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please try again.'
    case 'auth/invalid-email':
      return 'Enter a valid email address.'
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return 'Choose a stronger password with at least 8 characters.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes.'
    default:
      return 'Could not reach your account. Please try again.'
  }
}

export function Auth() {
  const [register, setRegister] = useState(false)
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!client || busy) return
    const form = event.currentTarget
    const email = form.email.value.trim()
    const password = form.password.value
    if (!email || !password.trim()) return setError('Enter both your email and password.')
    if (!form.email.validity.valid) return setError('Enter a valid email address.')
    if (register && password.length < 8)
      return setError('Use at least 8 characters for your password.')
    setBusy(true)
    setError('')
    try {
      const authenticate = register ? createUserWithEmailAndPassword : signInWithEmailAndPassword
      await authenticate(client.auth, email, password)
    } catch (error) {
      setError(authError(error instanceof FirebaseError ? error.code : undefined))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-panel">
        <div className="relative isolate overflow-hidden bg-navy p-6 md:p-11">
          <Brand />
          <div className="hidden md:block mt-20 text-white">
            <p className="text-[clamp(2.55rem,4vw,3.35rem)] font-semibold leading-[1.08] tracking-[-.05em]">
              Your tasks,
              <br />
              <span className="text-mint">organized.</span>
            </p>
          </div>
          <div className="hidden md:block">
            <Fields />
          </div>
        </div>
        <div className="flex items-center bg-white px-6 py-10 sm:px-12 md:px-[12%]">
          <form onSubmit={submit} noValidate className="w-full">
            <h1 className="text-[32px] font-bold tracking-[-.04em]">
              {register ? 'Create account' : 'Welcome back'}
            </h1>
            <p className="mt-1 mb-8 text-muted">
              {register ? 'Get started with RuralAI Workspace.' : 'Sign in to your workspace.'}
            </p>
            <label htmlFor="email">Email address</label>
            <div className="field mb-5">
              <Mail />
              <input
                id="email"
                name="email"
                placeholder="you@example.com"
                type="email"
                autoComplete="email"
                required
              />
            </div>
            <label htmlFor="password">Password</label>
            <div className="field">
              <LockKeyhole />
              <input
                id="password"
                name="password"
                key={String(register)}
                placeholder={register ? 'At least 8 characters' : 'Enter your password'}
                type={visible ? 'text' : 'password'}
                autoComplete={register ? 'new-password' : 'current-password'}
                required
              />
              <button
                className="icon"
                type="button"
                onClick={() => setVisible(!visible)}
                aria-label={visible ? 'Hide password' : 'Show password'}
              >
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </div>
            {(!client || error) && (
              <p className="error mt-4" role="alert">
                {error ||
                  'Firebase is not configured. Add the web app configuration to enable sign-in.'}
              </p>
            )}
            <button className="primary w-full mt-7" disabled={!client || busy}>
              {busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'} <ArrowRight />
            </button>
            <p className="mt-7 text-center text-muted text-sm">
              {register ? 'Already have an account?' : 'Don’t have an account?'}{' '}
              <button
                type="button"
                className="text-teal font-bold hover:underline"
                disabled={busy}
                onClick={() => {
                  setRegister(!register)
                  setVisible(false)
                  setError('')
                }}
              >
                {register ? 'Sign in' : 'Create account'}
              </button>
            </p>
          </form>
        </div>
      </div>
    </main>
  )
}
