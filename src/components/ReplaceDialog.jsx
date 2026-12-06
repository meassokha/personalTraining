import { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp, RefreshCw } from 'lucide-react'
import { getExercise } from '../data/exercises'
import { muscleShort } from '../data/muscles'
import { useT } from '../i18n/i18n'
import { findAlternatives } from '../engine/substitution'
import { useStore } from '../store/store'
import { ExerciseDemo } from '../visuals/ExerciseDemo'
import { EquipmentBadges, Thumb } from './ExerciseBits'
import { Badge, Modal } from './ui'

const PAGE = 3

function Alternative({ result, onPick, pickLabel }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const { exercise, similarity, reasons, caution } = result
  return (
    <li className="rounded-2xl border border-line bg-raised/50 p-3">
      <div className="flex gap-3">
        <Thumb exercise={exercise} className="size-20" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">{t(exercise.name)}</h3>
            <Badge tone={similarity >= 80 ? 'good' : similarity >= 60 ? 'accent' : 'warn'}>{similarity}% {t('match')}</Badge>
            {caution && <Badge tone="warn">{t('Use caution')}</Badge>}
          </div>
          <p className="text-xs text-muted">
            <b className="text-ink">{t('Primary')}:</b> {exercise.primary.map((m) => t(muscleShort(m))).join(', ')}
            {exercise.secondary.length > 0 && <> · <b className="text-ink">{t('Secondary')}:</b> {exercise.secondary.map((m) => t(muscleShort(m))).join(', ')}</>}
          </p>
          <EquipmentBadges exercise={exercise} />
        </div>
      </div>
      <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-muted">
        {reasons.map((r) => <li key={r}>{t(r)}</li>)}
      </ul>
      {open && <div className="mt-3"><ExerciseDemo exercise={exercise} compact /></div>}
      <div className="mt-3 flex gap-2">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />} {t('Demo')}
        </button>
        <button type="button" className="btn btn-primary btn-sm flex-1" onClick={() => onPick(exercise.id)}>{pickLabel}</button>
      </div>
    </li>
  )
}

export function ReplaceDialog({ exerciseId, excludeIds, onPick, onClose, note, pickLabel, children }) {
  const { state } = useStore()
  const t = useT()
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
      title={`${t('Replace')} ${t(original.name)}`}
      onClose={onClose}
      footer={
        <>
          <span className="mr-auto self-center text-xs text-muted">{results.length ? t('Options {a}–{b} of {n}', { a: page * PAGE + 1, b: page * PAGE + shown.length, n: results.length }) : t('No options')}</span>
          <button type="button" className="btn btn-ghost" disabled={pages < 2} onClick={() => setPage((p) => (p + 1) % pages)}>
            <RefreshCw size={15} /> {page + 1 === pages && pages > 1 ? t('Back to best matches') : t('Show other options')}
          </button>
        </>
      }
    >
      <p className="mb-3 text-sm text-muted">
        {t('Ranked by shared primary muscles, movement pattern, training role and difficulty, using only your equipment.')} {note ?? t('Only this exercise changes.')}
      </p>
      {children}
      {shown.length ? (
        <ul className="space-y-3">
          {shown.map((r) => <Alternative key={r.exercise.id} result={r} onPick={onPick} pickLabel={pickLabel ?? t('Use this exercise')} />)}
        </ul>
      ) : (
        <p className="rounded-xl bg-raised p-4 text-sm">
          {t('No equivalent exercise works with your current equipment and restrictions. Check your equipment in My Profile, or remove this exercise from the plan.')}
        </p>
      )}
    </Modal>
  )
}
