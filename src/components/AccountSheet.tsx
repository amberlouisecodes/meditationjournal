import { useState } from 'react'
import { Sheet } from './Sheet'
import { supabase } from '../lib/supabase'
import type { AbundanceEntry, Session } from '../lib/types'

// Saves every session (with reflections) and the abundance log as a JSON file.
// On iPhone this opens the share sheet so it can go to Files; elsewhere it downloads.
async function exportSessions(sessions: Session[], abundance: AbundanceEntry[]): Promise<string> {
  const rows = sessions.map(({ pending, ...s }) => ({ ...s, reflection: s.reflection ?? null, not_synced: !!pending }))
  const log = abundance.map(({ pending, ...e }) => ({ ...e, not_synced: !!pending }))
  const json = JSON.stringify({ exported_at: new Date().toISOString(), count: rows.length, sessions: rows, abundance_log: log }, null, 2)
  const name = `meditation-journal-${new Date().toISOString().slice(0, 10)}.json`
  const file = new File([json], name, { type: 'application/json' })
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return '' } catch (e) {
      if ((e as Error)?.name === 'AbortError') return ''
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url; a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
  return `Exported ${rows.length} session${rows.length === 1 ? '' : 's'}.`
}

export function AccountSheet({ open, onClose, email, trackName, onClearTrack, sessions, abundance }: {
  open: boolean; onClose: () => void; email: string; trackName: string | null; onClearTrack: () => void; sessions: Session[]; abundance: AbundanceEntry[]
}) {
  const [msg, setMsg] = useState('')
  return (
    <Sheet open={open} onClose={onClose} head={<div className="sheet-title">Account</div>}>
      <div className="card">
        <div className="label">Signed in as</div>
        <div className="body">{email}</div>
      </div>
      {trackName && (
        <div className="card">
          <div className="label">Track</div>
          <div className="body">{trackName}</div>
          <button className="btn ghost" onClick={() => { onClearTrack(); onClose() }}>Remove track from this device</button>
        </div>
      )}
      <div className="card">
        <div className="label">Your data</div>
        <div className="muted">Download every session, reflection and abundance entry as a backup file.</div>
        <button className="btn outline" disabled={sessions.length === 0 && abundance.length === 0}
          onClick={() => exportSessions(sessions, abundance).then(setMsg, () => setMsg('Export failed. Please try again.'))}>
          Export my journal
        </button>
        {msg && <div className="muted">{msg}</div>}
      </div>
      <div className="muted">Your sessions, script and reviews are private to your account. Your track stays on this phone.</div>
      <button className="btn outline" onClick={() => supabase.auth.signOut()}>Sign out</button>
    </Sheet>
  )
}
