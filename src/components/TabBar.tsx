import { BarsIcon, HeartIcon, PencilIcon, SunIcon } from './Icons'

export type View = 'home' | 'morning' | 'journal' | 'pages'

const ITEMS: { view: View; label: string; Icon: (p: { size?: number }) => JSX.Element }[] = [
  { view: 'home', label: 'Home', Icon: HeartIcon },
  { view: 'morning', label: 'Morning', Icon: SunIcon },
  { view: 'journal', label: 'Journal', Icon: BarsIcon },
  { view: 'pages', label: 'My pages', Icon: PencilIcon },
]

export function TabBar({ view, onView }: { view: View; onView: (v: View) => void }) {
  return (
    <nav className="tabbar">
      {ITEMS.map(({ view: v, label, Icon }) => (
        <button key={v} className={v === view ? 'on' : ''} aria-current={v === view ? 'page' : undefined} onClick={() => onView(v)}>
          <Icon size={22} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  )
}
