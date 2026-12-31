import { Moon, Sun } from 'lucide-react'
import { useSyncExternalStore } from 'react'

const key = 'ruralai.theme'
const system = window.matchMedia('(prefers-color-scheme: dark)')
function preference() {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function apply(value: string | null) {
  document.documentElement.dataset.theme =
    value === 'dark' || value === 'light' ? value : system.matches ? 'dark' : 'light'
  window.dispatchEvent(new Event('themechange'))
}
apply(preference())
system.addEventListener('change', () => apply(preference()))
window.addEventListener('storage', (e) => {
  if (e.key === key || e.key === null) apply(preference())
})

function subscribe(update: () => void) {
  window.addEventListener('themechange', update)
  return () => window.removeEventListener('themechange', update)
}
export function ThemeToggle() {
  const dark = useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.theme === 'dark',
  )
  const next = dark ? 'light' : 'dark'
  const label = 'Switch to ' + next + ' mode'
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="icon theme-toggle"
      onClick={() => {
        try {
          localStorage.setItem(key, next)
        } catch {
          /* Preference lasts for this tab. */
        }
        apply(next)
      }}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  )
}
