import { GitBranch, MessageSquarePlus, PanelRight, Square, Users } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AgentRail } from '@/components/team/AgentRail'
import { ChangesPanel, type BranchesState } from '@/components/team/ChangesPanel'
import { Composer } from '@/components/team/Composer'
import { PasscodeGate } from '@/components/team/PasscodeGate'
import { PersonaDot } from '@/components/team/PersonaDot'
import { SetupCard } from '@/components/team/SetupCard'
import { StatusChip } from '@/components/team/StatusChip'
import { Transcript, type PendingMessage } from '@/components/team/Transcript'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { useAnnouncer } from '@/ui/hooks/useAnnouncer'
import { useToasts } from '@/ui/hooks/useToasts'
import { colorForPersona, ORCHESTRATOR_SLUG, orderAgents, personaColor } from '@/ui/team/agents'
import { createTeamApi, errorMessage, TeamAuthError, type FetchLike } from '@/ui/team/api'
import { mockModeFrom, resolveTeamFetch } from '@/ui/team/client'
import { groupEvents, pendingConfirmId } from '@/ui/team/grouping'
import { readAgent, readPasscode, readSessions, writeAgent, writePasscode, writeSessions } from '@/ui/team/storage'
import type { ConfirmDecision, StatusResponse, StoredSession, TeamEvent } from '@/ui/team/types'
import { useTeamEvents } from '@/ui/team/useTeamEvents'

const REJECTED = "That passcode wasn't accepted. Check it and try again."

