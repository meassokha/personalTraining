import { Search } from 'lucide-react'
import { EXERCISES, PATTERNS } from '../data/exercises'
import { MUSCLE_GROUPS, MUSCLES, musclesIn } from '../data/muscles'
import { isUsable } from '../engine/availability'
import { useT } from '../i18n/i18n'
import { cx } from '../lib/utils'
import { MuscleIcon } from '../visuals/MuscleMap'
import { Toggle } from './ui'

export const INITIAL_FILTERS = { query: '', group: '', pattern: '', mine: true }

export function filterExercises({ query, group, pattern, mine }, profile) {
  const q = query.trim().toLowerCase()
  return EXERCISES.filter(
    (e) =>
      (!mine || isUsable(e, profile)) &&
      (!group || e.primary.some((m) => MUSCLES[m].group === group)) &&
      (!pattern || e.pattern === pattern) &&
      (!q || `${e.name} ${PATTERNS[e.pattern].name} ${e.primary.map((m) => MUSCLES[m].name).join(' ')}`.toLowerCase().includes(q)),
  ).sort((a, b) => a.name.localeCompare(b.name))
}

export function ExerciseFilters({ filters, onChange }) {
  const t = useT()
  const set = (patch) => onChange({ ...filters, ...patch })
  return (
    <div className="space-y-2">
      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <div className="relative">
          <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
          <input className="field !pl-9" placeholder={t('Search exercises or muscles')} aria-label={t('Search exercises')} value={filters.query} onChange={(e) => set({ query: e.target.value })} />
        </div>
        <select className="field" aria-label={t('Movement pattern')} value={filters.pattern} onChange={(e) => set({ pattern: e.target.value })}>
          <option value="">{t('All movements')}</option>
          {Object.values(PATTERNS).map((p) => <option key={p.id} value={p.id}>{t(p.name)}</option>)}
        </select>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={t('Muscle group')}>
        {[{ id: '', name: 'All', muscles: Object.keys(MUSCLES) }, ...MUSCLE_GROUPS.map((g) => ({ ...g, muscles: musclesIn(g.id) }))].map((g) => (
          <button key={g.id} type="button" aria-pressed={filters.group === g.id} onClick={() => set({ group: g.id })}
            className={cx('flex w-20 shrink-0 flex-col items-center gap-1 rounded-xl border p-1.5 text-xs font-medium transition', filters.group === g.id ? 'border-accent bg-accent/15 text-ink' : 'border-line bg-raised/50 text-muted hover:text-ink')}>
            <MuscleIcon muscles={g.muscles} className="h-14" />
            {t(g.name)}
          </button>
        ))}
      </div>
      <Toggle checked={filters.mine} onChange={(mine) => set({ mine })} label={t('Only what I can do')} hint={t('Matches my equipment and restrictions')} />
    </div>
  )
}
