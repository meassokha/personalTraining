import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, ChevronLeft, ChevronRight, Dumbbell, Flag, Footprints, History, Info, LogOut, Minus, Pause, Play, Plus, Replace, SkipForward, Trash2 } from 'lucide-react'
import { ExerciseDetail } from '../components/ExerciseDetail'
import { repLabel, weightLabel } from '../components/ExerciseBits'
import { MuscleBanner, sessionDay } from '../components/MuscleBanner'
import { ReplaceDialog } from '../components/ReplaceDialog'
import { RestTimer } from '../components/RestTimer'
import { Badge, ConfirmDialog, EmptyState, Modal, PageHeader, ProgressBar, Stepper, Toggle } from '../components/ui'
import { getExercise } from '../data/exercises'
import { muscleShort } from '../data/muscles'
import { sessionSets, sessionVolume } from '../engine/analytics'
import { estimateMinutes } from '../engine/duration'
import { doneSets, isWeighted, lastPerformance } from '../engine/progression'
import { activePlan, nextSession } from '../engine/schedule'
import { addSetTo, completeSet, elapsedSeconds, goTo, pauseSession, removeSetFrom, replaceInSession, resumeSession, sessionProgress, skipExercise, updateEntry, updateSet } from '../engine/session'
import { useT } from '../i18n/i18n'
import { primeAudio, useNow, useWakeLock } from '../lib/device'
import { cx, formatClock, formatDate, WEEKDAYS } from '../lib/utils'
import { discardWorkout, finishWorkout, replaceExercise, sessionContext, startWorkout, updateActive } from '../store/actions'
import { useStore } from '../store/store'
import { ExerciseDemo } from '../visuals/ExerciseDemo'

