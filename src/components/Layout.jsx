import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { BookOpen, CalendarDays, Dumbbell, LayoutDashboard, LineChart, Menu, Moon, Play, Settings, Sun, UserRound } from 'lucide-react'
import { updateSettings } from '../store/actions'
import { useStore } from '../store/store'
import { cx } from '../lib/utils'
import { Modal, Notice } from './ui'

const NAV = [
  { to: '/', label: 'Dashboard', short: 'Home', icon: LayoutDashboard },
  { to: '/plan', label: 'My Training Plan', short: 'Plan', icon: CalendarDays },
  { to: '/exercises', label: 'Exercise Library', short: 'Library', icon: BookOpen },
  { to: '/workout', label: 'Start Workout', short: 'Train', icon: Play },
  { to: '/progress', label: 'Progress', short: 'Progress', icon: LineChart },
  { to: '/profile', label: 'My Profile', short: 'Profile', icon: UserRound },
  { to: '/settings', label: 'Settings', short: 'Settings', icon: Settings },
]
const TABS = ['/', '/plan', '/workout', '/progress']

export function Layout() {
  const { state, run, saveFailed } = useStore()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [more, setMore] = useState(false)
  const live = state.activeSession
  const inWorkout = pathname === '/workout' && live
  const light = state.settings.theme === 'light'

  useEffect(() => {
    window.scrollTo(0, 0)
    setMore(false)
  }, [pathname])

  const themeButton = (
    <button type="button" className="icon-btn" onClick={() => run(updateSettings, { theme: light ? 'dark' : 'light' })} aria-label={light ? 'Switch to dark mode' : 'Switch to light mode'}>
      {light ? <Moon size={18} /> : <Sun size={18} />}
    </button>
  )

  return (
    <div className="min-h-dvh lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-line bg-surface p-4 lg:flex">
        <div className="mb-6 flex items-center gap-3 px-2">
          <span className="grid size-10 place-items-center rounded-xl bg-accent text-accent-ink"><Dumbbell size={22} /></span>
          <p className="text-sm leading-tight font-bold">My Resistance<br />Coach</p>
        </div>
        <nav className="space-y-1">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition', isActive ? 'bg-accent/15 text-ink' : 'text-muted hover:bg-raised hover:text-ink')}>
              {({ isActive }) => (<><Icon size={18} className={isActive ? 'text-accent-text' : ''} />{label}</>)}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex items-center justify-between px-2 text-xs text-muted">Theme {themeButton}</div>
      </aside>

      {!inWorkout && (
        <div className="flex items-center justify-between border-b border-line px-4 py-2.5 lg:hidden">
          <span className="flex items-center gap-2 text-sm font-bold"><Dumbbell size={18} className="text-accent-text" /> My Resistance Coach</span>
          {themeButton}
        </div>
      )}

      <main className={cx('mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8', inWorkout ? 'pb-8' : 'pb-28 lg:pb-8')}>
        {saveFailed && <div className="mb-4"><Notice tone="bad" title="Changes are not being saved">Browser storage is unavailable or full. Export a backup from Settings.</Notice></div>}
        {live && pathname !== '/workout' && (
          <div className="mb-4">
            <Notice tone="accent" title={`Workout in progress: ${live.name}`} action={<button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('/workout')}><Play size={14} /> Resume</button>}>
              Your sets are saved.
            </Notice>
          </div>
        )}
        <Outlet />
      </main>

      {!inWorkout && (
        <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
          {NAV.filter((n) => TABS.includes(n.to)).map(({ to, short, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cx('flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium', isActive ? 'text-accent-text' : 'text-muted')}>
              <Icon size={20} />{short}
            </NavLink>
          ))}
          <button type="button" onClick={() => setMore(true)} className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted">
            <Menu size={20} />More
          </button>
        </nav>
      )}
      {more && (
        <Modal title="More" onClose={() => setMore(false)}>
          <div className="space-y-1 pb-2">
            {NAV.filter((n) => !TABS.includes(n.to)).map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} onClick={() => setMore(false)} className="flex items-center gap-3 rounded-xl bg-raised/60 px-4 py-3.5 font-medium">
                <Icon size={19} className="text-accent-text" />{label}
              </NavLink>
            ))}
          </div>
        </Modal>
      )}
    </div>
  )
}
