// Team Console HTTP API (contract: docs/architecture/team-console.md).
// One router for /api/team/*; dependencies are injected so unit tests run with mocks.
import { agentInfos, findDefinition, personaByAgentId } from './agents.ts'
import { apiErrorMessage, collect, isApiError, type ManagedAgentsApi, type SessionEvent } from './anthropic.ts'
import {
  budgetCents,
  METADATA_APP,
  missingEnv,
  MOUNT_PATH,
  redact,
  repoOf,
  type Env,
} from './config.ts'
import {
  branchNote,
  deriveStatus,
  normalizeEvents,
  sliceAfter,
  withBracketedNote,
  type RawEntry,
} from './events.ts'
import { GitHubError, isAgentBranch, type GitHubClient } from './github.ts'
import {
  assertId,
  errorResponse,
  HttpError,
  json,
  passcodeMatches,
  PASSCODE_HEADER,
  readJsonBody,
} from './http.ts'
import { isSetupComplete, isSetupOutdated, runSetup } from './setup.ts'
import { loadIds, emptyIds, type KVStore } from './store.ts'
import type { AgentDefinition, TeamIds } from './types.ts'

export interface Deps {
  env: Env
  defs: readonly AgentDefinition[]
  store: () => KVStore
  api: () => ManagedAgentsApi
  github: () => GitHubClient
  now: () => Date
  log?: (message: string) => void
}

const MAX_MESSAGE_CHARS = 20_000
const CHILD_EVENT_TYPES = new Set([
  'agent.tool_use',
  'agent.mcp_tool_use',
  'agent.tool_result',
  'agent.mcp_tool_result',
  'session.error',
])
/** Child threads idle for longer than this before the cursor are not re-read. */
const CHILD_THREAD_SLACK_MS = 120_000

// ---------------------------------------------------------------------------
// Branch naming
// ---------------------------------------------------------------------------

/** agent/<yyyymmdd-hhmm>-<slug>, UTC. */
export function branchName(slug: string, date: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  const stamp =
    `${date.getUTCFullYear()}${p(date.getUTCMonth() + 1)}${p(date.getUTCDate())}` +
    `-${p(date.getUTCHours())}${p(date.getUTCMinutes())}`
  const safeSlug = slug.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '')
  return `agent/${stamp}-${safeSlug}`
}

