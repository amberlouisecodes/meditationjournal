import { useEffect, useRef, useState } from 'react'
import { Sheet } from './Sheet'
import { CheckIcon, PencilIcon, SparkleIcon } from './Icons'
import { AutoTextarea } from './AutoTextarea'
import { MorningView, MORNING_CHIPS } from './MorningView'
import { TABS, TAB_ORDER, type Tab } from '../lib/scriptDefaults'
import type { Morning, ScriptSection } from '../lib/types'

// The chips (and jump targets) along the top of each tab.
export function chipsFor(tab: Tab): { key: string; chip: string; violet?: boolean }[] {
  if (tab === 'morning') return MORNING_CHIPS
  return TABS[tab].blocks.map((b) => ({ key: b.key, chip: b.chip, violet: b.tone === 'violet' }))
}

export type MorningData = {
  morning: Morning
  onToggleStep: (i: number) => void
  onPickGoal: (g: number) => void
  onCommitment: (c: string) => void
}

function TabTitles({ tab, onTab, size }: { tab: Tab; onTab: (t: Tab) => void; size: number }) {
  return (
    <div className="tabs" role="tablist">
      {TAB_ORDER.map((t) => (
        <button key={t} role="tab" aria-selected={t === tab} className={`tab ${t === tab ? 'on' : ''}`} style={{ fontSize: size }}
          onClick={(e) => { e.stopPropagation(); onTab(t) }}>
          {TABS[t].label}
        </button>
      ))}
    </div>
  )
}

function BlockChips({ tab, active, onPick }: { tab: Tab; active: string; onPick: (key: string) => void }) {
  return (
    <div className="chips">
      {chipsFor(tab).map((b) => (
        <button key={b.key} className={`chip ${b.violet ? 'violet' : ''} ${b.key === active ? 'on' : ''}`} onClick={() => onPick(b.key)}>
          {b.chip}
        </button>
      ))}
    </div>
  )
}

type SheetProps = {
  open: boolean
  onClose: () => void
  editing: boolean
  setEditing: (v: boolean) => void
  initialTab: Tab
  initialKey: string
  sections: ScriptSection[]
  onUpdate: (key: string, body: string) => void
  onFlush: () => void
  saving: boolean
  onOpenReview: () => void
  morningData: MorningData
  // "My pages": shown as a tab of the app, always in editing mode.
  asPage?: boolean
}

export function RehearseSheet({ open, onClose, editing, setEditing, initialTab, initialKey, sections, onUpdate, onFlush, saving, onOpenReview, morningData, asPage }: SheetProps) {
  const [tab, setTab] = useState<Tab>(initialTab)
  const [active, setActive] = useState(initialKey)
  const bodyRef = useRef<HTMLDivElement>(null)
  const blockRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const scrollingTo = useRef<string | null>(null)
  const blocks = TABS[tab].blocks
  const targets = chipsFor(tab)
  const refFor = (key: string) => (el: HTMLDivElement | null) => { blockRefs.current[key] = el }
  const bodyOf = (key: string) => sections.find((s) => s.key === key)?.body ?? ''

  function jump(key: string, smooth = true) {
    const el = blockRefs.current[key]
    const body = bodyRef.current
    if (!el || !body) return
    scrollingTo.current = key
    setActive(key)
    body.scrollTo({ top: el.offsetTop - 4, behavior: smooth ? 'smooth' : 'auto' })
    window.setTimeout(() => { scrollingTo.current = null }, smooth ? 600 : 0)
  }

  // Open on the tab and card that were showing on the small card.
  useEffect(() => {
    if (!open || asPage) return
    setTab(initialTab)
    const t = window.setTimeout(() => jump(initialKey, false), 40)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialTab, initialKey])

  function switchTab(t: Tab) {
    if (t === tab) return
    onFlush()
    setTab(t)
    setActive(chipsFor(t)[0].key)
    bodyRef.current?.scrollTo({ top: 0 })
  }

  function onScroll() {
    if (scrollingTo.current) return
    const body = bodyRef.current
    if (!body) return
    const line = body.scrollTop + 40
    let best = targets[0]?.key
    for (const b of targets) {
      const el = blockRefs.current[b.key]
      if (el && el.offsetTop <= line) best = b.key
    }
    if (best && best !== active) setActive(best)
  }

  function close() { if (editing) { onFlush(); setEditing(false) } onClose() }

  return (
    <Sheet open={open} onClose={close} bodyRef={bodyRef} onBodyScroll={onScroll} inline={asPage} head={
      <>
        <div className="row">
          <div>
            {asPage && <div className="page-title">My pages</div>}
            <TabTitles tab={tab} size={asPage ? 20 : 26} onTab={switchTab} />
            <div className="peek-sub">{asPage ? (saving ? 'Saving…' : 'Tap any text to change it. It saves as you type.') : editing ? (saving ? 'Saving…' : 'Editing · saves as you type') : TABS[tab].sub}</div>
          </div>
          {!asPage && <div style={{ display: 'flex', gap: 8 }}>
            {!editing && <button className="iconbtn gold" onClick={onOpenReview} aria-label="AI review"><SparkleIcon /></button>}
            <button className={`iconbtn ${editing ? 'gold' : 'outlined'}`} onClick={() => { if (editing) onFlush(); setEditing(!editing) }} aria-label={editing ? 'Done' : 'Edit'}>
              {editing ? <CheckIcon /> : <PencilIcon />}
            </button>
          </div>}
        </div>
        <BlockChips tab={tab} active={active} onPick={(k) => jump(k)} />
      </>
    }>
      {tab === 'morning' && (
        <MorningView sections={sections} editing={editing} onUpdate={onUpdate} refFor={refFor}
          onEditAbundanceTab={() => switchTab('abundance')} {...morningData} />
      )}
      {tab !== 'morning' && blocks.map((b) => (
        <div key={b.key} className="stack" ref={refFor(b.key)}>
          {b.divider && <div className="label" style={{ paddingTop: 6 }}>{b.divider}</div>}
          <div className={`card ${b.tone === 'plain' ? '' : b.tone}`}>
            <div className={`label ${b.tone === 'violet' ? 'violet' : 'gold'}`}>{b.title}</div>
            {b.fields.map((f, i) => {
              const text = bodyOf(f.key)
              const content = editing ? (
                <AutoTextarea value={text} placeholder={f.placeholder} minHeight={b.numbered ? 56 : 96} onChange={(v) => onUpdate(f.key, v)} />
              ) : (
                <div className={`body ${b.statement ? 'serif' : ''} ${text.trim() ? '' : 'empty'}`}>
                  {text.trim() || 'Nothing written yet'}
                </div>
              )
              return b.numbered ? (
                <div key={f.key} className="numrow">
                  <span className={`num ${b.tone === 'violet' ? 'violet' : ''}`}>{i + 1}</span>
                  <div style={{ flexGrow: 1, minWidth: 0 }}>{content}</div>
                </div>
              ) : <div key={f.key}>{content}</div>
            })}
          </div>
        </div>
      ))}
      <div style={{ height: '70vh', flexShrink: 0 }} />
    </Sheet>
  )
}
