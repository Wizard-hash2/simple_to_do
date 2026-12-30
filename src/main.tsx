import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { onAuthStateChanged, type User } from 'firebase/auth'
import '@fontsource-variable/dm-sans/index.css'
import './styles.css'
import { client } from './firebase'
import { Auth } from './Auth'
import { Workspace } from './Workspace'

function App() {
  const [user, setUser] = useState<User | null>()
  useEffect(() => {
    function route(next: User | null) {
      window.history.replaceState(null, '', next ? '/' : '/login')
      setUser(next)
    }
    if (!client) return route(null)
    return onAuthStateChanged(client.auth, route)
  }, [])

  if (user === undefined)
    return (
      <p className="m-10 text-center" role="status">
        Opening workspace…
      </p>
    )
  return user ? <Workspace key={user.uid} uid={user.uid} email={user.email ?? ''} /> : <Auth />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
