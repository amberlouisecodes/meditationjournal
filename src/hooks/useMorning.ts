import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { dayKey } from '../lib/stats'
import type { Morning } from '../lib/types'

const cacheKey = (uid: string, day: string) => `morning:${uid}:${day}`
const dirtyKey = (uid: string) => `morning-dirty:${uid}`
const blank = (day: string): Morning => ({ day, done: [], goal: null, commitment: '' })

function read(uid: string, day: string): Morning {
  try { const raw = localStorage.getItem(cacheKey(uid, day)); return raw ? { ...blank(day), ...JSON.parse(raw) } : blank(day) } catch { return blank(day) }
}
function write(uid: string, m: Morning) {
  try { localStorage.setItem(cacheKey(uid, m.day), JSON.stringify(m)) } catch { /* storage full */ }
}
function readDirty(uid: string): string[] {
  try { return JSON.parse(localStorage.getItem(dirtyKey(uid)) ?? '[]') } catch { return [] }
}
function setDirty(uid: string, days: string[]) {
  try { localStorage.setItem(dirtyKey(uid), JSON.stringify([...new Set(days)])) } catch { /* ignore */ }
}

// Today's morning ritual: ticked steps, the goal picked and the commitment.
// Saved on the phone at once and to Supabase shortly after; if the phone is
// offline the day is marked and saved on the next sync.
export function useMorning(userId: string | null) {
  const [day, setDay] = useState(() => dayKey(new Date()))
  const [morning, setMorning] = useState<Morning>(() => blank(day))
  const timer = useRef<number | null>(null)

  const push = useCallback(async (uid: string, m: Morning) => {
    const { error } = await supabase.from('mornings').upsert({
      user_id: uid, day: m.day, done: m.done, goal: m.goal, commitment: m.commitment, updated_at: new Date().toISOString(),
    })
    const dirty = readDirty(uid).filter((d) => d !== m.day)
    setDirty(uid, error ? [...dirty, m.day] : dirty)
  }, [])

  const sync = useCallback(async (uid: string, today: string) => {
    for (const d of readDirty(uid)) await push(uid, read(uid, d))
    if (readDirty(uid).includes(today)) return // keep local edits that haven't reached the server
    const { data, error } = await supabase.from('mornings').select('day,done,goal,commitment')
      .eq('user_id', uid).eq('day', today).maybeSingle()
    if (!error && data) {
      const m: Morning = { day: today, done: Array.isArray(data.done) ? data.done : [], goal: data.goal ?? null, commitment: data.commitment ?? '' }
      write(uid, m)
      setMorning(m)
    }
  }, [push])

  // Roll over to a new day when the app is reopened after midnight.
  useEffect(() => {
    const check = () => { const k = dayKey(new Date()); setDay((d) => (d === k ? d : k)) }
    document.addEventListener('visibilitychange', check)
    const t = window.setInterval(check, 60000)
    return () => { document.removeEventListener('visibilitychange', check); window.clearInterval(t) }
  }, [])

  useEffect(() => {
    if (!userId) return
    setMorning(read(userId, day))
    sync(userId, day)
    const onOnline = () => sync(userId, day)
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [userId, day, sync])

  const change = useCallback((fn: (m: Morning) => Morning, delay = 400) => {
    if (!userId) return
    setMorning((cur) => {
      const next = fn(cur)
      write(userId, next)
      setDirty(userId, [...readDirty(userId), next.day])
      if (timer.current) window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => push(userId, next), delay)
      return next
    })
  }, [userId, push])

  const toggleStep = useCallback((i: number) => change((m) => ({ ...m, done: m.done.includes(i) ? m.done.filter((x) => x !== i) : [...m.done, i].sort() })), [change])
  const pickGoal = useCallback((g: number) => change((m) => ({ ...m, goal: m.goal === g ? null : g })), [change])
  const setCommitment = useCallback((c: string) => change((m) => ({ ...m, commitment: c }), 900), [change])

  return { morning, toggleStep, pickGoal, setCommitment }
}
