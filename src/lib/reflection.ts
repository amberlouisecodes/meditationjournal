import type { Reflection, Session } from './types'
import { formatDuration } from './stats'

export type StepKey = keyof Reflection

// The four steps of the guided reflection, in the order they're asked.
export const STEPS: { key: StepKey; title: string; short: string; placeholder: string }[] = [
  { key: 'noticed', title: 'What I noticed', short: 'Noticed', placeholder: 'Sensations, images, moments of stillness…' },
  { key: 'old_self', title: 'Old-self habits or emotions that came up', short: 'Old self', placeholder: 'Thoughts, habits or feelings I caught and let go of…' },
  { key: 'new_self', title: 'How I felt as my new self', short: 'New self', placeholder: 'Who I was being, what it felt like…' },
  { key: 'elevated', title: 'My elevated emotions', short: 'Elevated', placeholder: 'Anything else I felt…' },
]

export const ELEVATED_CHIPS = ['Gratitude', 'Joy', 'Love', 'Freedom', 'Awe', 'Wholeness', 'Peace']

export const emptyReflection = (): Reflection => ({ noticed: '', old_self: '', new_self: '', elevated: '' })

// A reflection counts only if it's an object; older sessions have none.
export function hasReflection<T extends Pick<Session, 'reflection'>>(s: T): s is T & { reflection: Reflection } {
  return !!s.reflection && typeof s.reflection === 'object'
}

export const answered = (r: Reflection, key: StepKey) => typeof r[key] === 'string' && r[key].trim() !== ''

// Plain-text version written into `notes`, so the session list and any code
// that only knows about notes keeps working.
export function reflectionSummary(r: Reflection) {
  return STEPS.filter((s) => answered(r, s.key)).map((s) => `${s.short}: ${r[s.key].trim()}`).join('\n')
}

export function shareText(s: Pick<Session, 'started_at' | 'duration_seconds' | 'rating' | 'notes' | 'reflection'>) {
  const d = new Date(s.started_at)
  const date = d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const lines = [`Meditation, ${date}`, `${formatDuration(s.duration_seconds)}${s.rating ? ` · ${s.rating}/5 stars` : ''}`, '']
  if (hasReflection(s)) {
    for (const step of STEPS) lines.push(`${step.title}:`, answered(s.reflection, step.key) ? s.reflection[step.key].trim() : '(skipped)', '')
  } else if (s.notes.trim()) {
    lines.push(s.notes.trim())
  }
  return lines.join('\n').trim()
}

// Share sheet on iPhone; copy to clipboard where sharing isn't available.
// Returns what happened so the button can say so.
export async function shareOrCopy(text: string): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  if (navigator.share) {
    try { await navigator.share({ text }); return 'shared' } catch (e) {
      if ((e as Error)?.name === 'AbortError') return 'cancelled'
    }
  }
  try { await navigator.clipboard.writeText(text); return 'copied' } catch { return 'failed' }
}
