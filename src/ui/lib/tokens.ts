/** Read a resolved CSS custom property (for canvas-based components that can't read var()). */
export function tokenHex(name: string, el: Element = document.documentElement): string {
  return getComputedStyle(el).getPropertyValue(name).trim()
}
