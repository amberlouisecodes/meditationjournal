import { useState } from 'react'
import { AutoTextarea } from './AutoTextarea'
import { CheckIcon, CloseIcon } from './Icons'
import { ritualSteps } from '../lib/scriptDefaults'
import type { AbundanceEntry, Morning, ScriptSection } from '../lib/types'

// Jump targets for the chips at the top of the Morning tab.
export const MORNING_CHIPS = [
  { key: 'm-steps', chip: 'Steps' },
  { key: 'm-goal', chip: 'Goal' },
  { key: 'm-choices', chip: 'Choices' },
  { key: 'm-abundance', chip: 'Abundance' },
  { key: 'm-purpose', chip: 'Purpose' },
]

type Props = {
  sections: ScriptSection[]
  editing: boolean
  onUpdate: (key: string, body: string) => void
  onEditAbundanceTab: () => void
  morning: Morning
  onToggleStep: (i: number) => void
  onPickGoal: (g: number) => void
  onCommitment: (c: string) => void
  entries: AbundanceEntry[]
  onAddEntry: (note: string) => void
  onRemoveEntry: (id: string) => void
  refFor: (key: string) => (el: HTMLDivElement | null) => void
}

const lines = (t: string) => t.split('\n').map((l) => l.trim()).filter(Boolean)

export function MorningView(p: Props) {
  const body = (key: string) => p.sections.find((s) => s.key === key)?.body ?? ''
  const steps = ritualSteps(body('ritual'))
  const goals = [body('goal1'), body('goal2'), body('goal3')]
  const choices = [body('choice1'), body('choice2'), body('choice3')].filter((t) => t.trim())
  const actions = [body('action1'), body('action2'), body('action3')].filter((t) => t.trim())
  const todo = lines(body('todo'))
  const intention = body('morning').trim()
  const doneCount = steps.filter((_, i) => p.morning.done.includes(i)).length
  const allDone = steps.length > 0 && doneCount === steps.length
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })

  const [draft, setDraft] = useState('')
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0)
  const thisMonth = p.entries.filter((e) => new Date(e.created_at) >= monthStart).length
  function addEntry() { if (draft.trim()) { p.onAddEntry(draft); setDraft('') } }

  if (p.editing) {
    return (
      <>
        <div className="stack" ref={p.refFor('m-steps')}>
          <div className="card gold">
            <div className="label gold">My morning intention</div>
            <AutoTextarea value={body('morning')} placeholder="Today I intend to…" minHeight={72} onChange={(v) => p.onUpdate('morning', v)} />
          </div>
          <div className="card">
            <div className="label gold">My morning steps</div>
            <div className="muted">One step per line. To add a small hint, write it after a dash, like “Say my intention — Read it out loud”.</div>
            <AutoTextarea value={body('ritual')} placeholder="One step per line…" minHeight={160} onChange={(v) => p.onUpdate('ritual', v)} />
          </div>
        </div>
        <div className="card" ref={p.refFor('m-goal')}>
          <div className="muted">Your goals, to-do list, choices, actions and purpose are written on the Abundance tab, and show up here each morning.</div>
          <button className="btn outline" onClick={p.onEditAbundanceTab}>Edit them on the Abundance tab</button>
        </div>
      </>
    )
  }

  return (
    <>
      <div className="morning-hero" ref={p.refFor('m-steps')}>
        <img className="symbol" src="/symbol.png" alt="My abundance symbol: a glowing gold heart with a wave through it" />
        <div className="label gold">{today}</div>
        <div className="morning-intention">{intention || 'Tap the pencil to write your morning intention.'}</div>
      </div>

      <div className="card">
        <div className="row">
          <div className="label gold">This morning</div>
          <div className="muted">{doneCount} of {steps.length}</div>
        </div>
        {steps.map((s, i) => {
          const on = p.morning.done.includes(i)
          return (
            <button key={i} className={`step ${on ? 'on' : ''}`} role="checkbox" aria-checked={on} onClick={() => p.onToggleStep(i)}>
              <span className="tick">{on && <CheckIcon size={14} />}</span>
              <span className="step-text"><b>{s.title}</b>{s.hint && <small>{s.hint}</small>}</span>
            </button>
          )
        })}
        {allDone && <div className="morning-done">Go live it. ✦</div>}
      </div>

      <div className="card" ref={p.refFor('m-goal')}>
        <div className="label gold">My first goal today</div>
        {goals.every((g) => !g.trim()) && <div className="muted">Write your three goals on the Abundance tab.</div>}
        {goals.map((g, i) => g.trim() && (
          <button key={i} className={`goalbtn ${p.morning.goal === i ? 'on' : ''}`} aria-pressed={p.morning.goal === i} onClick={() => p.onPickGoal(i)}>
            <span className="label">{`Goal ${i + 1}`}</span>
            <span>{g}</span>
          </button>
        ))}
        <div className="label" style={{ marginTop: 4 }}>The one thing I commit to doing for it</div>
        <input className="input" value={p.morning.commitment} placeholder="e.g. DM three kava bars in Tampa" onChange={(e) => p.onCommitment(e.target.value)} />
        {todo.length > 0 && (
          <>
            <div className="label" style={{ marginTop: 4 }}>My to-do list</div>
            <ul className="plainlist">{todo.map((t, i) => <li key={i}>{t}</li>)}</ul>
          </>
        )}
      </div>

      <div className="card violet" ref={p.refFor('m-choices')}>
        <div className="label violet">Today I choose</div>
        {choices.length ? <ul className="plainlist">{choices.map((t, i) => <li key={i}>{t}</li>)}</ul> : <div className="muted">Write your daily choices on the Abundance tab.</div>}
        <div className="label violet" style={{ marginTop: 4 }}>Today I do</div>
        {actions.length ? <ul className="plainlist">{actions.map((t, i) => <li key={i}>{t}</li>)}</ul> : <div className="muted">Write your daily actions on the Abundance tab.</div>}
      </div>

      <div className="card gold" ref={p.refFor('m-abundance')}>
        <div className="row">
          <div className="label gold">Abundance that came to us</div>
          <div className="muted">{thisMonth} this month</div>
        </div>
        <div className="addrow">
          <input className="input" value={draft} placeholder="Introductions, opportunities, free things…" enterKeyHint="done"
            onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addEntry() }} />
          <button className="addbtn" disabled={!draft.trim()} onClick={addEntry}>Add</button>
        </div>
        {p.entries.length === 0 && <div className="muted">Nothing yet. It’s coming.</div>}
        <div className="ablog">
          {p.entries.slice(0, 60).map((e) => (
            <div className="abrow" key={e.id}>
              <span className="abdate">{new Date(e.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
              <span className="abnote">{e.note}{e.pending ? ' · not synced' : ''}</span>
              <button className="iconbtn" style={{ width: 32, height: 32, color: 'var(--dim)' }} aria-label="Delete"
                onClick={() => { if (confirm('Delete this entry?')) p.onRemoveEntry(e.id) }}><CloseIcon size={14} /></button>
            </div>
          ))}
        </div>
      </div>

      <div className="card" ref={p.refFor('m-purpose')}>
        <div className="label gold">My purpose</div>
        <div className={`body serif ${body('purpose').trim() ? '' : 'empty'}`}>{body('purpose').trim() || 'Write your purpose on the Abundance tab.'}</div>
      </div>
    </>
  )
}
