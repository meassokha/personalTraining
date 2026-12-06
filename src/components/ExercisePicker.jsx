import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useT } from '../i18n/i18n'
import { useStore } from '../store/store'
import { ExerciseFilters, filterExercises, INITIAL_FILTERS } from './ExerciseFilters'
import { MuscleBadges, Thumb } from './ExerciseBits'
import { Modal } from './ui'

export function ExercisePicker({ onPick, onClose, excludeIds = [] }) {
  const { state } = useStore()
  const t = useT()
  const [filters, setFilters] = useState(INITIAL_FILTERS)
  const list = filterExercises(filters, state.profile).filter((e) => !excludeIds.includes(e.id))
  return (
    <Modal wide title={t('Add exercise')} onClose={onClose}>
      <ExerciseFilters filters={filters} onChange={setFilters} />
      <ul className="mt-3 space-y-2">
        {list.map((e) => (
          <li key={e.id}>
            <button type="button" onClick={() => onPick(e.id)} className="flex w-full items-center gap-3 rounded-xl bg-raised/60 p-2 text-left hover:bg-raised">
              <Thumb exercise={e} className="size-14" />
              <span className="min-w-0 flex-1 space-y-1">
                <span className="block truncate text-sm font-semibold">{t(e.name)}</span>
                <MuscleBadges exercise={e} />
              </span>
              <Plus size={18} className="text-accent-text" />
            </button>
          </li>
        ))}
        {!list.length && <li className="py-6 text-center text-sm text-muted">{t('No exercises match these filters.')}</li>}
      </ul>
    </Modal>
  )
}
