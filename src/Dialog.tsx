import { useEffect, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'

export function Dialog({
  children,
  close,
  label,
  drawer = false,
}: {
  children: ReactNode
  close: () => void
  label: string
  drawer?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    el.querySelector('input')?.select()
    return () => el.close()
  }, [])
  return (
    <dialog
      className={drawer ? 'drawer' : 'prompt'}
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      {children}
    </dialog>
  )
}

export type Action =
  | { title: 'New list' }
  | {
      title: 'Rename list' | 'Delete list' | 'Edit task' | 'Delete task'
      id: string
      value: string
    }

export function Prompt({
  action,
  close,
  save,
  busy,
  error,
}: {
  action: Action
  close: () => void
  save: (value: string) => void
  busy: boolean
  error: string
}) {
  const deleting = action.title === 'Delete list' || action.title === 'Delete task'
  const [text, setText] = useState('value' in action ? action.value : '')
  const task = action.title === 'Edit task'
  return (
    <Dialog close={close} label={action.title}>
      <form
        className="p-6 sm:p-8"
        onSubmit={(e) => {
          e.preventDefault()
          if (text.trim()) save(text.trim())
        }}
      >
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-2xl font-bold tracking-tight">
            {action.title}
            {deleting && '?'}
          </h2>
          <button type="button" className="icon" aria-label="Close" disabled={busy} onClick={close}>
            <X />
          </button>
        </div>
        {deleting ? (
          <p className="wrap-anywhere">
            “{text}”{action.title === 'Delete list' && ' and all its tasks'} will be permanently
            deleted.
          </p>
        ) : (
          <>
            <label htmlFor="value">{task ? 'Task text' : 'List name'}</label>
            <input
              id="value"
              className="field w-full"
              required
              maxLength={task ? 500 : 100}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </>
        )}
        {error && (
          <p className="error mt-4" role="alert">
            {error}
          </p>
        )}
        <div className="mt-7 flex gap-3 justify-end">
          <button className="secondary" type="button" onClick={close} disabled={busy}>
            Cancel
          </button>
          <button className={deleting ? 'danger' : 'primary'} disabled={busy || !text.trim()}>
            {busy
              ? 'Saving…'
              : deleting
                ? action.title
                : action.title === 'New list'
                  ? 'Create list'
                  : 'Save changes'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
