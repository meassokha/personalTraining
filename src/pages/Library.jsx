import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ExerciseFilters, filterExercises, INITIAL_FILTERS } from '../components/ExerciseFilters'
import { EquipmentBadges, MuscleBadges, Thumb } from '../components/ExerciseBits'
import { PageHeader } from '../components/ui'
import { EXERCISES } from '../data/exercises'
import { useT } from '../i18n/i18n'
import { useStore } from '../store/store'

export default function Library() {
  const { state } = useStore()
  const t = useT()
  // Keep the filters while moving between the list and a detail page.
  const [filters, setFilters] = useState(() => {
    try {
      return { ...INITIAL_FILTERS, ...JSON.parse(sessionStorage.getItem('library-filters')) }
    } catch {
      return INITIAL_FILTERS
    }
  })
  const change = (next) => {
    setFilters(next)
    sessionStorage.setItem('library-filters', JSON.stringify(next))
  }
  const list = filterExercises(filters, state.profile)
  return (
    <div>
      <PageHeader eyebrow={t('Technique')} title={t('Exercise Library')} subtitle={t('{a} of {b} exercises', { a: list.length, b: EXERCISES.length })} />
      <ExerciseFilters filters={filters} onChange={change} />
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((e) => (
          <li key={e.id}>
            <Link to={`/exercises/${e.id}`} className="card block h-full !p-0 transition hover:border-accent/50">
              <Thumb exercise={e} className="h-40 w-full !rounded-b-none rounded-t-2xl" />
              <div className="space-y-2 p-4">
                <h2 className="font-semibold">{t(e.name)}</h2>
                <MuscleBadges exercise={e} />
                <EquipmentBadges exercise={e} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {!list.length && <p className="py-10 text-center text-sm text-muted">{t('Nothing matches. Try turning off "Only what I can do".')}</p>}
    </div>
  )
}
