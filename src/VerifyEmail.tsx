import { client } from './firebase'
import { useCallback, useEffect, useRef, useState } from 'react'
import { FirebaseError } from 'firebase/app'
import { sendEmailVerification, type User } from 'firebase/auth'
import { MailCheck } from 'lucide-react'
import { AuthPanel } from './AuthPanel'

export function VerifyEmail({ user, sendOnMount }: { user: User; sendOnMount: boolean }) {
  const key = 'ruralai.verification.' + user.uid
  const [until, setUntil] = useState(() => {
    try {
      return Math.min(Number(localStorage.getItem(key)) || 0, Date.now() + 60000)
    } catch {
      return 0
    }
  })
  const [now, setNow] = useState(Date.now)
  const [pending, setPending] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const started = useRef(false)
  const needsFirstLink = !sendOnMount && !until
  const seconds = Math.max(0, Math.ceil((until - now) / 1000))

  useEffect(() => {
    function syncCooldown(event: StorageEvent) {
      if (event.key === key && event.newValue) {
        setNow(Date.now())
        setUntil(Math.min(Number(event.newValue) || 0, Date.now() + 60000))
      }
    }
    window.addEventListener('storage', syncCooldown)
    return () => window.removeEventListener('storage', syncCooldown)
  }, [key])

  useEffect(() => {
    if (until <= Date.now()) return
    const timer = window.setInterval(() => {
      setNow(Date.now())
      if (Date.now() >= until) window.clearInterval(timer)
    }, 500)
    return () => window.clearInterval(timer)
  }, [until])

  const send = useCallback(async () => {
    if (until > Date.now()) return
    setPending('send')
    setError('')
    setNotice('')
    const start = Date.now()
    setNow(start)
    setUntil(start + 60000)
    try {
      localStorage.setItem(key, String(start + 60000))
    } catch {
      /* Use in-memory cooldown. */
    }
    try {
      await sendEmailVerification(user)
      setNotice('Verification email sent. Check your inbox and spam folder.')
    } catch (err) {
      setError(
        err instanceof FirebaseError && err.code === 'auth/too-many-requests'
          ? 'Too many attempts. Wait a few minutes before requesting another link.'
          : 'Could not send the email. Check the address and your connection, then try again.',
      )
    } finally {
      setPending('')
    }
  }, [key, until, user])

  useEffect(() => {
    if (sendOnMount && !started.current) {
      started.current = true
      void send()
    }
  }, [sendOnMount, send])

  async function check() {
    setPending('check')
    setError('')
    setNotice('')
    try {
      await user.reload()
      if (!user.emailVerified) {
        setError('Email not verified yet. Open the latest link, then check again.')
        return
      }
      // The refreshed ID token also notifies the session gate in main.tsx.
      const token = await user.getIdTokenResult(true)
      if (token.claims.email_verified !== true)
        setError('Verification is still updating. Check again shortly.')
    } catch {
      setError('Could not check verification. Check your connection or sign in again.')
    } finally {
      setPending('')
    }
  }

  return (
    <AuthPanel>
      <section className="w-full min-w-0">
        <MailCheck className="text-teal mb-3 size-8" aria-hidden />
        <h1 className="text-3xl font-bold tracking-tight">Verify your email</h1>
        <p className="mt-3 text-muted">
          {needsFirstLink
            ? 'Request a verification link below for '
            : 'Open the verification link sent to '}
          <strong className="wrap-anywhere">{user.email}</strong>. Choose <b>Complete verification</b>{' '}
          on the Firebase page, then return here and check verification.
        </p>
        <p className="mt-3 text-sm text-muted">
          Missing or expired link? Request a new email below. Only use the latest link.
        </p>
        {notice && (
          <p className="mt-4 text-sm text-teal" role="status">
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className="error mt-4">
            {error}
          </p>
        )}
        <button className="primary w-full mt-6" disabled={!!pending} onClick={check}>
          {pending === 'check' ? 'Checking…' : 'Check verification'}
        </button>
        <button
          className="secondary w-full mt-3"
          disabled={!!pending || seconds > 0}
          onClick={send}
        >
          {pending === 'send'
            ? 'Sending…'
            : seconds
              ? 'Resend in ' + seconds + 's'
              : needsFirstLink
                ? 'Send verification email'
                : 'Resend verification email'}
        </button>
        <button
          className="block mx-auto mt-5 font-semibold text-sm text-teal hover:underline"
          onClick={() =>
            client!.auth.signOut().catch(() => setError('Could not sign out. Try again.'))
          }
        >
          Sign out
        </button>
      </section>
    </AuthPanel>
  )
}
