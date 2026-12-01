import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Sheet / Dialog (Radix Dialog): focus trap, Esc to close, focus returns to the opener.
 * Glass-3 surface over a scrim. Side sheet on desktop, bottom sheet on phone.
 * Enter motion uses tw-animate-css classes whose durations read --motion-dur-* (neutral under reduced motion).
 */
export const Sheet = DialogPrimitive.Root
export const SheetTrigger = DialogPrimitive.Trigger
export const SheetClose = DialogPrimitive.Close

export function SheetContent({
  className,
  children,
  title,
  description,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & { title: string; description?: ReactNode }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        className="scrim fixed inset-0 z-50 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 duration-(--motion-dur-base)"
      />
      <DialogPrimitive.Content
        data-motion-state="idle"
        className={cn(
          'glass-3 fixed z-50 flex max-h-[90dvh] flex-col gap-4 overflow-y-auto p-6 outline-none',
          'inset-x-0 bottom-0 rounded-b-none pb-[calc(1.5rem+env(safe-area-inset-bottom))]',
          'md:inset-x-auto md:top-4 md:right-4 md:bottom-4 md:w-[420px] md:rounded-b-xl md:pb-6',
          'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 duration-(--motion-dur-base)',
          className,
        )}
        {...props}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <DialogPrimitive.Title className="text-title-2 text-fg">{title}</DialogPrimitive.Title>
            {description ? (
              <DialogPrimitive.Description className="text-callout font-normal text-fg-muted">{description}</DialogPrimitive.Description>
            ) : (
              <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
            )}
          </div>
          <DialogPrimitive.Close className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-fg hover:bg-border-subtle">
            <X aria-hidden className="size-5" />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        </div>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}
