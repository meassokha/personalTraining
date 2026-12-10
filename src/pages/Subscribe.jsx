import { useEffect, useState } from 'react'
import { RefreshCw, Send, Upload } from 'lucide-react'
import { useAccount } from '../account/account'
import { Badge, EmptyState, Notice, PageHeader } from '../components/ui'
import { useT } from '../i18n/i18n'
import { api } from '../lib/api'
import { toJpegDataUrl } from '../lib/image'
import { cx, formatDate } from '../lib/utils'

const ERRORS = {
  already_pending: 'You already have a payment waiting for review.',
  payments_not_configured: 'Payments are not set up yet. Please contact support.',
  too_large: 'That image is too large. Try a normal screenshot.',
  bad_image: 'That file could not be read as an image.',
  promo_invalid: 'That promo code is not valid.',
  promo_expired: 'That promo code has expired.',
  promo_used: 'You have already used that promo code.',
  promo_exhausted: 'That promo code has been fully used.',
}

export const PLAN_NAMES = { monthly: 'Monthly', yearly: 'Yearly' }

const STATUS = {
  trial: { tone: 'accent', label: 'Free trial', text: 'Your free trial ends' },
  active: { tone: 'good', label: 'Subscribed', text: 'Your subscription runs until' },
  expired: { tone: 'bad', label: 'Expired', text: 'Your access ended' },
}

