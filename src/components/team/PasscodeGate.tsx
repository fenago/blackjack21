import { KeyRound } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'

/** Glass card asking for the team passcode. The page keeps it in sessionStorage (this tab only). */
export function PasscodeGate({ message, busy, onSubmit }: { message?: string | null; busy?: boolean; onSubmit: (passcode: string) => void }) {
  const [value, setValue] = useState('')
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  // The screen remounts the gate (new key) after each rejection, so the field starts empty.
  useEffect(() => input.current?.focus({ preventScroll: true }), [])
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const v = value.trim()
    if (v) onSubmit(v)
  }
  return (
    <div className="flex flex-1 items-center justify-center p-4">
      <form onSubmit={submit} className="glass-2 glass-flat flex w-full max-w-[420px] flex-col gap-4 p-6" aria-labelledby={`${id}-title`} data-testid="team-gate">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-full bg-accent-soft text-accent">
            <KeyRound aria-hidden className="size-5" />
          </span>
          <div>
            <h1 id={`${id}-title`} className="text-title-2">
              Team console
            </h1>
            <p className="text-callout font-normal text-fg-muted">Chat with Ace and the agent team.</p>
          </div>
        </div>
        {message && (
          <p role="alert" className="rounded-md bg-accent-soft px-3 py-2 text-callout text-fg">
            {message}
          </p>
        )}
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-pass`} className="text-callout">
            Team passcode
          </label>
          <input
            ref={input}
            id={`${id}-pass`}
            type="password"
            autoComplete="current-password"
            className="team-input h-11 px-3 text-body"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <p className="text-footnote text-fg-muted">Kept in this browser tab only. Closing the tab forgets it.</p>
        </div>
        <Button type="submit" variant="primary" disabled={busy || !value.trim()}>
          {busy ? 'Checking…' : 'Unlock'}
        </Button>
      </form>
    </div>
  )
}
