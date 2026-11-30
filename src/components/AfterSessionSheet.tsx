import { useEffect, useState } from 'react'
import { Sheet } from './Sheet'
import { StarPicker } from './Stars'
import { AutoTextarea } from './AutoTextarea'
import { formatDuration } from '../lib/stats'
import { ELEVATED_CHIPS, STEPS, emptyReflection, reflectionSummary, shareOrCopy, shareText } from '../lib/reflection'
import type { FinishedSession } from '../hooks/usePlayer'
import type { Reflection } from '../lib/types'

type Props = {
  finished: FinishedSession | null
  dayNumber: number
  onSave: (rating: number | null, notes: string, reflection: Reflection | null) => Promise<void>
  onDismiss: () => void
}

type Saved = { rating: number | null; notes: string; reflection: Reflection }

export function AfterSessionSheet({ finished, dayNumber, onSave, onDismiss }: Props) {
  const [rating, setRating] = useState<number | null>(null)
  const [answers, setAnswers] = useState<Reflection>(emptyReflection)
  const [feelings, setFeelings] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState<Saved | null>(null)
  const [shareMsg, setShareMsg] = useState('')

  useEffect(() => {
    if (finished) { setRating(null); setAnswers(emptyReflection()); setFeelings([]); setBusy(false); setSaved(null); setShareMsg('') }
  }, [finished])

  const set = (key: keyof Reflection, v: string) => setAnswers((a) => ({ ...a, [key]: v }))
  const toggleFeeling = (f: string) => setFeelings((cur) => (cur.includes(f) ? cur.filter((x) => x !== f) : [...cur, f]))

  function build(): Reflection {
    const extra = answers.elevated.trim()
    const chosen = feelings.join(', ')
    return {
      noticed: answers.noticed.trim(),
      old_self: answers.old_self.trim(),
      new_self: answers.new_self.trim(),
      elevated: chosen && extra ? `${chosen}. ${extra}` : chosen || extra,
    }
  }

  async function save() {
    const reflection = build()
    const notes = reflectionSummary(reflection)
    setBusy(true)
    await onSave(rating, notes, reflection)
    setBusy(false)
    setSaved({ rating, notes, reflection })
  }
  async function logTimeOnly() {
    setBusy(true)
    await onSave(null, '', null)
    setBusy(false)
    onDismiss()
  }
  async function share() {
    if (!finished || !saved) return
    const text = shareText({ started_at: finished.startedAt.toISOString(), duration_seconds: finished.playedSeconds, ...saved })
    const r = await shareOrCopy(text)
    setShareMsg(r === 'copied' ? 'Copied to clipboard' : r === 'failed' ? 'Could not share on this device' : '')
  }

  const title = `${finished ? formatDuration(finished.playedSeconds) : ''}${dayNumber > 0 ? `. Day ${dayNumber}.` : '.'}`

  if (saved) {
    return (
      <Sheet open={!!finished} dismissable={false} head={
        <div className="center stack" style={{ gap: 4 }}>
          <div className="label gold">Saved to your journal</div>
          <div className="sheet-title">{title}</div>
        </div>
      }>
        <div className="card">
          {STEPS.map((s) => (
            <div className="stack" key={s.key} style={{ gap: 2 }}>
              <div className="label">{s.title}</div>
              <div className={`body ${saved.reflection[s.key] ? '' : 'empty'}`}>{saved.reflection[s.key] || 'Skipped'}</div>
            </div>
          ))}
        </div>
        <div className="stack" style={{ gap: 10 }}>
          <button className="btn outline" onClick={share}>Share reflection</button>
          {shareMsg && <div className="muted center">{shareMsg}</div>}
          <button className="btn primary" onClick={onDismiss}>Done</button>
        </div>
      </Sheet>
    )
  }

  return (
    <Sheet open={!!finished} dismissable={false} head={
      <div className="center stack" style={{ gap: 4 }}>
        <div className="label gold">Session complete</div>
        <div className="sheet-title">{title}</div>
        <div className="muted">How was it? Skip any question you like.</div>
      </div>
    }>
      <StarPicker value={rating} onChange={setRating} />
      {STEPS.map((s) => (
        <div className="stack" key={s.key}>
          <div className="label">{s.title}</div>
          {s.key === 'elevated' && (
            <div className="chips">
              {ELEVATED_CHIPS.map((f) => (
                <button key={f} className={`chip ${feelings.includes(f) ? 'on' : ''}`} aria-pressed={feelings.includes(f)} onClick={() => toggleFeeling(f)}>{f}</button>
              ))}
            </div>
          )}
          <AutoTextarea minHeight={72} value={answers[s.key]} placeholder={s.placeholder} onChange={(v) => set(s.key, v)} />
        </div>
      ))}
      <div className="stack" style={{ gap: 10 }}>
        <button className="btn primary" disabled={busy} onClick={save}>{busy ? <span className="spin" /> : 'Save to journal'}</button>
        <button className="btn ghost" disabled={busy} onClick={logTimeOnly}>Log time only, skip notes</button>
      </div>
    </Sheet>
  )
}
