import type { ScriptSection } from './types'

export type Tab = 'rehearse' | 'abundance'

export type Field = { key: string; title: string; placeholder: string }

// A block is one card on screen: a heading and one or more writing spaces.
export type Block = {
  key: string
  chip: string
  title: string
  fields: Field[]
  tone: 'gold' | 'violet' | 'plain'
  statement?: boolean
  numbered?: boolean
  divider?: string
}

const one = (key: string, chip: string, title: string, placeholder: string, extra: Partial<Block> = {}): Block => ({
  key, chip, title, tone: 'plain', fields: [{ key, title, placeholder }], ...extra,
})

const three = (key: string, chip: string, title: string, itemTitle: string, placeholder: string, extra: Partial<Block> = {}): Block => ({
  key, chip, title, tone: 'plain', numbered: true, ...extra,
  fields: [1, 2, 3].map((n) => ({ key: `${key}${n}`, title: `${itemTitle} ${n}`, placeholder })),
})

export const TABS: Record<Tab, { label: string; sub: string; blocks: Block[] }> = {
  rehearse: {
    label: 'Rehearse',
    sub: 'Read through, then close your eyes.',
    blocks: [
      one('intention', 'Intention', 'Intention – Why I meditate', 'Why you sit, what you are creating…', { tone: 'gold', statement: true }),
      one('thoughts', 'Thoughts', 'Thoughts', 'The thoughts you are letting go of…', { divider: 'The old self' }),
      one('habits', 'Habits', 'Automatic habits', 'What you do on autopilot…'),
      one('emotions', 'Emotions', 'Emotions of the past', 'The emotions of the past…'),
      one('beliefs', 'Beliefs', 'Beliefs', 'I can…', { tone: 'violet', statement: true, divider: 'The new self' }),
      one('behaviour', 'Behaviour', 'Behaviour as new personality', 'Acting as someone who…', { tone: 'violet' }),
      one('feelings', 'Feelings', 'Feelings', 'Safe, relaxed, joyful…', { tone: 'violet' }),
    ],
  },
  abundance: {
    label: 'Abundance',
    sub: 'Creating abundance, one day at a time.',
    blocks: [
      one('purpose', 'Purpose', 'My purpose / mission statement', 'What your life is in service of…', { tone: 'gold', statement: true, divider: 'Who I am becoming' }),
      three('goal', 'Goals', 'Three goals in alignment with my purpose', 'Goal', 'A goal that serves your purpose…', { tone: 'violet' }),
      one('morning', 'Morning', 'My morning intention', 'Today I intend to…', { tone: 'gold', statement: true, divider: 'This morning' }),
      one('todo', 'To-do', 'My to-do list', 'One task per line…'),
      three('choice', 'Choices', 'New choices I make daily', 'Choice', 'I choose to…', { divider: 'Every day' }),
      three('action', 'Actions', 'New things I do daily', 'Action', 'Every day I…'),
    ],
  },
}

export const TAB_ORDER: Tab[] = ['rehearse', 'abundance']

// Every writing space, flattened. This is what gets saved and what the AI review reads.
export const DEFAULT_SECTIONS: ScriptSection[] = TAB_ORDER.flatMap((t) =>
  TABS[t].blocks.flatMap((b) => b.fields.map((f) => ({ key: f.key, title: f.title, body: '' }))),
)

export function mergeSections(saved: unknown): ScriptSection[] {
  const list = Array.isArray(saved) ? (saved as Partial<ScriptSection>[]) : []
  return DEFAULT_SECTIONS.map((d) => {
    const match = list.find((s) => s.key === d.key)
    return { ...d, body: typeof match?.body === 'string' ? match.body : '' }
  })
}

export function blockText(block: Block, sections: ScriptSection[]) {
  return block.fields.map((f) => sections.find((s) => s.key === f.key)?.body.trim() ?? '')
}