function StartScreen() {
  const { state, run } = useStore()
  const t = useT()
  const plan = activePlan(state.plans)
  const next = nextSession(plan, state.sessions)
  if (!plan?.days.length) {
    return <EmptyState icon={Dumbbell} title={t('No workout to start')} text={t('Activate a plan with at least one training day.')} action={<Link className="btn btn-primary" to={state.plans.length ? '/plan' : '/plan/new'}>{state.plans.length ? t('My plans') : t('Generate a plan')}</Link>} />
  }
  const days = [...plan.days].sort((a, b) => (a.id === next?.day.id ? -1 : b.id === next?.day.id ? 1 : a.weekday - b.weekday))
  return (
    <div>
      <PageHeader eyebrow={t(plan.name)} title={t('Start Workout')} subtitle={t('Your next scheduled session is listed first. You can train any day.')} />
      <ul className="grid gap-3 md:grid-cols-2">
        {days.map((d) => (
          <li key={d.id} className={cx('card flex flex-col gap-3', d.id === next?.day.id && '!border-accent/50')}>
            <MuscleBanner day={d} eyebrow={`${t(WEEKDAYS[d.weekday])}${d.id === next?.day.id ? (next.offset === 0 ? ` · ${t('today')}` : ` · ${t('up next')}`) : ''}`} title={t(d.name)} />
            <div>
              <p className="text-sm text-muted">{t('{n} exercises · ≈ {m} min', { n: d.items.length, m: estimateMinutes(d.items, plan.config.duration) })}</p>
              <p className="mt-1 text-xs text-muted">{d.items.map((i) => t(getExercise(i.exerciseId).name)).join(' · ')}</p>
            </div>
            <button type="button" className="btn btn-primary mt-auto !py-3" disabled={!d.items.length} onClick={() => { primeAudio(); run(startWorkout, plan.id, d.id) }}><Play size={17} /> {t('Start')}</button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Clock({ session }) {
  const now = useNow(!session.pausedAt, 1000)
  return <span className="tabular-nums">{formatClock(elapsedSeconds(session, now))}</span>
}

function SetRows({ entry, exercise, previous, step, onToggle, onChange }) {
  const t = useT()
  const weighted = isWeighted(exercise)
  const showWeight = weighted || exercise.loadType === 'band' || exercise.loadType === 'bodyweight'
  const current = entry.sets.findIndex((s) => !s.done)
  return (
    <ol className="space-y-2">
      {entry.sets.map((s, i) => {
        const before = previous?.sets[i]?.done ? previous.sets[i] : null
        return (
          <li key={i} className={cx('rounded-2xl border p-3', s.done ? 'border-emerald-500/40 bg-emerald-500/10' : i === current ? 'border-accent/60 bg-raised/60' : 'border-line bg-raised/30')}>
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-semibold">{t('Set {n}', { n: i + 1 })}</span>
              <span className="text-xs text-muted">{before ? `${t('Last')}: ${before.weight ? `${before.weight} kg × ` : ''}${before.reps}` : s.done ? t('Done') : t('Pending')}</span>
            </div>
            <div className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
              <div>
                <p className="mb-1 text-[11px] text-muted">{exercise.unit === 'sec' ? t('Seconds') : exercise.unilateral ? t('Reps / side') : t('Reps')}</p>
                <Stepper label={`${t('Set {n}', { n: i + 1 })} ${t('reps')}`} value={s.reps} step={exercise.unit === 'sec' ? 5 : 1} max={600} onChange={(reps) => onChange(i, { reps: reps ?? 0 })} />
              </div>
              <div className={showWeight ? '' : 'invisible'}>
                <p className="mb-1 truncate text-[11px] text-muted">{weightLabel(exercise, t)}</p>
                <Stepper label={`${t('Set {n}', { n: i + 1 })} ${t('weight')}`} value={s.weight} step={step} max={500} onChange={(weight) => onChange(i, { weight })} />
              </div>
              <button
                type="button"
                onClick={() => onToggle(i)}
                aria-pressed={s.done}
                disabled={!s.done && (!s.reps || (weighted && !(s.weight > 0)))}
                aria-label={s.done ? t('Mark set {n} not done', { n: i + 1 }) : t('Complete set {n}', { n: i + 1 })}
                className={cx('btn h-11 !px-3', s.done ? 'bg-emerald-500 text-white' : 'btn-primary')}
              >
                <Check size={18} /> <span className="hidden sm:inline">{s.done ? t('Done') : t('Complete')}</span>
              </button>
            </div>
            {weighted && !(s.weight > 0) && !s.done && i === current && <p className="mt-2 text-xs text-amber-500">{t('Enter the weight to complete this set.')}</p>}
          </li>
        )
      })}
    </ol>
  )
}

function ActiveWorkout() {
  const { state, run } = useStore()
  const t = useT()
  const navigate = useNavigate()
  const { activeSession: session, settings } = state
  const [dialog, setDialog] = useState(null)
  const [alsoPlan, setAlsoPlan] = useState(false)
  const [notes, setNotes] = useState('')
  const entry = session.exercises[session.index]
  const exercise = getExercise(entry.exerciseId)
  const previous = lastPerformance(state.sessions, entry.exerciseId)
  const progress = sessionProgress(session)
  const paused = Boolean(session.pausedAt)
  const last = session.index === session.exercises.length - 1
  const entryDone = entry.sets.every((s) => s.done)
  const next = session.exercises[session.index + 1]
  const step = settings.increments[exercise.loadType] ?? 1
  useWakeLock(settings.keepAwake && !paused)
  // Each exercise opens at the top, where its name and demonstration are.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [session.index])

  const act = (fn) => run(updateActive, fn)
  const close = () => setDialog(null)
  const planItem = state.plans.find((p) => p.id === session.planId)?.days.find((d) => d.id === session.dayId)?.items.find((i) => i.uid === entry.itemUid && i.exerciseId === entry.exerciseId)

  const toggle = (i) => {
    primeAudio()
    act((s) => {
      const done = completeSet(s, entry.key, i)
      return settings.autoRest ? done : { ...done, rest: null }
    })
  }

  const replace = (id) => {
    const ctx = sessionContext(state)
    act((s) => replaceInSession(s, entry.key, id, ctx))
    if (alsoPlan && planItem) run(replaceExercise, session.planId, session.dayId, entry.itemUid, id)
    close()
  }

  const finish = () => {
    const id = session.id
    run(finishWorkout, notes.trim())
    navigate(progress.done ? `/history/${id}` : '/')
  }

  return (
    <div className={cx('mx-auto max-w-3xl space-y-4', session.rest && 'pb-32')}>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="eyebrow truncate">{t(session.name)}</p>
          <p className="text-sm text-muted"><Clock session={session} /> · {progress.done}/{progress.total} {t('sets')}</p>
        </div>
        <div className="flex gap-2">
          <Link to="/" className="icon-btn" aria-label={t('Leave workout open and go to dashboard')}><LogOut size={18} /></Link>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => { primeAudio(); act(paused ? resumeSession : pauseSession) }}>
            {paused ? <><Play size={14} /> {t('Resume')}</> : <><Pause size={14} /> {t('Pause')}</>}
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setDialog('finish')}><Flag size={14} /> {t('Finish')}</button>
        </div>
      </div>
      <ProgressBar ratio={progress.ratio} label={t('Workout progress')} />
      <MuscleBanner day={sessionDay(session, state.plans)} className="!min-h-24" />

      <nav className="flex gap-1.5 overflow-x-auto pb-1" aria-label={t('Exercises in this workout')}>
        {session.exercises.map((e, i) => {
          const complete = e.sets.every((s) => s.done)
          return (
            <button key={e.key} type="button" onClick={() => act((s) => goTo(s, i))} aria-current={i === session.index} aria-label={t('Exercise {n}: {name}', { n: i + 1, name: t(getExercise(e.exerciseId).name) })}
              className={cx('grid size-10 shrink-0 place-items-center rounded-xl text-sm font-semibold', i === session.index ? 'bg-accent text-accent-ink' : complete ? 'bg-emerald-500/20 text-emerald-500' : e.skipped ? 'bg-raised text-muted line-through' : 'bg-raised')}>
              {complete && i !== session.index ? <Check size={16} /> : i + 1}
            </button>
          )
        })}
      </nav>

      {paused ? (
        <div className="card flex flex-col items-center gap-3 py-14 text-center">
          <Pause size={34} className="text-accent-text" />
          <h2 className="text-xl font-bold">{t('Workout paused')}</h2>
          <p className="text-sm text-muted">{t('The clock and rest timer are stopped.')}</p>
          <button type="button" className="btn btn-primary" onClick={() => act(resumeSession)}><Play size={16} /> {t('Resume')}</button>
        </div>
      ) : (
        <>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold">{t(exercise.name)}</h1>
              {entry.skipped && <Badge tone="warn">{t('Skipped')}</Badge>}
              {entry.replacedFrom && <Badge tone="accent">{t('Replaced')} {t(getExercise(entry.replacedFrom).name)}</Badge>}
            </div>
            <p className="text-sm text-muted">
              {entry.prescription.sets} {t('sets')} × {repLabel(exercise, entry.prescription.repMin, entry.prescription.repMax, t)} · RIR {entry.prescription.rir} · {t('rest')} {entry.prescription.rest}s
              {exercise.tempo ? ` · ${t('tempo')} ${exercise.tempo}` : ''}
            </p>
            <p className="text-xs text-muted">{exercise.primary.map((m) => t(muscleShort(m))).join(', ')}</p>
          </div>

          <ExerciseDemo key={exercise.id} exercise={exercise} compact />

          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDialog('info')}><Info size={14} /> {t('Technique')}</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setAlsoPlan(false); setDialog('replace') }}><Replace size={14} /> {t('Replace')}</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => act(skipExercise)}><SkipForward size={14} /> {entry.skipped ? t('Unskip') : t('Skip exercise')}</button>
          </div>

          <p className="flex items-center gap-2 rounded-xl bg-raised/50 px-3 py-2 text-xs text-muted">
            <History size={14} className="shrink-0" />
            {previous ? `${t('Previous')} (${formatDate(previous.date)}): ${doneSets(previous).map((s) => `${s.weight ? `${s.weight}kg×` : ''}${s.reps}`).join(', ')}` : isWeighted(exercise) ? t('First time: any pre-filled weight is a cautious estimate. Adjust until the target RIR feels right.') : t('First time doing this exercise.')}
          </p>

          <SetRows entry={entry} exercise={exercise} previous={previous} step={step} onToggle={toggle} onChange={(i, patch) => act((s) => updateSet(s, entry.key, i, patch))} />

          <div className="flex gap-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => act((s) => addSetTo(s, entry.key))}><Plus size={14} /> {t('Add set')}</button>
            <button type="button" className="btn btn-ghost btn-sm" disabled={entry.sets.length < 2 || entry.sets.at(-1).done} onClick={() => act((s) => removeSetFrom(s, entry.key))}><Minus size={14} /> {t('Remove set')}</button>
          </div>

          <div className="card !py-2">
            <Toggle label={t('Good form on all sets')} hint={t('Turn off if technique broke down; no weight increase will be suggested.')} checked={entry.goodForm} onChange={(goodForm) => act((s) => updateEntry(s, entry.key, { goodForm }))} />
            <div className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span className="text-sm font-medium">{t('Reps left in the tank on the last set')}</span>
              <div className="flex gap-1">
                {[0, 1, 2, 3].map((r) => (
                  <button key={r} type="button" aria-pressed={entry.rir === r} onClick={() => act((s) => updateEntry(s, entry.key, { rir: entry.rir === r ? null : r }))} className={cx('size-9 rounded-lg text-sm font-semibold', entry.rir === r ? 'bg-accent text-accent-ink' : 'bg-raised')}>{r === 3 ? '3+' : r}</button>
                ))}
              </div>
            </div>
          </div>

          {last && session.finisher && <p className="flex gap-2 rounded-xl bg-raised/60 p-3 text-sm text-muted"><Footprints size={18} className="shrink-0 text-accent-text" />{t('After lifting')}: {t(session.finisher.text)}</p>}
        </>
      )}

      <div className="flex gap-2">
        <button type="button" className="btn btn-ghost !py-3" disabled={session.index === 0} onClick={() => act((s) => goTo(s, s.index - 1))}><ChevronLeft size={17} /> {t('Previous exercise')}</button>
        {last ? (
          <button type="button" className="btn btn-primary flex-1 !py-3" onClick={() => setDialog('finish')}><Flag size={17} /> {t('Finish workout')}</button>
        ) : (
          <button type="button" className={cx('btn min-w-0 flex-1 !py-3', entryDone ? 'btn-primary' : 'btn-ghost')} onClick={() => act((s) => goTo(s, s.index + 1))}>
            {t('Next')}: <span className="truncate">{t(getExercise(next.exerciseId).name)}</span> <ChevronRight size={17} className="shrink-0" />
          </button>
        )}
      </div>
      <button type="button" className="flex items-center gap-1.5 text-sm text-muted hover:text-rose-500" onClick={() => setDialog('discard')}><Trash2 size={14} /> {t('Discard workout')}</button>

      <RestTimer nextLabel={entryDone && next ? `${t('Up next')}: ${t(getExercise(next.exerciseId).name)}` : t('Next: set {n} of {name}', { n: entry.sets.findIndex((s) => !s.done) + 1, name: t(exercise.name) })} />

      {dialog === 'info' && (
        <Modal wide title={t(exercise.name)} onClose={close}><ExerciseDetail exercise={exercise} item={entry.prescription} compact showAlternatives={false} /></Modal>
      )}
      {dialog === 'replace' && (
        <ReplaceDialog exerciseId={exercise.id} excludeIds={session.exercises.map((e) => e.exerciseId)} onClose={close} onPick={replace} note={t('Completed sets are kept.')}>
          {planItem && <div className="mb-3 rounded-xl bg-raised/60 px-3"><Toggle label={t('Also change my saved plan')} hint={t("Off: only today's workout changes")} checked={alsoPlan} onChange={setAlsoPlan} /></div>}
        </ReplaceDialog>
      )}
      {dialog === 'finish' && (
        <ConfirmDialog title={t('Finish workout?')} confirmLabel={progress.done ? t('Save workout') : t('Discard empty workout')} onClose={close} onConfirm={finish}
          message={progress.done ? `${t('{n} sets completed', { n: sessionSets(session) })} · ${sessionVolume(session).toLocaleString()} kg ${t('volume')}.${progress.done < progress.total ? ` ${t('{n} sets are still pending.', { n: progress.total - progress.done })}` : ''}` : t('No sets were completed, so nothing will be saved.')}>
          {progress.done > 0 && <textarea className="field mt-3" placeholder={t('Session notes (optional)')} aria-label={t('Session notes')} value={notes} onChange={(e) => setNotes(e.target.value)} />}
        </ConfirmDialog>
      )}
      {dialog === 'discard' && (
        <ConfirmDialog danger title={t('Discard workout?')} message={t('All sets logged in this session will be lost.')} confirmLabel={t('Discard')} onClose={close} onConfirm={() => run(discardWorkout)} />
      )}
    </div>
  )
}

export default function Workout() {
  const { state } = useStore()
  return state.activeSession ? <ActiveWorkout /> : <StartScreen />
}
