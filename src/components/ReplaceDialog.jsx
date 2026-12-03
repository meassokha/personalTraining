import { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp, RefreshCw } from 'lucide-react'
import { getExercise } from '../data/exercises'
import { muscleShort } from '../data/muscles'
import { findAlternatives } from '../engine/substitution'
import { useStore } from '../store/store'
import { ExerciseDemo } from '../visuals/ExerciseDemo'
import { EquipmentBadges, Thumb } from './ExerciseBits'
import { Badge, Modal } from './ui'

const PAGE = 3

function Alternative({ result, onPick, pickLabel }) {
  const [open, setOpen] = useState(false)
  const { exercise, similarity, reasons, caution } = result
  return (
    <li className="rounded-2xl border border-line bg-raised/50 p-3">
      <div className="flex gap-3">
        <Thumb exercise={exercise} className="size-20" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">{exercise.name}</h3>
            <Badge tone={similarity >= 80 ? 'good' : similarity >= 60 ? 'accent' : 'warn'}>{similarity}% match</Badge>
            {caution && <Badge tone="warn">Use caution</Badge>}
          </div>
          <p className="text-xs text-muted">
            <b className="text-ink">Primary:</b> {exercise.primary.map(muscleShort).join(', ')}
            {exercise.secondary.length > 0 && <> · <b className="text-ink">Secondary:</b> {exercise.secondary.map(muscleShort).join(', ')}</>}
          </p>
          <EquipmentBadges exercise={exercise} />
        </div>
      </div>
      <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-muted">
        {reasons.map((r) => <li key={r}>{r}</li>)}
      </ul>
      {open && <div className="mt-3"><ExerciseDemo exercise={exercise} compact /></div>}
      <div className="mt-3 flex gap-2">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />} Demo
        </button>
        <button type="button" className="btn btn-primary btn-sm flex-1" onClick={() => onPick(exercise.id)}>{pickLabel}</button>
      </div>
    </li>
  )
}

export function ReplaceDialog({ exerciseId, excludeIds, onPick, onClose, note, pickLabel = 'Use this exercise', children }) {
  const { state } = useStore()
  const { equipment, restrictions, experience } = state.profile
  const original = getExercise(exerciseId)
  const [page, setPage] = useState(0)
  const results = useMemo(
    () => findAlternatives(exerciseId, { equipment, restrictions, experience, excludeIds }),
    [exerciseId, equipment, restrictions, experience, excludeIds],
  )
  const pages = Math.max(1, Math.ceil(results.length / PAGE))
  const shown = results.slice(page * PAGE, page * PAGE + PAGE)

  return (
    <Modal
      wide
      title={`Replace ${original.name}`}
      onClose={onClose}
      footer={
        <>
          <span className="mr-auto self-center text-xs text-muted">{results.length ? `Options ${page * PAGE + 1}–${page * PAGE + shown.length} of ${results.length}` : 'No options'}</span>
          <button type="button" className="btn btn-ghost" disabled={pages < 2} onClick={() => setPage((p) => (p + 1) % pages)}>
            <RefreshCw size={15} /> {page + 1 === pages && pages > 1 ? 'Back to best matches' : 'Show other options'}
          </button>
        </>
      }
    >
      <p className="mb-3 text-sm text-muted">
        Ranked by shared primary muscles, movement pattern, training role and difficulty, using only your equipment. {note ?? 'Only this exercise changes.'}
      </p>
      {children}
      {shown.length ? (
        <ul className="space-y-3">
          {shown.map((r) => <Alternative key={r.exercise.id} result={r} onPick={onPick} pickLabel={pickLabel} />)}
        </ul>
      ) : (
        <p className="rounded-xl bg-raised p-4 text-sm">
          No equivalent exercise works with your current equipment and restrictions. Check your equipment in My Profile, or remove this exercise from the plan.
        </p>
      )}
    </Modal>
  )
}
