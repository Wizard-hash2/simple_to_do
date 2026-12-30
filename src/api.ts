import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore/lite'
import { client } from './firebase'

export type List = { id: string; name: string }
export type Task = { id: string; listId: string; title: string; completed: boolean }
export type Data = { lists: List[]; tasks: Task[] }

// Bind every operation to the user who mounted this workspace. Firestore
// independently checks the UID in the document path against the signed token.
export function workspaceApi(uid: string) {
  if (!client) throw new Error('Missing Firebase configuration')
  const { db } = client
  const lists = collection(db, 'users', uid, 'lists')
  const tasks = (listId: string) => collection(lists, listId, 'tasks')

  async function loadWorkspace(): Promise<Data> {
    const result = await getDocs(query(lists, orderBy('createdAt')))
    const names = result.docs.map((row) => ({ id: row.id, name: row.get('name') as string }))
    const groups = await Promise.all(
      names.map(async (list) => {
        const rows = await getDocs(query(tasks(list.id), orderBy('createdAt')))
        return rows.docs.map((row) => ({
          id: row.id,
          listId: list.id,
          title: row.get('title') as string,
          completed: row.get('completed') as boolean,
        }))
      }),
    )
    return { lists: names, tasks: groups.flat() }
  }

  async function addList(name: string) {
    const ref = await addDoc(lists, { name, createdAt: serverTimestamp() })
    return { id: ref.id, name }
  }

  async function removeList(id: string) {
    // Firestore does not cascade subcollection deletes. Re-read the children
    // immediately before committing the list and task deletions together.
    const children = await getDocs(tasks(id))
    const batch = writeBatch(db)
    for (const task of children.docs) batch.delete(task.ref)
    batch.delete(doc(lists, id))
    await batch.commit()
  }

  async function addTask(listId: string, title: string) {
    const ref = await addDoc(tasks(listId), {
      title,
      completed: false,
      createdAt: serverTimestamp(),
    })
    return { id: ref.id, listId, title, completed: false }
  }

  return {
    loadWorkspace,
    addList,
    removeList,
    addTask,
    renameList: (id: string, name: string) => updateDoc(doc(lists, id), { name }),
    changeTask: (listId: string, id: string, fields: Partial<Pick<Task, 'title' | 'completed'>>) =>
      updateDoc(doc(tasks(listId), id), fields),
    removeTask: (listId: string, id: string) => deleteDoc(doc(tasks(listId), id)),
  }
}
