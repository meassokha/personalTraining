import { Check, TrendingDown, TrendingUp, X } from 'lucide-react'
import { getExercise } from '../data/exercises'
import { useT } from '../i18n/i18n'
import { resolveRecommendation } from '../store/actions'
import { useStore } from '../store/store'

/** Pending progression advice. Plans only change when the user accepts. */
export function Recommendations({ filter = () => true, title = 'Progression suggestions' }) {
  const { state, run } = useStore()
  const t = useT()
  const pending = state.recommendations.filter((r) => r.status === 'pending' && filter(r))
  if (!pending.length) return null
  return (
    <section className="card !border-accent/40">
      <h2 className="h2 mb-3">{t(title)}</h2>
      <ul className="space-y-3">
        {pending.map((r) => {
          const Icon = r.type === 'decreaseWeight' ? TrendingDown : TrendingUp
          return (
            <li key={r.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-raised/70 p-3">
              <Icon size={20} className="shrink-0 text-accent-text" />
              <div className="min-w-48 flex-1">
                <p className="text-sm font-semibold">{t(getExercise(r.exerciseId).name)}: {t(r.title)}</p>
                <p className="text-xs text-muted">{t(r.reason)}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" className="btn btn-primary btn-sm" onClick={() => run(resolveRecommendation, r.id, true)}><Check size={14} /> {t('Accept')}</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => run(resolveRecommendation, r.id, false)}><X size={14} /> {t('Reject')}</button>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
