import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { BookOpen, CalendarDays, CircleUserRound, CreditCard, Crown, LayoutDashboard, LineChart, Menu, Moon, Play, Settings, ShieldCheck, Sun, UserRound } from 'lucide-react'
import { useAccount, useSyncStatus } from '../account/account'
import { useT } from '../i18n/i18n'
import { paintTelegram, webApp } from '../lib/telegram'
import { updateSettings } from '../store/actions'
import { useStore } from '../store/store'
import { cx } from '../lib/utils'
import { LanguageSwitch } from './LanguageSwitch'
import { Logo } from './Logo'
import { MuscleBanner, sessionDay } from './MuscleBanner'
import { Modal, Notice } from './ui'

const NAV = [
  { to: '/', label: 'Dashboard', short: 'Home', icon: LayoutDashboard },
  { to: '/plan', label: 'My Training Plan', short: 'Plan', icon: CalendarDays },
  { to: '/exercises', label: 'Exercise Library', short: 'Library', icon: BookOpen },
  { to: '/workout', label: 'Start Workout', short: 'Train', icon: Play },
  { to: '/progress', label: 'Progress', short: 'Progress', icon: LineChart },
  { to: '/profile', label: 'My Profile', short: 'Profile', icon: UserRound },
  { to: '/settings', label: 'Settings', short: 'Settings', icon: Settings },
  { to: '/subscribe', label: 'Subscription', short: 'Subscribe', icon: CreditCard, account: true },
]
const TABS = ['/', '/plan', '/workout', '/progress']
const TRIAL_WARNING_DAYS = 5

const SYNC_PROBLEMS = {
  offline: { title: 'Not saved online yet', text: 'Your changes are kept on this device and will upload when the connection returns.' },
  conflict: { title: 'Updated on another device', text: 'Reload to get the latest data. Recent changes made here were not saved.', reload: true },
  too_large: { title: 'Your history is too large to save', text: 'Please contact support.' },
  signed_out: { title: 'Sign-in expired', text: 'Close the app and open it again from the bot to save your changes.' },
}

export function Layout() {
  const { state, run, saveFailed } = useStore()
  const t = useT()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [more, setMore] = useState(false)
  const live = state.activeSession
  const inWorkout = pathname === '/workout' && live
  const light = state.settings.theme === 'light'
  const account = useAccount()
  const sync = SYNC_PROBLEMS[useSyncStatus()]
  const problem = sync && { title: t(sync.title), text: t(sync.text) }
  const nav = NAV.filter((n) => account || !n.account)

  useEffect(() => paintTelegram(light), [light])

  useEffect(() => {
    if (!webApp?.isVersionAtLeast('6.1')) return undefined
    if (pathname === '/') {
      webApp.BackButton.hide()
      return undefined
    }
    // Opened straight on an inner page (from a bot button) there is nothing to go back to.
    const back = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'))
    webApp.BackButton.onClick(back)
    webApp.BackButton.show()
    return () => webApp.BackButton.offClick(back)
  }, [pathname, navigate])

  useEffect(() => {
    window.scrollTo(0, 0)
    setMore(false)
  }, [pathname])

  const themeButton = (
    <button type="button" className="icon-btn" onClick={() => run(updateSettings, { theme: light ? 'dark' : 'light' })} aria-label={light ? t('Switch to dark mode') : t('Switch to light mode')}>
      {light ? <Moon size={18} /> : <Sun size={18} />}
    </button>
  )

  const topActions = (
    <div className="flex items-center gap-1">
      <LanguageSwitch />
      <Link to="/subscribe" className="inline-flex h-9 items-center gap-1 rounded-full border border-amber-500/50 bg-amber-500/10 px-2.5 text-xs font-bold text-amber-500" aria-label={t('VIP: my subscription plan')} title={t('VIP: my subscription plan')}>
        <Crown size={15} /> VIP
      </Link>
      <Link to="/profile" className="icon-btn !rounded-full" aria-label={t('My Profile')} title={t('My Profile')}><CircleUserRound size={21} /></Link>
    </div>
  )

  return (
    <div className="min-h-dvh lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-line bg-surface p-4 lg:flex">
        <Logo className="mb-6 px-2" />
        <nav className="space-y-1">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition', isActive ? 'bg-accent/15 text-ink' : 'text-muted hover:bg-raised hover:text-ink')}>
              {({ isActive }) => (<><Icon size={18} className={isActive ? 'text-accent-text' : ''} />{t(label)}</>)}
            </NavLink>
          ))}
          {account?.isAdmin && (
            <a href="/admin" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted transition hover:bg-raised hover:text-ink"><ShieldCheck size={18} />{t('Admin panel')}</a>
          )}
        </nav>
        <div className="mt-auto flex items-center justify-between px-2 text-xs text-muted">{t('Theme')} {themeButton}</div>
      </aside>

      {!inWorkout && (
        <div className="flex items-center justify-between border-b border-line px-4 py-2.5 lg:hidden">
          <Logo />
          <div className="flex items-center gap-1">{topActions}{themeButton}</div>
        </div>
      )}

      <main className={cx('mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8', inWorkout ? 'pb-8' : 'pb-28 lg:pb-8')}>
        <div className="mb-4 flex justify-end max-lg:hidden">{topActions}</div>
        {saveFailed && <div className="mb-4"><Notice tone="bad" title={t('Changes are not being saved')}>{t('Browser storage is unavailable or full. Export a backup from Settings.')}</Notice></div>}
        {live && pathname !== '/workout' && (
          <div className="mb-4">
            <MuscleBanner day={sessionDay(live, state.plans)} eyebrow={t('Workout in progress')} title={t(live.name)} subtitle={t('Your sets are saved.')}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('/workout')}><Play size={14} /> {t('Resume')}</button>
            </MuscleBanner>
          </div>
        )}
        {sync && (
          <div className="mb-4">
            <Notice tone="bad" title={problem.title} action={sync.reload && <button type="button" className="btn btn-primary btn-sm" onClick={() => window.location.reload()}>{t('Reload')}</button>}>{problem.text}</Notice>
          </div>
        )}
        {account?.access.status === 'trial' && account.access.daysLeft <= TRIAL_WARNING_DAYS && pathname !== '/subscribe' && !inWorkout && (
          <div className="mb-4">
            <Notice title={t('Free trial: {n} days left', { n: account.access.daysLeft })} action={<button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('/subscribe')}>{t('Subscribe')}</button>}>
              {t('Subscribe now and your remaining trial days are kept.')}
            </Notice>
          </div>
        )}
        <Outlet />
      </main>

      {!inWorkout && (
        <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
          {NAV.filter((n) => TABS.includes(n.to)).map(({ to, short, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cx('flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium', isActive ? 'text-accent-text' : 'text-muted')}>
              <Icon size={20} />{t(short)}
            </NavLink>
          ))}
          <button type="button" onClick={() => setMore(true)} className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted">
            <Menu size={20} />{t('More')}
          </button>
        </nav>
      )}
      {more && (
        <Modal title={t('More')} onClose={() => setMore(false)}>
          <div className="space-y-1 pb-2">
            {nav.filter((n) => !TABS.includes(n.to)).map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} onClick={() => setMore(false)} className="flex items-center gap-3 rounded-xl bg-raised/60 px-4 py-3.5 font-medium">
                <Icon size={19} className="text-accent-text" />{t(label)}
              </NavLink>
            ))}
            {account?.isAdmin && (
              <a href="/admin" className="flex items-center gap-3 rounded-xl bg-raised/60 px-4 py-3.5 font-medium"><ShieldCheck size={19} className="text-accent-text" />{t('Admin panel')}</a>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}
