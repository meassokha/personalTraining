import { requirementLabels } from '../engine/availability'
import { muscleShort } from '../data/muscles'
import { useT } from '../i18n/i18n'
import { cx } from '../lib/utils'
import { PoseSvg } from '../visuals/PoseSvg'
import { Badge } from './ui'

// `t` is optional so these stay usable outside a component.
export const repLabel = (exercise, min, max, t = (x) => x) =>
  `${min === max ? min : `${min}–${max}`} ${exercise.unit === 'sec' ? t('sec') : t('reps')}${exercise.unilateral ? ` / ${t('side')}` : ''}`

export const weightLabel = (exercise, t = (x) => x) =>
  t(({ dumbbell: exercise.unilateral || exercise.media.prop !== 'dumbbells' ? 'kg (dumbbell)' : 'kg per hand', band: 'band kg', bodyweight: 'added kg' })[exercise.loadType] ?? 'kg')

/** Equipment names joined by ' / ' or ' or ', each translated. */
export const equipmentText = (label, t) => (label.includes(' / ') ? label.split(' / ').map(t).join(' / ') : label.includes(' or ') ? label.split(' or ').map(t).join(` ${t('or')} `) : t(label))

export function Thumb({ exercise, className }) {
  return (
    <div className={cx('shrink-0 overflow-hidden rounded-xl bg-stage', className ?? 'size-16')}>
      <PoseSvg exercise={exercise} t={0.5} className="size-full" />
    </div>
  )
}

export function MuscleBadges({ exercise }) {
  const t = useT()
  return (
    <div className="flex flex-wrap gap-1.5">
      {exercise.primary.map((m) => <Badge key={m} tone="bad">{t(muscleShort(m))}</Badge>)}
      {exercise.secondary.map((m) => <Badge key={m} tone="warn">{t(muscleShort(m))}</Badge>)}
    </div>
  )
}

export function EquipmentBadges({ exercise }) {
  const t = useT()
  return (
    <div className="flex flex-wrap gap-1.5">
      {requirementLabels(exercise).map((label) => <Badge key={label}>{equipmentText(label, t)}</Badge>)}
      <Badge>{t(exercise.difficultyLabel)}</Badge>
    </div>
  )
}
