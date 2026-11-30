import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { AbundanceEntry } from '../lib/types'

const cacheKey = (uid: string) => `abundance:${uid}`
const pendingKey = (uid: string) => `abundance-pending:${uid}`

function readJson<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : fallback } catch { return fallback }
}
function writeJson(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage full or blocked */ }
}

// The abundance log works like sessions: shown from the phone's copy at once,
// saved to Supabase, and queued for retry if the phone is offline.
export function useAbundance(userId: string | null) {
  const [entries, setEntries] = useState<AbundanceEntry[]>([])

  const sync = useCallback(async (uid: string) => {
    const pending = readJson<AbundanceEntry[]>(pendingKey(uid), [])
    const stillPending: AbundanceEntry[] = []
    for (const p of pending) {
      const { pending: _p, ...row } = p
      const { error } = await supabase.from('abundance_log').upsert(row)
      if (error) stillPending.push(p)
    }
    writeJson(pendingKey(uid), stillPending)
    const { data, error } = await supabase.from('abundance_log').select('id,user_id,note,created_at')
      .eq('user_id', uid).order('created_at', { ascending: false }).limit(1000)
    if (!error && data) {
      const merged = [...stillPending, ...(data as AbundanceEntry[])]
      setEntries(merged)
      writeJson(cacheKey(uid), merged)
    }
  }, [])

  useEffect(() => {
    if (!userId) { setEntries([]); return }
    setEntries(readJson<AbundanceEntry[]>(cacheKey(userId), []))
    sync(userId)
    const onOnline = () => sync(userId)
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [userId, sync])

  const add = useCallback(async (note: string) => {
    if (!userId || !note.trim()) return
    const row: AbundanceEntry = { id: crypto.randomUUID(), user_id: userId, note: note.trim(), created_at: new Date().toISOString() }
    setEntries((cur) => { const next = [row, ...cur]; writeJson(cacheKey(userId), next); return next })
    const { error } = await supabase.from('abundance_log').insert(row)
    if (error) {
      writeJson(pendingKey(userId), [...readJson<AbundanceEntry[]>(pendingKey(userId), []), { ...row, pending: true }])
      setEntries((cur) => cur.map((e) => (e.id === row.id ? { ...e, pending: true } : e)))
    }
  }, [userId])

  const remove = useCallback(async (id: string) => {
    if (!userId) return
    setEntries((cur) => { const next = cur.filter((e) => e.id !== id); writeJson(cacheKey(userId), next); return next })
    writeJson(pendingKey(userId), readJson<AbundanceEntry[]>(pendingKey(userId), []).filter((e) => e.id !== id))
    await supabase.from('abundance_log').delete().eq('id', id)
  }, [userId])

  return { entries, add, remove }
}
