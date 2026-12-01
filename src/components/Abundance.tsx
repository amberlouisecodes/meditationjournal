import { useEffect, useRef, useState } from 'react'
import { Sheet } from './Sheet'
import { CloseIcon } from './Icons'
import type { AbundanceEntry } from '../lib/types'

const fmt = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

export function thisMonthCount(entries: AbundanceEntry[]) {
  const start = new Date(); start.setDate(1); start.setHours(0, 0, 0, 0)
  return entries.filter((e) => new Date(e.created_at) >= start).length
}

function AddRow({ onAdd, autoFocus }: { onAdd: (note: string) => void; autoFocus?: boolean }) {
  const [draft, setDraft] = useState('')
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { if (autoFocus) window.setTimeout(() => input.current?.focus(), 350) }, [autoFocus])
  const add = () => { if (draft.trim()) { onAdd(draft); setDraft('') } }
  return (
    <div className="addrow">
      <input ref={input} className="input" value={draft} placeholder="An intro, an opportunity, something free…" enterKeyHint="done"
        onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') add() }} />
      <button className="addbtn" disabled={!draft.trim()} onClick={add}>Add</button>
    </div>
  )
}

function Rows({ entries, onRemove, limit }: { entries: AbundanceEntry[]; onRemove?: (id: string) => void; limit?: number }) {
  if (!entries.length) return <div className="muted">Nothing yet. It's coming.</div>
  return (
    <div className="ablog">
      {entries.slice(0, limit ?? entries.length).map((e) => (
        <div className="abrow" key={e.id}>
          <span className="abdate">{fmt(e.created_at)}</span>
          <span className="abnote">{e.note}{e.pending ? ' · not synced' : ''}</span>
          {onRemove && (
            <button className="iconbtn" style={{ width: 32, height: 32, color: 'var(--dim)' }} aria-label="Delete"
              onClick={() => { if (confirm('Delete this entry?')) onRemove(e.id) }}><CloseIcon size={14} /></button>
          )}
        </div>
      ))}
    </div>
  )
}

// The full log, for the Journal tab.
export function AbundanceLog({ entries, onAdd, onRemove }: { entries: AbundanceEntry[]; onAdd: (n: string) => void; onRemove: (id: string) => void }) {
  return (
    <div className="card gold">
      <div className="row">
        <div className="label gold">Abundance that came to us</div>
        <div className="muted">{thisMonthCount(entries)} this month</div>
      </div>
      <AddRow onAdd={onAdd} />
      <Rows entries={entries} onRemove={onRemove} />
    </div>
  )
}

// Quick add from the Home screen.
export function QuickAbundanceSheet({ open, onClose, entries, onAdd, onSeeAll }: {
  open: boolean; onClose: () => void; entries: AbundanceEntry[]; onAdd: (n: string) => void; onSeeAll: () => void
}) {
  return (
    <Sheet open={open} onClose={onClose} head={
      <div className="row">
        <div>
          <div className="label gold">{thisMonthCount(entries)} this month</div>
          <div className="sheet-title">What came to us?</div>
        </div>
      </div>
    }>
      {open && <AddRow onAdd={onAdd} autoFocus />}
      <Rows entries={entries} limit={5} />
      {entries.length > 5 && <button className="btn ghost" onClick={onSeeAll}>See the whole log in Journal</button>}
    </Sheet>
  )
}
