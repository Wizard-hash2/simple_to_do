import type { ReactNode } from 'react'
import { Brand, Fields } from './Brand'
import { ThemeToggle } from './Theme'

export function AuthPanel({ children }: { children: ReactNode }) {
  return (
    <main className="auth-page">
      <div className="auth-panel">
        <div className="relative isolate overflow-hidden bg-navy p-6 md:p-11">
          <div className="flex justify-between items-center">
            <Brand />
            <ThemeToggle />
          </div>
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
        <div className="auth-surface flex items-center bg-white px-6 py-10 sm:px-12 md:px-[12%]">
          {children}
        </div>
      </div>
    </main>
  )
}
