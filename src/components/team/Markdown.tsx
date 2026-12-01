import { Fragment, type ReactNode } from 'react'
import { parseMarkdown, type Inline } from '@/ui/team/markdown'

/** Renders the safe Markdown AST (src/ui/team/markdown.ts). Text always goes into text nodes; no innerHTML. */
function renderInline(nodes: Inline[]): ReactNode[] {
  return nodes.map((n, i) => {
    switch (n.t) {
      case 'text':
        return <Fragment key={i}>{n.v}</Fragment>
      case 'code':
        return (
          <code key={i} className="md-code-inline">
            {n.v}
          </code>
        )
      case 'strong':
        return <strong key={i}>{renderInline(n.c)}</strong>
      case 'link':
        return (
          <a key={i} href={n.href} target="_blank" rel="noopener noreferrer" className="text-info underline underline-offset-2 hover:no-underline">
            {renderInline(n.c)}
          </a>
        )
    }
  })
}

function renderMarkdown(src: string): ReactNode {
  return parseMarkdown(src).map((b, i) => {
    switch (b.t) {
      case 'p':
        return (
          <p key={i}>
            {b.lines.map((l, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                {renderInline(l)}
              </Fragment>
            ))}
          </p>
        )
      case 'heading':
        return (
          <p key={i} className="font-semibold">
            {renderInline(b.c)}
          </p>
        )
      case 'ul':
        return (
          <ul key={i} className="list-disc pl-5">
            {b.items.map((it, j) => (
              <li key={j}>{renderInline(it)}</li>
            ))}
          </ul>
        )
      case 'ol':
        return (
          <ol key={i} className="list-decimal pl-5" start={b.start}>
            {b.items.map((it, j) => (
              <li key={j}>{renderInline(it)}</li>
            ))}
          </ol>
        )
      case 'code':
        return (
          <pre key={i} className="md-code-block" tabIndex={0} aria-label={b.lang ? `${b.lang} code` : 'Code'}>
            <code>{b.v}</code>
          </pre>
        )
    }
  })
}

export function Markdown({ text, className }: { text: string; className?: string }) {
  return <div className={['md flex flex-col gap-2', className].filter(Boolean).join(' ')}>{renderMarkdown(text)}</div>
}
