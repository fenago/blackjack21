import { useEffect } from 'react'
import type { Action } from '@/types'

const KEY_ACTION: Record<string, Action> = { h: 'hit', s: 'stand', d: 'double', p: 'split', r: 'surrender' }

const isTyping = (el: Element | null) =>
  !!el && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement || (el as HTMLElement).isContentEditable)

export interface ShortcutHandlers {
  onAction?: (a: Action) => void
  onDeal?: () => void
  onSkip?: () => void
  onHelp?: () => void
}

/**
 * Global keyboard shortcuts (AC-KEY-01..04). Case-insensitive; ignored with Ctrl/Cmd/Alt, while typing
 * in a field, or while a sheet is open. Space/Enter deal only when focus is on the body/table (focused
 * buttons keep their native behaviour).
 */
export function useShortcuts({ onAction, onDeal, onSkip, onHelp }: ShortcutHandlers) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return
      if (document.querySelector('[role="dialog"]')) return
      const target = document.activeElement
      if (isTyping(target)) return
      if (e.key === '?' && onHelp) {
        e.preventDefault()
        onHelp()
        return
      }
      const k = e.key.toLowerCase()
      if (KEY_ACTION[k] && onAction) {
        e.preventDefault()
        onAction(KEY_ACTION[k])
        return
      }
      if ((e.key === ' ' || e.key === 'Enter') && (onDeal || onSkip)) {
        const interactive = target && target !== document.body && target.closest('button, a, [role="button"], [role="switch"], [role="radio"], input, select, textarea')
        if (onSkip) onSkip()
        if (interactive) return
        e.preventDefault()
        onDeal?.()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onAction, onDeal, onSkip, onHelp])
}
