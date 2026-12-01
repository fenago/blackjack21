import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/**
 * shadcn-style Button (hand-built, Lumen tokens). Press scale uses --motion-press-scale, which
 * theme.css sets to 1 under reduced motion, so reduced users get a colour/outline change only.
 */
export const buttonVariants = cva(
  [
    'relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-md font-semibold',
    'transition-[background-color,color,border-color,opacity,transform] duration-(--motion-dur-fast) ease-standard',
    'active:scale-(--motion-press-scale) disabled:active:scale-100',
    'disabled:cursor-not-allowed aria-disabled:cursor-not-allowed',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0',
  ].join(' '),
  {
    variants: {
      variant: {
        primary:
          'bg-accent text-accent-contrast shadow-button hover:bg-accent-hover active:bg-accent-pressed disabled:opacity-45 aria-disabled:opacity-45',
        glass:
          'border border-glass-border bg-glass-1 text-fg hover:border-border-strong disabled:[&>*]:opacity-45 aria-disabled:[&>*]:opacity-45',
        outline:
          'border border-border-strong bg-transparent text-fg hover:bg-border-subtle disabled:opacity-45',
        ghost: 'bg-transparent text-fg hover:bg-border-subtle disabled:opacity-45',
        destructive: 'bg-danger-fill text-white hover:opacity-90 disabled:opacity-45',
        link: 'h-auto px-0 text-info underline underline-offset-4 hover:no-underline',
      },
      size: {
        sm: 'h-9 min-w-9 px-3 text-callout',
        md: 'h-11 min-w-11 px-4 text-body',
        lg: 'h-12 min-w-[88px] px-5 text-headline',
        xl: 'h-[52px] px-6 text-headline',
        icon: 'h-11 w-11 p-0',
      },
    },
    defaultVariants: { variant: 'glass', size: 'md' },
  },
)

export interface ButtonProps extends ComponentProps<'button'>, VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export function Button({ className, variant, size, asChild = false, type, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : 'button'
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...(asChild ? {} : { type: type ?? 'button' })}
      {...props}
    />
  )
}