export function consoleUrl(sessionId: string, env: Env): string {
  const ws = env.ANTHROPIC_WORKSPACE_ID ?? 'default'
  return `https://platform.claude.com/workspaces/${encodeURIComponent(ws)}/sessions/${encodeURIComponent(sessionId)}`
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------

type Route = { method: string; re: RegExp; run: (req: Request, deps: Deps, m: RegExpExecArray) => Promise<Response> }

const ROUTES: Route[] = [
  { method: 'GET', re: /^\/api\/team\/status$/, run: (_r, d) => getStatus(d) },
  { method: 'POST', re: /^\/api\/team\/setup$/, run: (_r, d) => postSetup(d) },
  { method: 'POST', re: /^\/api\/team\/sessions$/, run: (r, d) => postSession(r, d) },
  { method: 'POST', re: /^\/api\/team\/sessions\/([^/]+)\/messages$/, run: (r, d, m) => postMessage(r, d, m[1]) },
  { method: 'GET', re: /^\/api\/team\/sessions\/([^/]+)\/events$/, run: (r, d, m) => getEvents(r, d, m[1]) },
  { method: 'POST', re: /^\/api\/team\/sessions\/([^/]+)\/confirm$/, run: (r, d, m) => postConfirm(r, d, m[1]) },
  { method: 'POST', re: /^\/api\/team\/sessions\/([^/]+)\/interrupt$/, run: (_r, d, m) => postInterrupt(d, m[1]) },
  { method: 'GET', re: /^\/api\/team\/branches$/, run: (_r, d) => getBranches(d) },
  { method: 'POST', re: /^\/api\/team\/publish$/, run: (r, d) => postPublish(r, d) },
]

export async function handleTeamRequest(req: Request, deps: Deps): Promise<Response> {
  const path = new URL(req.url).pathname.replace(/\/+$/, '')
  const matches = ROUTES.map((r) => ({ r, m: r.re.exec(path) })).filter((x) => x.m)
  if (matches.length === 0) return errorResponse(404, 'Not found')
  const hit = matches.find((x) => x.r.method === req.method)
  if (!hit) {
    const res = errorResponse(405, 'Method not allowed')
    res.headers.set('Allow', matches.map((x) => x.r.method).join(', '))
    return res
  }

  const isStatus = path === '/api/team/status'
  if (!deps.env.TEAM_PASSCODE) {
    // Nothing can authenticate until the passcode exists. Status still answers (names only,
    // no secrets) so the page can show which variables are missing.
    if (isStatus) return getStatus(deps)
    return errorResponse(503, 'Team console is not configured', { missing: missingEnv(deps.env) })
  }
  if (!passcodeMatches(req.headers.get(PASSCODE_HEADER), deps.env.TEAM_PASSCODE)) {
    return errorResponse(401, 'Wrong or missing passcode')
  }
  if (!isStatus) {
    const missing = missingEnv(deps.env)
    if (missing.length > 0) return errorResponse(503, 'Team console is not configured', { missing })
  }

  try {
    return await hit.r.run(req, deps, hit.m as RegExpExecArray)
  } catch (err) {
    return toErrorResponse(err, deps)
  }
}

export function toErrorResponse(err: unknown, deps: Pick<Deps, 'env' | 'log'>): Response {
  const clean = (s: string) => redact(s, deps.env)
  if (err instanceof HttpError) return errorResponse(err.status, clean(err.message), err.extra)
  if (err instanceof GitHubError) return errorResponse(err.status, clean(err.message))
  if (isApiError(err)) {
    const msg = clean(apiErrorMessage(err))
    if (err.status === 400 && /budget/i.test(msg)) {
      return errorResponse(409, 'The session budget is used up. Start a new session (or raise TEAM_SESSION_BUDGET_USD).')
    }
    if (err.status === 400 && /requires_action|tool_confirmation|settle/i.test(msg)) {
      return errorResponse(409, 'The agent is waiting for your Allow or Deny decision first.')
    }
    if (err.status === 401 || err.status === 403) return errorResponse(502, 'Anthropic rejected ANTHROPIC_API_KEY')
    if (err.status === 404) return errorResponse(404, 'Not found at Anthropic')
    if (err.status === 429) return errorResponse(429, 'Rate limited by Anthropic; try again shortly')
    if (err.status === 400 || err.status === 409 || err.status === 422) return errorResponse(err.status, msg)
    deps.log?.(`Anthropic API error ${err.status}: ${msg}`)
    return errorResponse(502, 'Anthropic API error; try again')
  }
  deps.log?.(`Unhandled error: ${clean(err instanceof Error ? (err.stack ?? err.message) : String(err))}`)
  return errorResponse(500, 'Internal error')
}

// ---------------------------------------------------------------------------
// Handlers
// ---------------------------------------------------------------------------

async function safeLoadIds(deps: Deps): Promise<TeamIds> {
  try {
    return await loadIds(deps.store())
  } catch (err) {
    deps.log?.(`Blobs read failed: ${redact(String(err), deps.env)}`)
    return emptyIds()
  }
}

async function getStatus(deps: Deps): Promise<Response> {
  const missing = missingEnv(deps.env)
  const ids = await safeLoadIds(deps)
  const setupDone = isSetupComplete(ids, deps.defs)
  return json({
    configured: missing.length === 0,
    missing,
    agents: agentInfos(deps.env.TEAM_PASSCODE ? ids : undefined, deps.defs),
    setupDone,
    // Extra (optional for the page): true when an agent file changed since the last setup.
    setupOutdated: setupDone && isSetupOutdated(ids, deps.defs),
  })
}

async function postSetup(deps: Deps): Promise<Response> {
  const report = await runSetup(deps.api(), deps.store(), deps.defs, deps.now)
  deps.log?.(
    `setup: created [${report.created.join(', ')}] updated [${report.updated.join(', ')}] unchanged ${report.unchanged.length}`,
  )
  return json({ ok: true, agents: agentInfos(report.ids, deps.defs) })
}

async function requireIds(deps: Deps): Promise<TeamIds> {
  const ids = await loadIds(deps.store())
  if (!isSetupComplete(ids, deps.defs)) {
    throw new HttpError(409, 'The team is not set up yet. Click "Set up team" first.', { needsSetup: true })
  }
  return ids
}

async function postSession(req: Request, deps: Deps): Promise<Response> {
  const body = await readJsonBody(req)
  const def = findDefinition(body.agent, deps.defs)
  if (!def) throw new HttpError(400, 'Unknown agent')
  const ids = await requireIds(deps)
  const agentId = ids.agents[def.slug].id
  const branch = branchName(def.slug, deps.now())
  const repo = repoOf(deps.env)

  const session = await deps.api().sessions.create({
    agent: agentId,
    environment_id: ids.environmentId as string,
    title: `${def.persona} · ${branch}`,
    resources: [
      {
        type: 'github_repository',
        url: `https://github.com/${repo}`,
        authorization_token: deps.env.GITHUB_TOKEN,
        mount_path: MOUNT_PATH,
        checkout: { type: 'branch', name: 'main' },
      },
    ],
    budget: { type: 'limit', max_list_cost: { amount: budgetCents(deps.env), currency: 'USD' } },
    metadata: { app: METADATA_APP, slug: def.slug, branch },
  })
  return json({ sessionId: session.id, agent: def.slug, branch, consoleUrl: consoleUrl(session.id, deps.env) })
}

/** Loads a session and checks it was created by this console. */
async function ownSession(deps: Deps, rawId: string) {
  const id = assertId(rawId, 'session id')
  const session = await deps.api().sessions.retrieve(id)
  if (session.metadata?.app !== METADATA_APP) throw new HttpError(404, 'Session not found')
  return session
}

async function postMessage(req: Request, deps: Deps, rawId: string): Promise<Response> {
  const body = await readJsonBody(req)
  const text = typeof body.text === 'string' ? body.text.trim() : ''
  if (!text) throw new HttpError(400, 'Message text is required')
  if (text.length > MAX_MESSAGE_CHARS) throw new HttpError(413, `Message is longer than ${MAX_MESSAGE_CHARS} characters`)

  const session = await ownSession(deps, rawId)
  const api = deps.api()
  const branch = session.metadata?.branch

  let isFirst = false
  if (branch) {
    isFirst = true
    for await (const _ of api.sessions.events.list(session.id, { types: ['user.message'], limit: 1 })) {
      isFirst = false
      break
    }
  }

  const userMessage = (t: string) => ({ type: 'user.message' as const, content: [{ type: 'text' as const, text: t }] })
  if (isFirst && branch) {
    try {
      // system.message must directly follow the user.message it accompanies (Opus 5.5 supports it).
      await api.sessions.events.send(session.id, {
        events: [userMessage(text), { type: 'system.message', content: [{ type: 'text', text: branchNote(branch) }] }],
      })
    } catch (err) {
      if (!(isApiError(err) && err.status === 400 && /system/i.test(apiErrorMessage(err)))) throw err
      // Model or API refused mid-conversation system context: put the note in the message instead.
      await api.sessions.events.send(session.id, { events: [userMessage(withBracketedNote(text, branch))] })
    }
  } else {
    await api.sessions.events.send(session.id, { events: [userMessage(text)] })
  }
  return json({ ok: true })
}

async function getEvents(req: Request, deps: Deps, rawId: string): Promise<Response> {
  const after = new URL(req.url).searchParams.get('after') || undefined
  if (after !== undefined) assertId(after, 'cursor')
  const session = await ownSession(deps, rawId)
  const api = deps.api()

  const [ids, primary, threads] = await Promise.all([
    safeLoadIds(deps),
    collect<SessionEvent>(api.sessions.events.list(session.id)),
    collect(api.sessions.threads.list(session.id)),
  ])

  const byAgentId = personaByAgentId(ids, deps.defs)
  const primaryPersona = byAgentId.get(session.agent.id) ?? session.agent.name
  const threadPersona = new Map<string, string>()
  for (const t of threads) {
    const a = t.agent as { type?: string; id?: string; name?: string }
    if (a.type === 'advisor') continue
    threadPersona.set(t.id, (a.id && byAgentId.get(a.id)) || a.name || 'Specialist')
  }

  // Child-thread activity (subagent tool calls) is not on the session stream; read it per thread.
  const cursorRaw = after ? primary.find((e) => e.id === after) : undefined
  const cursorTime = cursorRaw?.processed_at ? Date.parse(cursorRaw.processed_at) : undefined
  const children = threads.filter((t) => {
    if (t.parent_thread_id === null || t.workflow_run_id) return false
    if ((t.agent as { type?: string }).type === 'advisor') return false
    if (cursorTime !== undefined && Date.parse(t.updated_at) < cursorTime - CHILD_THREAD_SLACK_MS) return false
    return true
  })
  const childLists = await Promise.all(
    children.map(async (t) => ({
      threadId: t.id,
      events: await collect<SessionEvent>(api.sessions.threads.events.list(t.id, { session_id: session.id })),
    })),
  )

  const entries: RawEntry[] = primary.map((event) => ({ event }))
  for (const c of childLists) {
    for (const event of c.events) {
      if (CHILD_EVENT_TYPES.has(event.type)) entries.push({ event, threadId: c.threadId })
    }
  }

  const all = normalizeEvents(entries, { primaryPersona, threadPersona, redact: (s) => redact(s, deps.env) })
  const cents = (amount: unknown) => (typeof amount === 'string' && /^\d+$/.test(amount) ? Number(amount) / 100 : undefined)
  return json({
    status: deriveStatus(session.status, primary),
    events: sliceAfter(all, after),
    // Extras (optional for the page): spend so far and the cap, in USD.
    spentUsd: cents(session.usage?.list_cost?.amount),
    budgetUsd: cents(session.budget?.max_list_cost?.amount),
  })
}

async function postConfirm(req: Request, deps: Deps, rawId: string): Promise<Response> {
  const body = await readJsonBody(req)
  const toolUseId = assertId(body.toolUseId, 'toolUseId')
  if (body.decision !== 'allow' && body.decision !== 'deny') throw new HttpError(400, 'decision must be "allow" or "deny"')
  const session = await ownSession(deps, rawId)
  await deps.api().sessions.events.send(session.id, {
    events: [
      body.decision === 'allow'
        ? { type: 'user.tool_confirmation', tool_use_id: toolUseId, result: 'allow' }
        : {
            type: 'user.tool_confirmation',
            tool_use_id: toolUseId,
            result: 'deny',
            deny_message: 'Dr. Lee denied this step in the Team Console. Choose another approach or ask.',
          },
    ],
  })
  return json({ ok: true })
}

async function postInterrupt(deps: Deps, rawId: string): Promise<Response> {
  const session = await ownSession(deps, rawId)
  await deps.api().sessions.events.send(session.id, { events: [{ type: 'user.interrupt' }] })
  return json({ ok: true })
}

async function getBranches(deps: Deps): Promise<Response> {
  const branches = await deps.github().listAgentBranches(deps.env.SITE_NAME)
  return json({ branches })
}

async function postPublish(req: Request, deps: Deps): Promise<Response> {
  const body = await readJsonBody(req)
  if (!isAgentBranch(body.branch)) throw new HttpError(400, 'branch must be an agent/* branch name')
  const { sha } = await deps.github().mergeToMain(body.branch)
  deps.log?.(`publish: merged ${body.branch} into main at ${sha}`)
  return json({ ok: true, sha })
}
