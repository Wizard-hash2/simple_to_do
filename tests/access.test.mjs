import { followLink } from './verify-emulator.mjs'
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApp, deleteApp } from 'firebase/app'
import {
  initializeAuth,
  sendEmailVerification,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  inMemoryPersistence,
  signOut,
} from 'firebase/auth'
import {
  setLogLevel,
  getFirestore,
  connectFirestoreEmulator,
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore/lite'

setLogLevel('silent')
const env = process.env
const hosted = process.argv.includes('--hosted')
if (hosted) {
  assert(
    env.VITE_FIREBASE_PROJECT_ID && env.TEST_TARGET_PROJECT_ID === env.VITE_FIREBASE_PROJECT_ID,
  )
  assert(!env.FIRESTORE_EMULATOR_HOST && !env.FIREBASE_AUTH_EMULATOR_HOST)
} else {
  assert.equal(env.GCLOUD_PROJECT, 'demo-ruralai')
  assert.equal(env.FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1:9099')
  assert.equal(env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8080')
}

const config = hosted
  ? {
      projectId: env.TEST_TARGET_PROJECT_ID,
      apiKey: env.VITE_FIREBASE_API_KEY,
      appId: env.VITE_FIREBASE_APP_ID,
    }
  : { projectId: 'demo-ruralai', apiKey: 'demo-key', appId: 'demo-ruralai-app' }

function session(tag) {
  const app = initializeApp(config, tag)
  const auth = initializeAuth(app, { persistence: inMemoryPersistence })
  const db = getFirestore(app)
  if (!hosted) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
  }
  return { app, auth, db }
}

const anonymous = session('anonymous')
const users = [session('A'), session('B')]
const newList = () => ({ name: 'QA isolation check', createdAt: serverTimestamp() })
const newTask = () => ({ title: 'QA task', completed: false, createdAt: serverTimestamp() })
const denied = (operation) => assert.rejects(operation, { code: 'permission-denied' })

before(async () => {
  for (const user of users) {
    const tag = user.app.name
    const result = hosted
      ? await signInWithEmailAndPassword(
          user.auth,
          env['TEST_EMAIL_' + tag],
          env['TEST_PASSWORD_' + tag],
        )
      : await createUserWithEmailAndPassword(
          user.auth,
          crypto.randomUUID() + '@example.com',
          crypto.randomUUID(),
        )
    user.uid = result.user.uid
    if (!hosted) {
      await sendEmailVerification(result.user)
      await followLink(result.user.email)
      await result.user.reload()
    }
    assert.equal(
      (await result.user.getIdTokenResult(true)).claims.email_verified,
      true,
      'QA accounts must have verified email before running isolation tests',
    )
  }
  assert.notEqual(users[0].uid, users[1].uid)
  for (const user of users) {
    user.list = doc(collection(user.db, 'users', user.uid, 'lists'))
    user.task = doc(collection(user.list, 'tasks'))
    await setDoc(user.list, newList())
    await setDoc(user.task, newTask())
  }
})

after(async () => {
  for (const user of users) {
    if (user.task) await deleteDoc(user.task)
    if (user.list) await deleteDoc(user.list)
    await signOut(user.auth)
  }
  await Promise.all([...users, anonymous].map((s) => deleteApp(s.app)))
})

async function checkAccess(db, target) {
  const list = doc(db, target.list.path)
  const task = doc(db, target.task.path)
  for (const ref of [list, task]) {
    await denied(getDoc(ref))
    await denied(getDocs(ref.parent))
    await denied(deleteDoc(ref))
  }
  await denied(updateDoc(list, { name: 'Forbidden' }))
  await denied(updateDoc(task, { completed: true }))
  await denied(setDoc(doc(list.parent), newList()))
  await denied(setDoc(doc(task.parent), newTask()))
}

test('signed-out clients cannot read, query, add, change or delete data', async () => {
  await checkAccess(anonymous.db, users[0])
})
for (const [i, user] of users.entries()) {
  test(
    'account ' + user.app.name + ' cannot access the other user by document or collection path',
    async () => {
      await checkAccess(user.db, users[1 - i])
      assert.equal((await getDoc(user.list)).data().name, 'QA isolation check')
      assert.equal((await getDoc(user.task)).data().completed, false)
    },
  )
}

test('rules deny malformed fields, changes to creation time, and orphan tasks', async () => {
  const { list, task } = users[0]
  await denied(updateDoc(list, { name: '  ' }))
  await denied(updateDoc(list, { name: 'x'.repeat(101) }))
  await denied(updateDoc(task, { title: 'x'.repeat(501) }))
  await denied(updateDoc(task, { completed: 1 }))
  await denied(updateDoc(task, { owner: users[1].uid }))
  await denied(updateDoc(task, { createdAt: 0 }))
  await denied(setDoc(doc(collection(doc(list.parent), 'tasks')), newTask()))
})

test('owners can rename, edit, complete, reopen and delete list and task together', async () => {
  const { list, task, db } = users[0]
  await updateDoc(list, { name: 'Renamed' })
  await updateDoc(task, { title: 'Edited', completed: true })
  assert.equal((await getDoc(list)).data().name, 'Renamed')
  assert.equal((await getDoc(task)).data().title, 'Edited')
  assert.equal((await getDoc(task)).data().completed, true)
  await updateDoc(task, { completed: false })
  assert.equal((await getDoc(task)).data().completed, false)
  const batch = writeBatch(db)
  batch.delete(task)
  batch.delete(list)
  await batch.commit()
  assert.equal((await getDoc(list)).exists(), false)
  await denied(getDoc(task))
  assert.equal((await getDoc(users[1].task)).exists(), true)
})

test(
  'unverified users are denied even under their own UID, then gain access with a fresh verified token',
  { skip: hosted },
  async () => {
    const { auth, db, app } = session('pending')
    try {
      const { user } = await createUserWithEmailAndPassword(
        auth,
        crypto.randomUUID() + '@example.com',
        crypto.randomUUID(),
      )
      const list = doc(collection(db, 'users', user.uid, 'lists'))
      const task = doc(collection(list, 'tasks'))
      await checkAccess(db, { list, task })
      await sendEmailVerification(user)
      await followLink(user.email)
      await denied(getDocs(list.parent))
      await user.reload()
      assert.equal((await user.getIdTokenResult(true)).claims.email_verified, true)
      await setDoc(list, newList())
      await setDoc(task, newTask())
      assert.equal((await getDoc(task)).data().title, 'QA task')
      await checkAccess(db, users[0])
    } finally {
      await deleteApp(app)
    }
  },
)
