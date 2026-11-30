export type Session = {
  id: string
  user_id: string
  started_at: string
  duration_seconds: number
  rating: number | null
  notes: string
  track_name: string
  // Guided reflection. null/missing on sessions saved before reflections existed
  // or logged with "Log time only".
  reflection?: Reflection | null
  pending?: boolean
}

// Each answer is plain text; an empty string means that step was skipped.
export type Reflection = {
  noticed: string
  old_self: string
  new_self: string
  elevated: string
}

export type ScriptSection = { key: string; title: string; body: string }

export type AiReview = {
  id: string
  content: string
  sessions_reviewed: number
  created_at: string
}

export type Period = 'day' | 'week' | 'month' | 'year'
