import { requirementLabels } from '../engine/availability'
import { muscleShort } from '../data/muscles'
import { cx } from '../lib/utils'
import { PoseSvg } from '../visuals/PoseSvg'
import { Badge } from './ui'

export const repLabel = (exercise, min, max) =>
  `${min === max ? min : `${min}–${max}`} ${exercise.unit === 'sec' ? 'sec' : 'reps'}${exercise.unilateral ? ' / side' : ''}`

export const weightLabel = (exercise) =>
  ({ dumbbell: exercise.unilateral || exercise.media.prop !== 'dumbbells' ? 'kg (dumbbell)' : 'kg per hand', band: 'band kg', bodyweight: 'added kg' })[exercise.loadType] ?? 'kg'

export function Thumb({ exercise, className }) {
  return (
    <div className={cx('shrink-0 overflow-hidden rounded-xl bg-stage', className ?? 'size-16')}>
      <PoseSvg exercise={exercise} t={0.5} className="size-full" />
    </div>
  )
}

export const MuscleBadges = ({ exercise }) => (
  <div className="flex flex-wrap gap-1.5">
    {exercise.primary.map((m) => <Badge key={m} tone="bad">{muscleShort(m)}</Badge>)}
    {exercise.secondary.map((m) => <Badge key={m} tone="warn">{muscleShort(m)}</Badge>)}
  </div>
)

export const EquipmentBadges = ({ exercise }) => (
  <div className="flex flex-wrap gap-1.5">
    {requirementLabels(exercise).map((label) => <Badge key={label}>{label}</Badge>)}
    <Badge>{exercise.difficultyLabel}</Badge>
  </div>
)
