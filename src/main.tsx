import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { onIdTokenChanged, type User } from 'firebase/auth'
import '@fontsource-variable/dm-sans/index.css'
import './styles.css'
import { client } from './firebase'
import { Auth } from './Auth'
import { VerifyEmail } from './VerifyEmail'
import { Workspace } from './Workspace'

type Session = { user: User; verified: boolean }

function App() {
  const [session, setSession] = useState<Session | null>()
  const [registered, setRegistered] = useState('')
  useEffect(() => {
    let version = 0
    function route(next: Session | null) {
      window.history.replaceState(null, '', next ? '/' : '/login')
      setSession(next)
      if (!next) setRegistered('')
    }
    if (!client) return route(null)
    const stop = onIdTokenChanged(client.auth, async (user) => {
      const current = ++version
      if (!user) return route(null)
      const token = await user.getIdTokenResult().catch(() => null)
      if (current === version) route({ user, verified: token?.claims.email_verified === true })
    })
    return () => {
      version++
      stop()
    }
  }, [])
  if (session === undefined)
    return (
      <p className="m-10 text-center" role="status">
        Opening workspace…
      </p>
    )
  if (!session) return <Auth onRegistered={setRegistered} />
  const { user, verified } = session
  if (!verified)
    return <VerifyEmail key={user.uid} user={user} sendOnMount={registered === user.uid} />
  return <Workspace key={user.uid} uid={user.uid} email={user.email ?? ''} />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
