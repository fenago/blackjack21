import { Fragment, type ReactNode } from 'react'

/**
 * Tiny, safe Markdown for agent chat (no dependency, no innerHTML).
 * Parses into a small AST and renders React elements, so every character of input ends up as a
 * text node (React escapes it). Supported: paragraphs (single newlines become <br>), headings
 * (rendered as bold lines, no document outline), - / * / 1. lists, ``` fenced code, `inline code`,
 * **bold**, __bold__, [links](https://...). Links are kept only for http(s) and mailto URLs.
 */

export type Inline =
  | { t: 'text'; v: string }
  | { t: 'code'; v: string }
  | { t: 'strong'; c: Inline[] }
  | { t: 'link'; href: string; c: Inline[] }

export type Block =
  | { t: 'p'; lines: Inline[][] }
  | { t: 'heading'; c: Inline[] }
  | { t: 'ul' | 'ol'; items: Inline[][]; start?: number }
  | { t: 'code'; lang: string; v: string }

const SAFE_URL = /^(https?:\/\/|mailto:)[^\s<>"'`]+$/i

export function safeHref(url: string): string | null {
  const u = url.trim()
  return SAFE_URL.test(u) ? u : null
}

export function parseInline(s: string): Inline[] {
  const out: Inline[] = []
  let buf = ''
  const flush = () => {
    if (buf) out.push({ t: 'text', v: buf })
    buf = ''
  }
  let i = 0
  while (i < s.length) {
    const ch = s[i]
    if (ch === '`') {
      const j = s.indexOf('`', i + 1)
      if (j > i + 1) {
        flush()
        out.push({ t: 'code', v: s.slice(i + 1, j) })
        i = j + 1
        continue
      }
    }
    if ((ch === '*' || ch === '_') && s[i + 1] === ch) {
      const mark = ch + ch
      const j = s.indexOf(mark, i + 2)
      if (j > i + 2) {
        flush()
        out.push({ t: 'strong', c: parseInline(s.slice(i + 2, j)) })
        i = j + 2
        continue
      }
    }
    if (ch === '[') {
      const m = /^\[([^\]\n]+)\]\(([^)\s]+)\)/.exec(s.slice(i))
      if (m) {
        flush()
        const href = safeHref(m[2])
        const label = parseInline(m[1])
        if (href) out.push({ t: 'link', href, c: label })
        else out.push(...label, { t: 'text', v: ` (${m[2]})` })
        i += m[0].length
        continue
      }
    }
    buf += ch
    i++
  }
  flush()
  return out
}

const UL = /^\s*[-*+]\s+(.*)$/
const OL = /^\s*(\d{1,9})[.)]\s+(.*)$/
const FENCE = /^\s*```\s*([\w+-]*)\s*$/
const HEADING = /^\s*#{1,6}\s+(.*)$/

export function parseMarkdown(src: string): Block[] {
  const lines = src.replace(/\r\n?/g, '\n').split('\n')
  const blocks: Block[] = []
  let para: Inline[][] = []
  const endPara = () => {
    if (para.length) blocks.push({ t: 'p', lines: para })
    para = []
  }
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    const fence = FENCE.exec(line)
    if (fence) {
      endPara()
      const body: string[] = []
      i++
      while (i < lines.length && !FENCE.test(lines[i])) body.push(lines[i++])
      i++ // closing fence (or end of input: an unclosed fence still renders as code)
      blocks.push({ t: 'code', lang: fence[1], v: body.join('\n') })
      continue
    }
    if (!line.trim()) {
      endPara()
      i++
      continue
    }
    const h = HEADING.exec(line)
    if (h) {
      endPara()
      blocks.push({ t: 'heading', c: parseInline(h[1]) })
      i++
      continue
    }
    if (UL.test(line) || OL.test(line)) {
      endPara()
      const ordered = !UL.test(line)
      const start = ordered ? Number(OL.exec(line)?.[1] ?? 1) : undefined
      const items: Inline[][] = []
      while (i < lines.length) {
        const m = ordered ? OL.exec(lines[i]) : UL.exec(lines[i])
        if (m) {
          items.push(parseInline(ordered ? m[2] : m[1]))
          i++
        } else if (lines[i].trim() && /^\s{2,}/.test(lines[i]) && items.length) {
          // indented continuation line
          items[items.length - 1].push({ t: 'text', v: ' ' }, ...parseInline(lines[i].trim()))
          i++
        } else break
      }
      blocks.push(ordered ? { t: 'ol', items, start } : { t: 'ul', items })
      continue
    }
    para.push(parseInline(line))
    i++
  }
  endPara()
  return blocks
}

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

export function renderMarkdown(src: string): ReactNode {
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
