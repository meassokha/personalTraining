import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LanguageSwitch } from '../components/LanguageSwitch'
import { Logo } from '../components/Logo'
import { EmptyState } from '../components/ui'
import { useT } from '../i18n/i18n'
import { api } from '../lib/api'
import { webApp } from '../lib/telegram'
import { SetupGate } from '../onboarding/SetupGate'
import Subscribe from '../pages/Subscribe'
import { createRemoteStorage } from '../store/remoteStorage'
import { StoreProvider } from '../store/StoreProvider'
import { AccountContext } from './account'

const Admin = lazy(() => import('../admin/Admin'))

const REQUIRE_TELEGRAM = import.meta.env.VITE_REQUIRE_TELEGRAM === 'true' && !import.meta.env.DEV
const BOT = import.meta.env.VITE_BOT_USERNAME

const Screen = ({ children }) => <div className="mx-auto max-w-lg p-5">{children}</div>

function SignedIn({ children }) {
  const t = useT()
  const [session, setSession] = useState(null)
  const [error, setError] = useState(null)
  const storage = useRef(null)

  const refresh = useCallback(async () => {
    try {
      const { state, revision, ...account } = await api('me')
      storage.current ??= createRemoteStorage({ userId: account.user.id, state, revision, send: (body, options) => api('state', { method: 'PUT', body, ...options }) })
      setSession({ ...account, storage: storage.current })
      setError(null)
    } catch (e) {
      setError(e)
    }
  }, [])

  useEffect(() => {
    refresh()
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') storage.current?.flush({ keepalive: true })
      else refresh()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [refresh])

  const remote = session?.storage
  // A refused save means access ran out while the app was open.
  useEffect(() => remote?.subscribe(() => remote.getStatus() === 'expired' && refresh()), [remote, refresh])

  const account = useMemo(() => session && { ...session, refresh }, [session, refresh])

  if (!account) {
    if (!error) return <Screen><p className="py-12 text-center text-muted">{t('Loading your coach…')}</p></Screen>
    const expiredLink = error.status === 401
    return (
      <Screen>
        <EmptyState title={t(expiredLink ? 'Please reopen the app' : 'Could not load your data')} text={t(expiredLink ? 'Your Telegram sign-in could not be confirmed. Close this window and open the app again from the bot.' : 'Check your connection and try again.')}
          action={<button type="button" className="btn btn-primary" onClick={expiredLink ? () => webApp.close() : refresh}>{expiredLink ? t('Close') : t('Try again')}</button>} />
      </Screen>
    )
  }

  // The panel is its own screen, so it works even when the admin's own subscription has ended.
  if (account.isAdmin && window.location.pathname === '/admin') {
    return <Suspense fallback={<Screen><p className="py-12 text-center text-muted">{t('Loading…')}</p></Screen>}><Admin /></Suspense>
  }

  return (
    <AccountContext.Provider value={account}>
      {account.access.status === 'expired'
        ? <Screen><div className="space-y-4"><div className="flex items-center justify-between"><Logo /><LanguageSwitch /></div>{account.isAdmin && <a className="btn btn-ghost w-full" href="/admin">{t('Open admin panel')}</a>}<Subscribe /></div></Screen>
        : <StoreProvider storage={account.storage}><SetupGate>{children}</SetupGate></StoreProvider>}
    </AccountContext.Provider>
  )
}

export function AccountGate({ children }) {
  if (webApp) return <SignedIn>{children}</SignedIn>
  if (REQUIRE_TELEGRAM) {
    return (
      <Screen>
        <EmptyState title="Open in Telegram" text="iFit runs inside Telegram."
          action={BOT && <a className="btn btn-primary" href={`https://t.me/${BOT}`}>Open the bot</a>} />
      </Screen>
    )
  }
  return <StoreProvider><SetupGate>{children}</SetupGate></StoreProvider>
}
