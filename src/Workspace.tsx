import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Check, ListChecks, ListPlus, LogOut, Menu, Pencil, Plus, Trash2, X } from 'lucide-react'
import { workspaceApi, type Data, type Task } from './api'
import { client } from './firebase'
import { ThemeToggle } from './Theme'
import { Brand, Fields } from './Brand'
import { Dialog, Prompt, type Action } from './Dialog'

function TaskGroup({
  done,
  tasks,
  busy,
  toggle,
  prompt,
}: {
  done: boolean
  tasks: Task[]
  busy: boolean
  toggle: (task: Task) => void
  prompt: (action: Action) => void
}) {
  if (!tasks.length) return null
  return (
    <section className="mt-9">
      <h2 className="mb-2 flex gap-2 items-center text-sm font-bold text-muted">
        {done ? 'Completed' : 'Open'} <span className="count">{tasks.length}</span>
      </h2>
      <ul>
        {tasks.map((task) => (
          <li key={task.id} className="task flex items-center">
            <label className="flex flex-1 items-center gap-3 py-4 cursor-pointer min-w-0">
              <input
                className="peer sr-only"
                type="checkbox"
                checked={done}
                onChange={() => toggle(task)}
                disabled={busy}
              />
              <span className="box peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4">
                {done && <Check />}
              </span>
              <span className={done ? 'wrap-anywhere text-muted line-through' : 'wrap-anywhere'}>
                {task.title}
              </span>
            </label>
            <button
              className="icon"
              aria-label={`Edit task: ${task.title}`}
              title="Edit task"
              disabled={busy}
              onClick={() => prompt({ title: 'Edit task', id: task.id, value: task.title })}
            >
              <Pencil />
            </button>
            <button
              className="icon remove"
              aria-label={`Delete task: ${task.title}`}
              title="Delete task"
              disabled={busy}
              onClick={() => prompt({ title: 'Delete task', id: task.id, value: task.title })}
            >
              <Trash2 />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function Workspace({ uid, email }: { uid: string; email: string }) {
  const api = useMemo(() => workspaceApi(uid), [uid])
  const [data, setData] = useState<Data>()
  const [selected, setSelected] = useState('')
  const [drawer, setDrawer] = useState(false)
  const [action, setAction] = useState<Action>()
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const request = useRef<AbortController | null>(null)
  const input = useRef<HTMLInputElement>(null)

  const refresh = useCallback(async () => {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setError('')
    try {
      const next = await api.loadWorkspace()
      if (controller.signal.aborted) return
      setData(next)
      setSelected((id) => (next.lists.some((l) => l.id === id) ? id : (next.lists[0]?.id ?? '')))
    } catch {
      if (!controller.signal.aborted)
        setError('Could not load your workspace. Check your connection and retry.')
    }
  }, [api])

  useEffect(() => {
    void refresh()
    return () => request.current?.abort()
  }, [refresh])
  useEffect(() => {
    function onFocus() {
      if (!busy && !action && !draft && !error) void refresh()
    }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [busy, action, draft, error, refresh])

  const lists = data?.lists ?? []
  const tasks = data?.tasks ?? []
  const list = lists.find((l) => l.id === selected)
  const current = tasks.filter((t) => t.listId === selected)
  const counts = new Map<string, number>()
  for (const task of tasks) {
    if (!task.completed) counts.set(task.listId, (counts.get(task.listId) ?? 0) + 1)
  }

  function selectList(id: string) {
    setSelected(id)
    if (id !== selected) setDraft('')
    setDrawer(false)
  }

  function prompt(next: Action) {
    setDrawer(false)
    setError('')
    setAction(next)
  }

  async function mutate(operation: () => Promise<void>) {
    if (busy) return
    request.current?.abort()
    setBusy(true)
    setError('')
    try {
      await operation()
      setAction(undefined)
    } catch {
      setError('Could not save this change. Check your connection or refresh the list.')
    } finally {
      setBusy(false)
    }
  }

  async function updateTask(id: string, changes: { title: string } | { completed: boolean }) {
    await api.changeTask(selected, id, changes)
    setData({
      lists,
      tasks: tasks.map((t) => (t.id === id && t.listId === selected ? { ...t, ...changes } : t)),
    })
  }

  async function save(value: string) {
    if (!action) return
    switch (action.title) {
      case 'New list': {
        const created = await api.addList(value)
        setData({ lists: [...lists, created], tasks })
        selectList(created.id)
        break
      }
      case 'Rename list': {
        await api.renameList(action.id, value)
        setData({
          lists: lists.map((l) => (l.id === action.id ? { ...l, name: value } : l)),
          tasks,
        })
        break
      }
      case 'Delete list': {
        await api.removeList(action.id)
        const remaining = lists.filter((l) => l.id !== action.id)
        setData({ lists: remaining, tasks: tasks.filter((t) => t.listId !== action.id) })
        selectList(remaining[0]?.id ?? '')
        break
      }
      case 'Edit task':
        return updateTask(action.id, { title: value })
      case 'Delete task':
        await api.removeTask(selected, action.id)
        setData({ lists, tasks: tasks.filter((t) => t.listId !== selected || t.id !== action.id) })
    }
  }

  async function signOut() {
    setDrawer(false)
    setBusy(true)
    try {
      await client!.auth.signOut()
    } catch {
      setError('Sign-out failed. Check your connection and sign out again.')
    } finally {
      setBusy(false)
    }
  }

  const sidebar = (
    <aside className="sidebar">
      <div className="flex justify-between items-center px-2">
        <Brand />
        <div className="hidden md:block">
          <ThemeToggle />
        </div>
        <button
          className="icon md:hidden"
          aria-label="Close lists"
          onClick={() => setDrawer(false)}
        >
          <X />
        </button>
      </div>
      <div className="mt-12 mb-3 px-3 text-xs font-bold tracking-[.14em] uppercase text-[#aac1ca]">
        My lists
      </div>
      <nav aria-label="My lists" className="overflow-y-auto">
        {lists.map((l) => (
          <button
            key={l.id}
            className="list-link"
            aria-current={l.id === selected ? 'page' : undefined}
            disabled={busy}
            onClick={() => selectList(l.id)}
          >
            <ListChecks />
            <span className="flex-1 wrap-anywhere">{l.name}</span>
            <span className="count">
              {counts.get(l.id) ?? 0}
              <span className="sr-only"> open</span>
            </span>
          </button>
        ))}
      </nav>
      <button
        className="list-link mt-2 text-mint"
        disabled={busy || !data}
        onClick={() => prompt({ title: 'New list' })}
      >
        <Plus /> New list
      </button>
      <div className="relative -mx-5 flex-1 overflow-hidden opacity-40">
        <Fields />
      </div>
      <div className="flex gap-2 items-center pt-5 border-t border-white/15">
        <span className="grid place-items-center rounded-full size-9 bg-[#264858] font-bold text-mint">
          {email[0]?.toUpperCase()}
        </span>
        <span className="flex-1 truncate text-sm" title={email}>
          {email}
        </span>
        <button
          className="icon"
          disabled={busy}
          aria-label="Sign out"
          title="Sign out"
          onClick={signOut}
        >
          <LogOut />
        </button>
      </div>
    </aside>
  )

  return (
    <div className="md:flex">
      <div className="hidden md:block">{sidebar}</div>
      <header className="bg-navy flex items-center justify-between px-5 py-4 md:hidden">
        <Brand />
        <div className="ml-auto mr-2">
          <ThemeToggle />
        </div>
        <button className="icon text-white" aria-label="Show lists" onClick={() => setDrawer(true)}>
          <Menu />
        </button>
      </header>
      {drawer && (
        <Dialog drawer close={() => setDrawer(false)} label="Lists">
          {sidebar}
        </Dialog>
      )}
      <main className="min-w-0 flex-1">
        <div className="max-w-[910px] mx-auto px-5 py-9 sm:px-8 md:py-20 lg:px-16">
          {error && !action && (
            <div className="error mb-5" role="alert">
              {error}{' '}
              <button className="font-bold underline" onClick={refresh}>
                Reload
              </button>
            </div>
          )}
          {!data ? (
            !error && <p role="status">Loading lists…</p>
          ) : !list ? (
            <div className="empty mt-[14vh]">
              <ListPlus />
              <h1>Create your first list</h1>
              <p>Give your tasks a place to start.</p>
              <button className="primary mt-6" onClick={() => prompt({ title: 'New list' })}>
                <Plus />
                New list
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-1 mb-7">
                <h1 className="flex-1 text-3xl lg:text-[36px] font-bold tracking-[-.04em] wrap-anywhere">
                  {list.name}
                </h1>
                <button
                  className="icon"
                  aria-label="Rename list"
                  title="Rename list"
                  disabled={busy}
                  onClick={() => prompt({ title: 'Rename list', id: list.id, value: list.name })}
                >
                  <Pencil />
                </button>
                <button
                  className="icon remove"
                  aria-label="Delete list"
                  title="Delete list"
                  disabled={busy}
                  onClick={() => prompt({ title: 'Delete list', id: list.id, value: list.name })}
                >
                  <Trash2 />
                </button>
              </div>
              <form
                className="composer"
                onSubmit={(e) => {
                  e.preventDefault()
                  if (!draft.trim()) return
                  void mutate(async () => {
                    const added = await api.addTask(selected, draft.trim())
                    setData({ lists, tasks: [...tasks, added] })
                    setDraft('')
                    input.current?.focus()
                  })
                }}
              >
                <input
                  aria-label="New task"
                  placeholder="Add a task…"
                  ref={input}
                  maxLength={500}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  readOnly={busy}
                  required
                />
                <button className="primary" disabled={busy || !draft.trim()}>
                  <Plus />
                  Add
                </button>
              </form>
              {!current.length && (
                <div className="empty mt-16">
                  <ListChecks />
                  <h2>No tasks yet</h2>
                  <p>Add a task above to get started.</p>
                </div>
              )}
              {[false, true].map((done) => (
                <TaskGroup
                  key={String(done)}
                  done={done}
                  tasks={current.filter((t) => t.completed === done)}
                  busy={busy}
                  prompt={prompt}
                  toggle={(task) =>
                    mutate(() => updateTask(task.id, { completed: !task.completed }))
                  }
                />
              ))}
            </>
          )}
        </div>
      </main>
      {action && (
        <Prompt
          action={action}
          busy={busy}
          error={error}
          save={(text) => mutate(() => save(text))}
          close={() => {
            if (!busy) {
              setAction(undefined)
              setError('')
            }
          }}
        />
      )}
    </div>
  )
}
