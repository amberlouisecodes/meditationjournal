import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from './hooks/useAuth'
import { useSessions } from './hooks/useSessions'
import { useScript } from './hooks/useScript'
import { useReviews } from './hooks/useReviews'
import { usePlayer, type FinishedSession } from './hooks/usePlayer'
import { clearTrack, loadTrack, saveTrack } from './lib/trackStore'
import { inPeriod, streak, summarize } from './lib/stats'
import { AuthScreen } from './components/AuthScreen'
import { FocusScreen } from './components/FocusScreen'
import { RehearseSheet } from './components/RehearseSheet'
import { ritualSteps } from './lib/scriptDefaults'
import { MorningView } from './components/MorningView'
import { AbundanceLog, QuickAbundanceSheet } from './components/Abundance'
import { TabBar, type View } from './components/TabBar'
import { ArrowIcon, CheckIcon } from './components/Icons'
import { useMorning } from './hooks/useMorning'
import { useAbundance } from './hooks/useAbundance'
import { AfterSessionSheet } from './components/AfterSessionSheet'
import { ProgressSheet } from './components/ProgressSheet'
import { ReviewSheet } from './components/ReviewSheet'
import { AccountSheet } from './components/AccountSheet'
import type { Reflection } from './lib/types'

type Open = null | 'script' | 'abundance' | 'review' | 'account'

export default function App() {
  const { user, ready } = useAuth()
  if (!ready) return <div className="app" />
  if (!user) return <AuthScreen />
  return <Main userId={user.id} email={user.email ?? ''} />
}

