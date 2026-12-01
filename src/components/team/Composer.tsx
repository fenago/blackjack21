import { SendHorizontal } from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Button } from '@/components/ui/button'

/**
 * Message box. Enter sends, Shift+Enter adds a line (IME composition is respected).
 * `onSend` resolves true when the message went out; on false the text stays so nothing is lost.
 */
export function Composer({
  persona,
  disabledReason,
  onSend,
}: {
  persona: string
  disabledReason?: string | null
  onSend: (text: string) => Promise<boolean>
}) {
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const ref = useRef<HTMLTextAreaElement>(null)
  const id = useId()
  const disabled = !!disabledReason

  // Grow with the content up to ~6 lines.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`
  }, [text])

  const send = async () => {
    const t = text.trim()
    if (!t || sending || disabled) return
    setSending(true)
    const ok = await onSend(t)
    setSending(false)
    if (ok) setText('')
    ref.current?.focus({ preventScroll: true })
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      void send()
    }
  }

  return (
    <form
      className="flex flex-col gap-1.5 border-t border-border-subtle p-3 md:px-5"
      onSubmit={(e) => {
        e.preventDefault()
        void send()
      }}
    >
      <label htmlFor={id} className="sr-only">
        Message {persona}
      </label>
      <div className="flex items-end gap-2">
        <textarea
          ref={ref}
          id={id}
          rows={1}
          value={text}
          disabled={disabled}
          aria-describedby={`${id}-hint`}
          placeholder={disabled ? '' : `Message ${persona}…`}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          className="team-input min-h-11 flex-1 resize-none px-3 py-2.5 text-body disabled:opacity-60"
          data-testid="composer"
        />
        <Button type="submit" variant="primary" size="icon" aria-label={`Send to ${persona}`} disabled={disabled || sending || !text.trim()}>
          <SendHorizontal aria-hidden className="size-5" />
        </Button>
      </div>
      <p id={`${id}-hint`} className="text-footnote text-fg-muted">
        {disabledReason ?? (
          <>
            <span className="hidden md:inline">Enter to send · Shift+Enter for a new line · </span>Educational project, no real-money advice.
          </>
        )}
      </p>
    </form>
  )
}
