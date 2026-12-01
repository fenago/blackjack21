/** Browser APIs jsdom lacks, for component tests (Nova). Import first in UI tests. */
class IO {
  cb: (entries: { isIntersecting: boolean; target: Element }[]) => void
  constructor(cb: (entries: { isIntersecting: boolean; target: Element }[]) => void) {
    this.cb = cb
  }
  observe(target: Element) {
    this.cb([{ isIntersecting: true, target }])
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
}
class RO {
  observe() {}
  unobserve() {}
  disconnect() {}
}
const g = globalThis as unknown as Record<string, unknown>
g.IntersectionObserver ??= IO
g.ResizeObserver ??= RO
if (typeof window.matchMedia !== 'function') {
  window.matchMedia = (query: string) =>
    ({
      matches: query.includes('reduced-motion'),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList
}
Element.prototype.scrollIntoView ??= function () {}