/** Plain one-liner for the live region (strip the common markdown marks, cap the length). */
function speakable(text: string): string {
  const plain = text
    .replace(/```[\s\S]*?```/g, ' code block ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`#>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return plain.length > 160 ? `${plain.slice(0, 157)}…` : plain
}

type Phase = 'gate' | 'checking' | 'ready' | 'error'

/**
 * /team: chat with Ace (who delegates) or a single specialist, watch the work, approve risky
 * actions and publish branches. Contract: docs/architecture/team-console.md.
 */
export default function TeamScreen() {
  const { search } = useLocation()
  const mockMode = useMemo(() => mockModeFrom(search), [search])
  const { announce } = useAnnouncer()
  const { toast } = useToasts()

  // ---- transport + passcode -------------------------------------------------
  const [fetchImpl, setFetchImpl] = useState<FetchLike | null>(null)
  useEffect(() => {
    let alive = true
    void resolveTeamFetch(mockMode).then((f) => alive && setFetchImpl(() => f))
    return () => {
      alive = false
    }
  }, [mockMode])

  const passcode = useRef(readPasscode())
  const api = useMemo(() => (fetchImpl ? createTeamApi(() => passcode.current, fetchImpl) : null), [fetchImpl])
  const [phase, setPhase] = useState<Phase>(passcode.current ? 'checking' : 'gate')
  const [gateMessage, setGateMessage] = useState<string | null>(null)
  const [lockouts, setLockouts] = useState(0)
  const [status, setStatus] = useState<StatusResponse | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const lockOut = useCallback((message: string) => {
    passcode.current = ''
    writePasscode(null)
    setGateMessage(message)
    setLockouts((n) => n + 1)
    setPhase('gate')
  }, [])

  const loadStatus = useCallback(async () => {
    if (!api || !passcode.current) return
    setPhase((p) => (p === 'ready' ? p : 'checking'))
    try {
      const s = await api.status()
      setStatus(s)
      setLoadError(null)
      setGateMessage(null)
      setPhase('ready')
    } catch (err) {
      if (err instanceof TeamAuthError) lockOut(REJECTED)
      else {
        setLoadError(errorMessage(err))
        setPhase('error')
      }
    }
  }, [api, lockOut])

  useEffect(() => {
    if (api && passcode.current) void loadStatus()
  }, [api, loadStatus])

  const onGateSubmit = (code: string) => {
    passcode.current = code
    writePasscode(code)
    setPhase('checking')
    void loadStatus()
  }

  // ---- agents + sessions ----------------------------------------------------
  const agents = useMemo(() => orderAgents(status?.agents), [status])
  const [activeSlug, setActiveSlug] = useState(() => readAgent() ?? ORCHESTRATOR_SLUG)
  const active = agents.find((a) => a.slug === activeSlug) ?? agents[0]
  const [sessions, setSessions] = useState<Record<string, StoredSession>>(readSessions)
  const current: StoredSession | undefined = sessions[active.slug]
  const openSlugs = useMemo(() => new Set(Object.keys(sessions)), [sessions])
  const colorOf = useCallback((p?: string) => colorForPersona(agents, p), [agents])

  const saveSessions = (next: Record<string, StoredSession>) => {
    setSessions(next)
    writeSessions(next)
  }

  const [railOpen, setRailOpen] = useState(false)
  const [changesOpen, setChangesOpen] = useState(false)
  const selectAgent = (slug: string) => {
    setActiveSlug(slug)
    writeAgent(slug)
    setRailOpen(false)
  }

  // ---- branches -------------------------------------------------------------
  const [branches, setBranches] = useState<BranchesState>({ branches: [], loading: false, error: null, loaded: false })
  const refreshBranches = useCallback(async () => {
    if (!api) return
    setBranches((b) => ({ ...b, loading: true, error: null }))
    try {
      const res = await api.branches()
      setBranches({ branches: Array.isArray(res.branches) ? res.branches : [], loading: false, error: null, loaded: true })
    } catch (err) {
      if (err instanceof TeamAuthError) return lockOut(REJECTED)
      setBranches((b) => ({ ...b, loading: false, error: errorMessage(err), loaded: true }))
    }
  }, [api, lockOut])
  useEffect(() => {
    if (phase === 'ready' && status?.configured) void refreshBranches()
  }, [phase, status?.configured, refreshBranches])

  const publish = async (branch: string) => {
    if (!api) return
    try {
      const res = await api.publish(branch)
      toast({ title: 'Published to the live site', body: `${branch} was merged into main (${res.sha.slice(0, 7)}). Netlify is redeploying.`, tone: 'success' })
      void refreshBranches()
    } catch (err) {
      if (err instanceof TeamAuthError) return lockOut(REJECTED)
      toast({ title: "Couldn't publish", body: errorMessage(err), tone: 'warning' })
    }
  }

  // ---- events ---------------------------------------------------------------
  const onNewEvents = useCallback(
    (evs: TeamEvent[]) => {
      for (const e of evs) {
        if (e.kind === 'agent_text' && e.text) announce(`${e.agent ?? 'Agent'} replied: ${speakable(e.text)}`)
        if (e.kind === 'confirm_request') announce(`${e.agent ?? 'An agent'} needs your approval: ${speakable(e.text ?? '')}`)
      }
    },
    [announce],
  )
  const ev = useTeamEvents(phase === 'ready' ? api : null, current?.sessionId ?? null, {
    onUnauthorized: () => lockOut(REJECTED),
    onSettled: () => void refreshBranches(),
    onNewEvents,
  })
  const items = useMemo(() => groupEvents(ev.events), [ev.events])

  // Local echoes of sent messages until the server's `user` event arrives.
  const [pending, setPending] = useState<PendingMessage[]>([])
  useEffect(() => {
    if (!pending.length) return
    const sent = new Set(ev.events.filter((e) => e.kind === 'user').map((e) => (e.text ?? '').trim()))
    if (pending.some((p) => sent.has(p.text))) setPending((ps) => ps.filter((p) => !sent.has(p.text)))
  }, [ev.events, pending])

  const [decisions, setDecisions] = useState<Map<string, ConfirmDecision>>(new Map())
  const answered = useMemo(() => new Set(decisions.keys()), [decisions])
  const pendingConfirm = pendingConfirmId(ev.events, ev.status, answered)
  const [confirmBusy, setConfirmBusy] = useState(false)

  useEffect(() => {
    setPending([])
  }, [current?.sessionId])

  const send = async (text: string): Promise<boolean> => {
    if (!api) return false
    let session = current
    try {
      if (!session) {
        const r = await api.createSession(active.slug)
        session = { sessionId: r.sessionId, branch: r.branch, consoleUrl: r.consoleUrl }
        saveSessions({ ...sessions, [active.slug]: session })
      }
      const echo = { id: `local-${Date.now()}`, text }
      setPending((p) => [...p, echo])
      try {
        await api.sendMessage(session.sessionId, text)
      } catch (err) {
        setPending((p) => p.filter((x) => x.id !== echo.id))
        throw err
      }
      ev.kick()
      return true
    } catch (err) {
      if (err instanceof TeamAuthError) lockOut(REJECTED)
      else toast({ title: "Message not sent", body: errorMessage(err), tone: 'warning' })
      return false
    }
  }

  const decide = async (toolUseId: string, decision: ConfirmDecision) => {
    if (!api || !current) return
    setConfirmBusy(true)
    try {
      await api.confirm(current.sessionId, toolUseId, decision)
      setDecisions((m) => new Map(m).set(toolUseId, decision))
      announce(decision === 'allow' ? 'Allowed.' : 'Denied.')
      ev.kick()
    } catch (err) {
      if (err instanceof TeamAuthError) lockOut(REJECTED)
      else toast({ title: "Couldn't send your answer", body: errorMessage(err), tone: 'warning' })
    } finally {
      setConfirmBusy(false)
    }
  }

  const stop = async () => {
    if (!api || !current) return
    try {
      await api.interrupt(current.sessionId)
      announce(`Asked ${active.persona} to stop.`)
      ev.kick()
    } catch (err) {
      if (err instanceof TeamAuthError) lockOut(REJECTED)
      else toast({ title: "Couldn't stop the agent", body: errorMessage(err), tone: 'warning' })
    }
  }

  const newConversation = () => {
    const next = { ...sessions }
    delete next[active.slug]
    saveSessions(next)
    setPending([])
    setDecisions(new Map())
    announce(`New conversation with ${active.persona}.`)
  }

  // ---- render ---------------------------------------------------------------
  if (phase === 'gate' || !api) {
    return (
      <div className="bg-lab team-fit flex flex-col">
        <PasscodeGate key={lockouts} message={gateMessage} onSubmit={onGateSubmit} />
      </div>
    )
  }
  if (phase === 'checking' && !status) {
    return (
      <div className="bg-lab team-fit flex flex-col">
        <PasscodeGate key={lockouts} busy message={null} onSubmit={onGateSubmit} />
      </div>
    )
  }
  if (phase === 'error' && !status) {
    return (
      <div className="bg-lab team-fit flex items-center justify-center p-4">
        <div className="glass-2 glass-flat flex max-w-[420px] flex-col gap-3 p-6" role="alert">
          <h1 className="text-title-2">Team console unavailable</h1>
          <p className="text-body">{loadError}</p>
          <Button variant="primary" className="self-start" onClick={() => void loadStatus()}>
            Try again
          </Button>
        </div>
      </div>
    )
  }

  const needsSetup = !!status && (!status.configured || !status.setupDone)
  const st = ev.status
  const working = st === 'running'
  const disabledReason = needsSetup
    ? 'Finish the team setup above to start chatting.'
    : st === 'budget_reached'
      ? 'This conversation reached its spending cap. Start a new conversation to continue.'
      : st === 'terminated'
        ? 'This conversation has ended. Start a new conversation to continue.'
        : null
  const isAce = active.slug === ORCHESTRATOR_SLUG
  const activeColor = personaColor(active.color)

  const rail = <AgentRail agents={agents} activeSlug={active.slug} openSlugs={openSlugs} onSelect={selectAgent} />
  const changes = (heading: boolean) => (
    <ChangesPanel state={branches} currentBranch={current?.branch} onRefresh={() => void refreshBranches()} onPublish={publish} showHeading={heading} />
  )

  return (
    <div className="bg-lab team-fit flex min-h-0 flex-col">
      <h1 className="sr-only">Team console{mockMode ? ' (mock data)' : ''}</h1>
      <div className="mx-auto grid min-h-0 w-full max-w-[1600px] flex-1 gap-3 p-2 md:gap-4 md:p-4 lg:grid-cols-[272px_minmax(0,1fr)_320px]">
        <aside className="glass-2 glass-flat hidden min-h-0 flex-col p-3 lg:flex">{rail}</aside>

        <section className="glass-2 glass-flat flex min-h-0 flex-col overflow-hidden p-0" aria-label={`Conversation with ${active.persona}`}>
          <header className="flex flex-col gap-2 border-b border-border-subtle px-3 py-2.5 md:px-5 md:py-3">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex min-h-11 min-w-0 items-center gap-2 px-1">
                <PersonaDot color={activeColor} />
                <span className="flex min-w-0 flex-col">
                  <h2 className="truncate text-headline">{active.persona}</h2>
                  <span className="truncate text-footnote text-fg-muted">{isAce ? 'Talks to the whole team' : `${active.title} · 1:1`}</span>
                </span>
              </div>
              {st && (
                <span className="hidden sm:inline-flex">
                  <StatusChip status={st} />
                </span>
              )}
              <div className="ml-auto flex shrink-0 items-center gap-1">
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Choose an agent" onClick={() => setRailOpen(true)}>
                  <Users aria-hidden className="size-5" />
                </Button>
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Show changes" onClick={() => setChangesOpen(true)}>
                  <PanelRight aria-hidden className="size-5" />
                </Button>
              </div>
            </div>
            {(current || working) && (
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 sm:flex-nowrap">
                {st && (
                  <span className="contents sm:hidden">
                    <StatusChip status={st} />
                  </span>
                )}
                {current && (
                  <span className="order-last inline-flex min-w-0 basis-full items-center gap-1.5 text-footnote text-fg-muted sm:order-none sm:basis-auto" data-testid="session-branch">
                    <GitBranch aria-hidden className="size-3.5 shrink-0" />
                    <span className="sr-only">Branch </span>
                    <code className="truncate font-mono">{current.branch}</code>
                  </span>
                )}
                <div className="ml-auto flex shrink-0 items-center gap-1.5">
                  {(working || st === 'requires_action') && (
                    <Button variant="outline" size="sm" onClick={() => void stop()}>
                      <Square aria-hidden className="size-3.5" fill="currentColor" />
                      Stop
                    </Button>
                  )}
                  {current && (
                    <Button variant="ghost" size="sm" onClick={newConversation} aria-label="New conversation">
                      <MessageSquarePlus aria-hidden className="size-4" />
                      <span className="hidden sm:inline">New conversation</span>
                    </Button>
                  )}
                </div>
              </div>
            )}
          </header>

          {status && needsSetup && (
            <div className="px-3 pt-3 md:px-5">
              <SetupPanel status={status} api={api} onDone={() => void loadStatus()} onUnauthorized={() => lockOut(REJECTED)} />
            </div>
          )}

          {ev.error && (
            <div className="mx-3 mt-3 flex flex-wrap items-center gap-2 rounded-md bg-border-subtle px-3 py-2 text-callout md:mx-5" role="alert">
              <span className="flex-1">{ev.error}</span>
              {current && (
                <Button variant="ghost" size="sm" onClick={newConversation}>
                  Start a new conversation
                </Button>
              )}
            </div>
          )}

          <Transcript
            key={`${active.slug}:${current?.sessionId ?? 'new'}`}
            items={items}
            pending={pending}
            loaded={ev.loaded || !current}
            working={working}
            pendingConfirm={pendingConfirm}
            decisions={decisions}
            confirmBusy={confirmBusy}
            colorOf={colorOf}
            onDecide={(id, d) => void decide(id, d)}
            empty={
              current && !ev.loaded ? (
                <div className="flex flex-col gap-3" aria-busy="true">
                  <div className="skeleton h-16 w-2/3" />
                  <div className="skeleton ml-auto h-12 w-1/2" />
                </div>
              ) : (
                <EmptyState persona={active.persona} isAce={isAce} />
              )
            }
          />

          <Composer persona={active.persona} disabledReason={disabledReason} onSend={send} />
        </section>

        <aside className="glass-2 glass-flat hidden min-h-0 flex-col p-4 lg:flex">{changes(true)}</aside>
      </div>

      <Sheet open={railOpen} onOpenChange={setRailOpen}>
        <SheetContent title="Choose an agent" description="Ace coordinates the whole team. Specialists talk one to one.">
          {rail}
        </SheetContent>
      </Sheet>
      <Sheet open={changesOpen} onOpenChange={setChangesOpen}>
        <SheetContent title="Changes">{changes(false)}</SheetContent>
      </Sheet>
    </div>
  )
}

function EmptyState({ persona, isAce }: { persona: string; isAce: boolean }) {
  return (
    <div className="mx-auto flex h-full max-w-[460px] flex-col items-center justify-center gap-2 text-center">
      <p className="text-headline">Start a conversation with {persona}</p>
      <p className="text-callout font-normal text-fg-muted">
        {isAce
          ? 'Ace plans the work and hands parts to the specialists. Describe what you want changed; you can watch each agent work here.'
          : `${persona} works on this one-to-one. Ask a question or describe a change.`}
      </p>
      <p className="text-footnote text-fg-muted">Your first message creates a new branch for this conversation.</p>
    </div>
  )
}

function SetupPanel({
  status,
  api,
  onDone,
  onUnauthorized,
}: {
  status: StatusResponse
  api: ReturnType<typeof createTeamApi>
  onDone: () => void
  onUnauthorized: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToasts()
  const run = async () => {
    setBusy(true)
    setError(null)
    try {
      await api.setup()
      toast({ title: 'Team is ready', body: 'The 11 agents were created. Say hello to Ace.', tone: 'success' })
      onDone()
    } catch (err) {
      if (err instanceof TeamAuthError) onUnauthorized()
      else setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return <SetupCard status={status} busy={busy} error={error} onSetup={() => void run()} />
}
