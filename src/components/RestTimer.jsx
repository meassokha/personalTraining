import { useEffect, useRef } from 'react'
import { SkipForward } from 'lucide-react'
import { adjustRest } from '../engine/session'
import { useT } from '../i18n/i18n'
import { beep, buzz, useNow } from '../lib/device'
import { formatClock } from '../lib/utils'
import { updateActive } from '../store/actions'
import { useStore } from '../store/store'

export function RestTimer({ nextLabel }) {
  const { state, run } = useStore()
  const t = useT()
  const { activeSession: session, settings } = state
  const rest = session.rest
  const paused = Boolean(session.pausedAt)
  const now = useNow(Boolean(rest) && !paused)
  const remaining = rest ? (rest.remaining ?? Math.max(0, (rest.endsAt - now) / 1000)) : 0
  const announced = useRef(null)

  useEffect(() => {
    if (!rest || paused || !rest.endsAt || Date.now() < rest.endsAt || announced.current === rest.endsAt) return
    announced.current = rest.endsAt
    // Stay quiet if the rest expired long ago, for example after reopening the app.
    if (Date.now() - rest.endsAt < 5000) {
      if (settings.sound) beep()
      if (settings.vibrate) buzz()
    }
    run(updateActive, (s) => ({ ...s, rest: null }))
  }, [now, rest, paused, settings, run])

  if (!rest) return null
  const shift = (d) => run(updateActive, (s) => adjustRest(s, d))
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-accent/40 bg-surface/97 px-4 pt-3 pb-[max(.75rem,env(safe-area-inset-bottom))] shadow-2xl backdrop-blur lg:left-64" role="timer" aria-label={t('Rest timer')}>
      <div className="absolute inset-x-0 top-0 h-1 bg-raised">
        <div className="h-full bg-accent transition-all duration-300 ease-linear" style={{ width: `${(remaining / rest.total) * 100}%` }} />
      </div>
      <div className="mx-auto flex max-w-3xl items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="eyebrow">{paused ? t('Rest paused') : t('Rest')}</p>
          <p className="text-3xl font-bold tabular-nums">{formatClock(Math.ceil(remaining))}</p>
          {nextLabel && <p className="truncate text-xs text-muted">{nextLabel}</p>}
        </div>
        <button type="button" className="btn btn-ghost !px-3" onClick={() => shift(-15)}>−15{t('s')}</button>
        <button type="button" className="btn btn-ghost !px-3" onClick={() => shift(15)}>+15{t('s')}</button>
        <button type="button" className="btn btn-primary !px-3" onClick={() => run(updateActive, (s) => ({ ...s, rest: null }))}><SkipForward size={16} /> {t('Skip')}</button>
      </div>
    </div>
  )
}
