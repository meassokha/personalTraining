import { useState } from 'react'
import { ArrowLeft, Crown, Gift } from 'lucide-react'
import { useAccount } from '../account/account'
import { LanguageSwitch } from '../components/LanguageSwitch'
import { Logo } from '../components/Logo'
import { Notice } from '../components/ui'
import { useT } from '../i18n/i18n'
import { api } from '../lib/api'
import Subscribe, { PLAN_NAMES } from '../pages/Subscribe'

/** Shown once the details are in, until the user starts the trial or a payment is approved. */
export default function ChoosePlan() {
  const { billing, trialDays, pendingPayment, refresh } = useAccount()
  const t = useT()
  const [subscribing, setSubscribing] = useState(pendingPayment)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  const startTrial = async () => {
    setBusy(true)
    setFailed(false)
    try {
      await api('trial', { method: 'POST', body: {} })
      await refresh()
    } catch (e) {
      if (e.code === 'trial_used') await refresh()
      else setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-4 p-5">
      <div className="flex items-center justify-between">
        <Logo />
        <LanguageSwitch />
      </div>
      {subscribing ? (
        <>
          <button type="button" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink" onClick={() => setSubscribing(false)}><ArrowLeft size={15} /> {t('Go back')}</button>
          <Subscribe />
        </>
      ) : (
        <>
          <header>
            <h1 className="text-2xl font-bold tracking-tight">{t('Choose how to start')}</h1>
            <p className="mt-1 text-sm text-muted">{t('Your details are saved. Pick one to open your coach.')}</p>
          </header>
          <section className="card space-y-3 !border-accent/50">
            <h2 className="h2 flex items-center gap-2"><Gift size={18} className="text-accent-text" /> {t('{n}-day free trial', { n: trialDays })}</h2>
            <p className="text-sm text-muted">{t('Full access, nothing to pay. Available once per account.')}</p>
            <button type="button" className="btn btn-primary w-full !py-3" disabled={busy} onClick={startTrial}>{t('Start free trial')}</button>
            {failed && <Notice tone="bad">{t('Check your connection and try again.')}</Notice>}
          </section>
          <section className="card space-y-3">
            <h2 className="h2 flex items-center gap-2"><Crown size={18} className="text-amber-500" /> {t('Subscribe')}</h2>
            <ul className="space-y-1 text-sm">
              {billing.plans.map((p) => (
                <li key={p.id} className="flex justify-between gap-3"><span className="text-muted">{t(PLAN_NAMES[p.id])}</span><span className="font-semibold">{p.price} {t('for {n} days', { n: p.days })}</span></li>
              ))}
            </ul>
            <button type="button" className="btn btn-ghost w-full !py-3" onClick={() => setSubscribing(true)}>{t('See subscription')}</button>
          </section>
        </>
      )}
    </div>
  )
}
