import { initializeApp } from 'firebase/app'
import { browserLocalPersistence, connectAuthEmulator, initializeAuth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore/lite'

const local = import.meta.env.MODE === 'emulator'
const config = local
  ? {
      projectId: 'demo-ruralai',
      apiKey: 'demo-key',
      appId: 'demo-ruralai-app',
    }
  : {
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    }

function connect() {
  if (!config.apiKey || !config.projectId || !config.appId) return null
  const app = initializeApp(config)
  const auth = initializeAuth(app, { persistence: browserLocalPersistence })
  const db = getFirestore(app)
  if (local) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
  }
  return { auth, db }
}

export const client = connect()