export default function Subscribe() {
  const account = useAccount()
  const t = useT()
  const [image, setImage] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [qrMissing, setQrMissing] = useState(false)
  const [code, setCode] = useState('')
  const [promo, setPromo] = useState(null)
  const [applying, setApplying] = useState(false)
  const [promoError, setPromoError] = useState(null)
  const [planId, setPlanId] = useState(null)
  const [qr, setQr] = useState(null)
  const signedIn = Boolean(account)

  useEffect(() => {
    if (!signedIn) return
    // The admin's uploaded code, or the file shipped with the site if there is none.
    api('khqr').then(({ image: saved }) => setQr(saved ?? '/khqr.png'), () => setQrMissing(true))
  }, [signedIn])

  if (!account) return <EmptyState title={t('Subscription')} text={t('Open the app inside Telegram to see your subscription.')} />

  const { access, billing, pendingPayment, refresh } = account
  const status = STATUS[access.status]
  const fail = (key, fallback) => t(ERRORS[key] ?? fallback)

  const choose = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError(null)
    try {
      setImage(await toJpegDataUrl(file))
    } catch {
      setError(t(ERRORS.bad_image))
    }
  }

  const discount = promo?.kind === 'percent' ? promo : null
  const plan = billing.plans.find((p) => p.id === planId) ?? billing.plans[0]
  const priceOf = (p) => discount?.prices[p.id] ?? p.price
  const price = plan && priceOf(plan)

  const apply = async (e) => {
    e.preventDefault()
    setApplying(true)
    setPromoError(null)
    try {
      const result = await api('promo', { method: 'POST', body: { code } })
      setPromo(result)
      setCode('')
      if (result.kind === 'days') await refresh()
    } catch (e) {
      setPromo(null)
      setPromoError(fail(e.code, 'Could not check the code. Please try again.'))
    } finally {
      setApplying(false)
    }
  }

  const submit = async () => {
    setBusy(true)
    setError(null)
    try {
      await api('payment', { method: 'POST', body: { image, plan: plan.id, promoCode: discount?.code } })
      setImage(null)
      setPromo(null)
      await refresh()
    } catch (e) {
      setError(fail(e.code, 'Could not send the screenshot. Please try again.'))
      if (e.code?.startsWith('promo_')) setPromo(null)
      if (e.code === 'already_pending') await refresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader eyebrow={t('Account')} title={t('Subscription')} />
      {status && (
        <section className="card space-y-2">
          <Badge tone={status.tone}>{t(status.label)}</Badge>
          <p className="text-sm text-muted">{t(status.text)} <span className="font-semibold text-ink">{formatDate(new Date(access.until), { day: 'numeric', month: 'long', year: 'numeric' })}</span>{access.status !== 'expired' && ` (${t('{n} days left', { n: access.daysLeft })})`}.</p>
          {access.status === 'expired' && <p className="text-sm text-muted">{t('Your plans and history are kept. Subscribe to use them again.')}</p>}
        </section>
      )}

      <form className="card space-y-3" onSubmit={apply}>
        <h2 className="h2">{t('Promo code')}</h2>
        <div className="flex gap-2">
          <input className="field uppercase" aria-label={t('Promo code')} autoCapitalize="characters" autoComplete="off" maxLength={24} value={code} onChange={(e) => setCode(e.target.value)} placeholder={t('Enter code')} />
          <button type="submit" className="btn btn-ghost" disabled={applying || !code.trim()}>{applying ? t('Checking…') : t('Apply')}</button>
        </div>
        {promo?.kind === 'days' && <Notice tone="accent">{t('{n} free days added to your account.', { n: promo.days })}</Notice>}
        {discount && <Notice tone="accent">{t('{n}% off applied.', { n: discount.percent })} {t('Pay')} <span className="font-semibold text-ink">{price}</span> {t('and upload the screenshot below.')}</Notice>}
        {promoError && <Notice tone="bad">{promoError}</Notice>}
      </form>

      {pendingPayment ? (
        <Notice tone="accent" title={t('Payment waiting for review')} action={<button type="button" className="btn btn-ghost btn-sm" onClick={refresh}><RefreshCw size={14} /> {t('Check again')}</button>}>
          {t('We will send you a Telegram message once it is reviewed.')}
        </Notice>
      ) : !plan ? (
        <Notice title={t('Payments are not open yet')}>{t('Subscriptions will be available soon.')}</Notice>
      ) : (
        <section className="card space-y-4">
          <div>
            <h2 className="h2 mb-2">{t('Choose a plan')}</h2>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t('Choose a plan')}>
              {billing.plans.map((p) => (
                <button key={p.id} type="button" role="radio" aria-checked={p.id === plan.id} onClick={() => setPlanId(p.id)}
                  className={cx('rounded-xl border p-3 text-left transition', p.id === plan.id ? 'border-accent bg-accent/15' : 'border-line bg-raised/50 hover:bg-raised')}>
                  <span className="block text-xs font-medium text-muted">{t(PLAN_NAMES[p.id])}</span>
                  <span className="block text-xl font-bold">{priceOf(p)} {discount && <s className="text-xs font-normal text-muted">{p.price}</s>}</span>
                  <span className="block text-xs text-muted">{t('for {n} days', { n: p.days })}</span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-sm text-muted">{t('Days you have left are kept and the new ones are added after them.')}</p>
          </div>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
            <li>{t('Take a screenshot of the KHQR below.')}</li>
            <li>{t('In your banking app, open Scan QR and pick that screenshot from your photos.')}</li>
            <li>{t('Pay {price} and take a screenshot of the successful transaction.', { price })}</li>
            <li>{t('Upload it here.')}</li>
          </ol>
          {qrMissing
            ? <Notice tone="bad" title={t('QR code unavailable')}>{t('Please contact support before paying.')}</Notice>
            : qr && <img src={qr} alt={t('KHQR payment code')} className="mx-auto w-full max-w-xs rounded-xl bg-white p-2" onError={() => setQrMissing(true)} />}
          <label className="btn btn-ghost w-full cursor-pointer">
            <Upload size={16} /> {image ? t('Choose a different screenshot') : t('Upload payment screenshot')}
            <input type="file" accept="image/*" className="sr-only" onChange={choose} />
          </label>
          {image && (
            <>
              <img src={image} alt={t('Your payment screenshot')} className="mx-auto max-h-72 rounded-xl" />
              <button type="button" className="btn btn-primary w-full" disabled={busy || qrMissing || !qr} onClick={submit}><Send size={16} /> {busy ? t('Sending…') : t('Send for review')}</button>
            </>
          )}
          {error && <Notice tone="bad">{error}</Notice>}
        </section>
      )}
    </div>
  )
}
