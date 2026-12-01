import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Markdown } from '@/components/team/Markdown'
import { parseInline, parseMarkdown, safeHref } from '@/ui/team/markdown'

const html = (text: string) => render(<Markdown text={text} />).container

describe('team markdown: XSS safety', () => {
  it('renders raw HTML as text, never as elements', () => {
    const c = html('<script>alert(1)</script> <img src=x onerror="alert(2)"> <b>bold?</b>')
    expect(c.querySelector('script, img, b')).toBeNull()
    expect(c.textContent).toContain('<script>alert(1)</script>')
    expect(c.innerHTML).not.toContain('<script')
    expect(c.innerHTML).toContain('&lt;img')
  })

  it('drops javascript:, data: and relative link targets but keeps the label', () => {
    for (const url of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,<script>x</script>', '/etc/passwd', 'vbscript:x']) {
      const c = html(`[click](${url})`)
      expect(c.querySelector('a')).toBeNull()
      expect(c.textContent).toContain('click')
    }
  })

  it('keeps https and mailto links, opening safely in a new tab', () => {
    const c = html('See [the preview](https://example.netlify.app/x?a=1) or [mail](mailto:a@b.co)')
    const links = c.querySelectorAll('a')
    expect(links).toHaveLength(2)
    expect(links[0].getAttribute('href')).toBe('https://example.netlify.app/x?a=1')
    expect(links[0].getAttribute('rel')).toBe('noopener noreferrer')
    expect(links[0].getAttribute('target')).toBe('_blank')
  })

  it('rejects URLs that try to break out of the attribute', () => {
    expect(safeHref('https://x.com/"onmouseover="alert(1)')).toBeNull()
    expect(safeHref('https://x.com/ok')).toBe('https://x.com/ok')
  })

  it('escapes HTML inside code spans and fenced code', () => {
    const c = html('Use `<div onclick=x>` here\n\n```html\n<iframe src="evil"></iframe>\n```')
    expect(c.querySelector('iframe, div[onclick]')).toBeNull()
    expect(c.querySelector('pre code')?.textContent).toBe('<iframe src="evil"></iframe>')
    expect(c.querySelector('p code')?.textContent).toBe('<div onclick=x>')
  })
})

describe('team markdown: formatting', () => {
  it('parses paragraphs, line breaks, bold, lists and code', () => {
    const c = html('Hello **Dr. Lee**\nsecond line\n\n- one\n- two with `code`\n\n1. first\n2. second\n\n```\nnpm test\n```')
    expect(c.querySelectorAll('p')).toHaveLength(1)
    expect(c.querySelector('p br')).not.toBeNull()
    expect(c.querySelector('strong')?.textContent).toBe('Dr. Lee')
    expect(c.querySelectorAll('ul li')).toHaveLength(2)
    expect(c.querySelectorAll('ol li')).toHaveLength(2)
    expect(c.querySelector('li code')?.textContent).toBe('code')
    expect(c.querySelector('pre')?.textContent).toBe('npm test')
  })

  it('keeps an unclosed fence as code and leaves stray markers alone', () => {
    expect(parseMarkdown('```\nopen')).toEqual([{ t: 'code', lang: '', v: 'open' }])
    expect(parseInline('2 * 3 ** nothing')).toEqual([{ t: 'text', v: '2 * 3 ** nothing' }])
  })

  it('honours an ordered list start number', () => {
    const c = html('3. three\n4. four')
    expect(c.querySelector('ol')?.getAttribute('start')).toBe('3')
  })
})
