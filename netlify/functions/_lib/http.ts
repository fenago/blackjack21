// HTTP helpers: JSON responses, errors, passcode check, body parsing.
import { createHash, timingSafeEqual } from 'node:crypto'

export class HttpError extends Error {
  readonly status: number
  readonly extra?: Record<string, unknown>
  constructor(status: number, message: string, extra?: Record<string, unknown>) {
    super(message)
    this.status = status
    this.extra = extra
  }
}

const NO_STORE = { 'Cache-Control': 'no-store', 'Netlify-CDN-Cache-Control': 'no-store' }

export function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: NO_STORE })
}

export function errorResponse(status: number, error: string, extra?: Record<string, unknown>): Response {
  return json({ error, ...extra }, status)
}

/**
 * Constant-time passcode check. Both sides are hashed first so the comparison
 * takes the same time whatever the lengths. An unset expected passcode never matches.
 */
export function passcodeMatches(provided: string | null | undefined, expected: string | undefined): boolean {
  if (!expected || typeof provided !== 'string' || provided.length === 0) return false
  const a = createHash('sha256').update(provided, 'utf8').digest()
  const b = createHash('sha256').update(expected, 'utf8').digest()
  return timingSafeEqual(a, b)
}

export const PASSCODE_HEADER = 'x-team-passcode'

const MAX_BODY_BYTES = 64 * 1024

export async function readJsonBody(req: Request): Promise<Record<string, unknown>> {
  const text = await req.text()
  if (text.length > MAX_BODY_BYTES) throw new HttpError(413, 'Request body too large')
  if (text.trim() === '') return {}
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new HttpError(400, 'Body must be JSON')
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new HttpError(400, 'Body must be a JSON object')
  }
  return parsed as Record<string, unknown>
}

/** IDs we pass back to Anthropic: conservative charset, bounded length. */
export function assertId(value: unknown, what: string): string {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(value)) {
    throw new HttpError(400, `Invalid ${what}`)
  }
  return value
}