function Main({ userId, email }: { userId: string; email: string }) {
  const { sessions, add, remove } = useSessions(userId)
  const script = useScript(userId)
  const reviews = useReviews(userId)
  const morning = useMorning(userId)
  const abundance = useAbundance(userId)

  const [track, setTrack] = useState<File | null>(null)
  const [open, setOpen] = useState<Open>(null)
  const [editing, setEditing] = useState(false)
  const [view, setView] = useState<View>('home')
  const [finished, setFinished] = useState<FinishedSession | null>(null)

  useEffect(() => { loadTrack().then(setTrack) }, [])

  const onFinished = useCallback((s: FinishedSession) => setFinished(s), [])
  const player = usePlayer(track, onFinished)

  const trackName = track ? track.name.replace(/\.[^.]+$/, '') : null
  const week = useMemo(() => summarize(inPeriod(sessions, 'week')), [sessions])
  const streakDays = useMemo(() => streak(sessions), [sessions])
  const todayCount = useMemo(() => inPeriod(sessions, 'day').length, [sessions])

  // Morning review state for the prompt on Home.
  const steps = ritualSteps(script.sections.find((s) => s.key === 'ritual')?.body ?? '')
  const doneCount = steps.filter((_, i) => morning.morning.done.includes(i)).length
  const reviewDone = steps.length > 0 && doneCount === steps.length
  const goal = morning.morning.goal
  const goalText = goal !== null ? script.sections.find((s) => s.key === `goal${goal + 1}`)?.body ?? '' : ''
  const goalName = goalText.split(/[:.]/)[0].trim().slice(0, 40)

  function go(v: View) {
    if (view === 'pages' && v !== 'pages') script.flush()
    setOpen(null)
    setView(v)
  }
  const morningData = {
    morning: morning.morning, onToggleStep: morning.toggleStep, onPickGoal: morning.pickGoal, onCommitment: morning.setCommitment,
  }

  async function pickFile(file: File) {
    setTrack(file)
    try { await saveTrack(file) } catch { /* private mode: track lives for this visit only */ }
  }

  // The sheet stays open after saving (to show the reflection and Share);
  // it closes through onDismiss.
  async function saveSession(rating: number | null, notes: string, reflection: Reflection | null) {
    if (!finished) return
    await add({
      started_at: finished.startedAt.toISOString(),
      duration_seconds: finished.playedSeconds,
      rating, notes, reflection, track_name: trackName ?? '',
    })
  }

  // "Day N" on the completion sheet: streak including the session just finished.
  const dayNumber = useMemo(() => {
    if (!finished) return 0
    const todayLogged = inPeriod(sessions, 'day').length > 0
    return todayLogged ? streakDays : streak(sessions, new Date(Date.now() - 86400000)) + 1
  }, [finished, sessions, streakDays])

  const inSession = player.status !== 'idle'
  const prompt = reviewDone || doneCount > 0 ? (
    <button className={`prompt ${reviewDone ? 'done' : ''}`} onClick={() => go('morning')}>
      {reviewDone && <span className="prompt-tick"><CheckIcon size={14} /></span>}
      <span className="prompt-text">
        <b>{reviewDone ? 'Morning review done' : `Morning review · ${doneCount} of ${steps.length}`}</b>
        <small>{morning.morning.commitment ? `Today: ${morning.morning.commitment}` : goalName ? `First goal: ${goalName}` : 'Pick your first goal'}</small>
      </span>
      {!reviewDone && <ArrowIcon />}
    </button>
  ) : (
    <button className="prompt now" onClick={() => go('morning')}>
      <span className="prompt-text"><b>Start with your morning review</b><small>To-do list, intention, first goal, choices</small></span>
      <ArrowIcon />
    </button>
  )

  return (
    <div className={`app ${player.status === 'playing' ? 'is-playing' : ''}`}>
      {/* Home stays mounted so playback and the dial keep running on other tabs. */}
      <div className="view" hidden={view !== 'home'}>
        <FocusScreen
          initial={email.charAt(0) || '?'}
          streakDays={streakDays}
          weekCount={week.count}
          weekSeconds={week.seconds}
          todayCount={todayCount}
          prompt={prompt}
          onOpenScript={() => { setEditing(false); setOpen('script') }}
          onAddAbundance={() => setOpen('abundance')}
          trackName={trackName}
          status={player.status}
          currentTime={player.currentTime}
          duration={player.duration}
          onToggle={player.toggle}
          onEnd={player.end}
          onPickFile={pickFile}
          onOpenAccount={() => setOpen('account')}
        />
      </div>

      {view === 'morning' && (
        <div className="view page">
          <div className="page-head">
            <div className="label gold">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</div>
            <div className="page-title">Morning review</div>
          </div>
          <div className="page-body">
            <MorningView sections={script.sections} editing={false} onUpdate={script.update} refFor={() => () => {}}
              onEditAbundanceTab={() => go('pages')} onDone={() => go('home')} {...morningData} />
            <button className="btn ghost" onClick={() => go('pages')}>Change these in My pages</button>
          </div>
        </div>
      )}

      {view === 'journal' && (
        <div className="view">
          <ProgressSheet asPage open onClose={() => go('home')}
            sessions={sessions} reviews={reviews.reviews} onRemove={remove} onOpenReview={() => setOpen('review')}>
            <AbundanceLog entries={abundance.entries} onAdd={abundance.add} onRemove={abundance.remove} />
          </ProgressSheet>
        </div>
      )}

      {view === 'pages' && (
        <div className="view">
          <RehearseSheet asPage open onClose={() => go('home')}
            editing setEditing={() => {}} initialTab="morning" initialKey="m-steps"
            sections={script.sections} onUpdate={script.update} onFlush={script.flush} saving={script.saving}
            onOpenReview={() => setOpen('review')} morningData={morningData} />
        </div>
      )}

      {!inSession && <TabBar view={view} onView={go} />}

      <RehearseSheet
        open={open === 'script'} onClose={() => setOpen(null)}
        editing={editing} setEditing={setEditing} initialTab="rehearse" initialKey="intention"
        sections={script.sections} onUpdate={script.update} onFlush={script.flush} saving={script.saving}
        onOpenReview={() => setOpen('review')} morningData={morningData}
      />
      <QuickAbundanceSheet open={open === 'abundance'} onClose={() => setOpen(null)}
        entries={abundance.entries} onAdd={abundance.add} onSeeAll={() => go('journal')} />
      <ReviewSheet
        open={open === 'review'} onClose={() => setOpen(null)}
        reviews={reviews.reviews} busy={reviews.busy} error={reviews.error} onRequest={reviews.request}
        sessionCount={sessions.length}
      />
      <AccountSheet
        open={open === 'account'} onClose={() => setOpen(null)} email={email} trackName={trackName} sessions={sessions} abundance={abundance.entries}
        onClearTrack={() => { clearTrack(); setTrack(null) }}
      />
      <AfterSessionSheet finished={finished} dayNumber={dayNumber} onSave={saveSession} onDismiss={() => setFinished(null)} />
    </div>
  )
}
