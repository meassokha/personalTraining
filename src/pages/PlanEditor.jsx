import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Moon, Pause, Play, Plus } from 'lucide-react'
import { DayCard } from '../components/DayCard'
import { ExerciseDetail } from '../components/ExerciseDetail'
import { ExercisePicker } from '../components/ExercisePicker'
import { Recommendations } from '../components/Recommendations'
import { ReplaceDialog } from '../components/ReplaceDialog'
import { Badge, ConfirmDialog, Chips, EmptyState, Modal, Notice } from '../components/ui'
import { getExercise } from '../data/exercises'
import { FOCUS_AREAS, focusOf, MAX_FOCUS } from '../engine/focus'
import { dayFinisher, focusDay, incompatibleItems, makeItem, regenerateDay, reviewPlan } from '../engine/planGenerator'
import { useT } from '../i18n/i18n'
import { uid, WEEKDAYS } from '../lib/utils'
import { replaceExercise, setPlanStatus, startWorkout, updatePlan } from '../store/actions'
import { useStore } from '../store/store'
import { MuscleIcon } from '../visuals/MuscleMap'

const column = (title, items, t) => (
  <div className="rounded-xl bg-raised/60 p-3">
    <p className="label">{title}</p>
    <ol className="space-y-1 text-sm">
      {items.map((i) => <li key={i.uid} className="flex justify-between gap-2"><span>{t(getExercise(i.exerciseId).name)}</span><span className="shrink-0 text-muted">{i.sets}×{i.repMin}–{i.repMax}</span></li>)}
    </ol>
  </div>
)

const newSeed = () => Math.floor(Math.random() * 1e9)

/** Pick the muscles a day should train and preview the exercises chosen for them. */
function FocusDialog({ plan, day, onApply, onClose }) {
  const { state } = useStore()
  const t = useT()
  const { equipment, restrictions } = state.profile
  const make = (areas) => focusDay(plan, day.id, areas, { equipment, restrictions, seed: newSeed() })
  const [areas, setAreas] = useState(() => focusOf(day))
  const [proposal, setProposal] = useState(() => (areas.length ? make(areas) : null))
  const choose = (next) => {
    // Keep the newest picks, listed in body order so the day name reads the same every time.
    const kept = next.slice(-MAX_FOCUS)
    const limited = FOCUS_AREAS.map((a) => a.id).filter((id) => kept.includes(id))
    setAreas(limited)
    setProposal(limited.length ? make(limited) : null)
  }
  return (
    <Modal
      wide
      title={`${t('Muscle focus')}: ${day.name}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost mr-auto" disabled={!areas.length} onClick={() => setProposal(make(areas))}>{t('Suggest other exercises')}</button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>{t('Keep current')}</button>
          <button type="button" className="btn btn-primary" disabled={!proposal?.items.length} onClick={() => { onApply({ ...proposal, name: areas.map((id) => t(FOCUS_AREAS.find((a) => a.id === id).name)).join(' & ') }); onClose() }}>{t('Use this focus')}</button>
        </>
      }
    >
      <p className="mb-1 text-sm text-muted">{t('Choose up to {n} muscle groups for this day. The exercises change to match. Nothing is saved until you accept.', { n: MAX_FOCUS })}</p>
      <div className="mb-4 mt-3">
        <Chips multiple label={t('Muscle focus')} options={FOCUS_AREAS.map((a) => ({ id: a.id, name: t(a.name), image: <MuscleIcon muscles={a.muscles} /> }))} value={areas} onChange={choose} />
      </div>
      {proposal && !proposal.items.length && <Notice title={t('No exercises found')}>{t('Nothing fits these muscles with your equipment and restrictions. Try another group.')}</Notice>}
      {proposal?.items.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {column(t('Current'), day.items, t)}
          {column(t('Proposed'), proposal.items, t)}
        </div>
      )}
    </Modal>
  )
}

function RegenerateDialog({ plan, day, onApply, onClose }) {
  const { state } = useStore()
  const t = useT()
  const { equipment, restrictions } = state.profile
  const make = () => regenerateDay(plan, day.id, { equipment, restrictions, seed: newSeed() })
  const [proposal, setProposal] = useState(make)
  return (
    <Modal
      wide
      title={`${t('Regenerate')} ${day.name}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost mr-auto" onClick={() => setProposal(make())}>{t('Try another')}</button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>{t('Keep current')}</button>
          <button type="button" className="btn btn-primary" disabled={!proposal.items.length} onClick={() => { onApply(proposal); onClose() }}>{t('Use new version')}</button>
        </>
      }
    >
      <p className="mb-3 text-sm text-muted">{t('Nothing changes until you accept. Other days are not touched.')}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {column(t('Current'), day.items, t)}
        {column(t('Proposed'), proposal.items, t)}
      </div>
    </Modal>
  )
}

export default function PlanEditor() {
  const { planId } = useParams()
  const navigate = useNavigate()
  const { state, run } = useStore()
  const t = useT()
  const [dialog, setDialog] = useState(null)
  const plan = state.plans.find((p) => p.id === planId)

  if (!plan) return <EmptyState title={t('Plan not found')} text={t('It may have been deleted.')} action={<Link to="/plan" className="btn btn-primary">{t('All plans')}</Link>} />

  const edit = (fn) => run(updatePlan, plan.id, fn)
  const setDay = (next) => edit((p) => ({ ...p, days: p.days.map((d) => (d.id === next.id ? next : d)) }))
  // Items changed by hand keep the session-time estimate of the finisher honest.
  const changeDay = (next) => setDay({ ...next, finisher: next.finisher ? dayFinisher(plan.config, next.items) : next.finisher })
  const moveDay = (day, weekday) =>
    edit((p) => ({ ...p, days: p.days.map((d) => (d.id === day.id ? { ...d, weekday } : d.weekday === weekday ? { ...d, weekday: day.weekday } : d)) }))
  const rest = WEEKDAYS.map((_, i) => i).filter((i) => !plan.days.some((d) => d.weekday === i))
  const addDay = (weekday) =>
    edit((p) => ({ ...p, days: [...p.days, { id: uid(), weekday, template: 'custom', name: t('New workout'), items: [], finisher: null }] }))
  const broken = incompatibleItems(plan, state.profile)
  const warnings = reviewPlan(plan)
  const day = dialog?.dayId ? plan.days.find((d) => d.id === dialog.dayId) : null
  const close = () => setDialog(null)

  const start = (d) => {
    if (state.activeSession) return setDialog({ type: 'busy' })
    run(startWorkout, plan.id, d.id)
    navigate('/workout')
  }

  return (
    <div className="space-y-4">
      <Link to="/plan" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft size={15} /> {t('All plans')}</Link>
      <div className="flex flex-wrap items-center gap-3">
        <input className="min-w-0 flex-1 rounded-lg bg-transparent py-1 text-2xl font-bold hover:bg-raised focus:bg-raised focus:px-2" aria-label={t('Plan name')} value={plan.name} onChange={(e) => edit((p) => ({ ...p, name: e.target.value }))} />
        <Badge tone={plan.status === 'active' ? 'good' : 'neutral'}>{t(plan.status)}</Badge>
        {plan.status === 'active' ? (
          <button type="button" className="btn btn-ghost" onClick={() => run(setPlanStatus, plan.id, 'paused')}><Pause size={15} /> {t('Pause plan')}</button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={() => run(setPlanStatus, plan.id, 'active')}><Play size={15} /> {t('Set as active')}</button>
        )}
      </div>

      {broken.length > 0 && (
        <Notice title={t('Your equipment or restrictions changed')}>
          {t(broken.length > 1 ? '{n} exercises are highlighted below. Nothing is changed until you choose a replacement.' : '1 exercise is highlighted below. Nothing is changed until you choose a replacement.', { n: broken.length })}
        </Notice>
      )}
      {(warnings.length > 0 || plan.notes?.length > 0) && (
        <Notice title={t('Plan review')} tone="info">
          <ul className="list-disc pl-4">{[...new Set([...(plan.notes ?? []), ...warnings])].map((w) => <li key={w}>{t(w)}</li>)}</ul>
        </Notice>
      )}
      <Recommendations filter={(r) => r.planId === plan.id} />

      <div className="grid items-start gap-4 xl:grid-cols-2">
        {plan.days.map((d) => (
          <DayCard
            key={d.id}
            plan={plan}
            day={d}
            onChange={changeDay}
            onMoveDay={(w) => moveDay(d, w)}
            onRemove={() => setDialog({ type: 'removeDay', dayId: d.id })}
            onRegenerate={() => setDialog({ type: 'regenerate', dayId: d.id })}
            onReplace={(item) => setDialog({ type: 'replace', dayId: d.id, item })}
            onFocus={() => setDialog({ type: 'focus', dayId: d.id })}
            onAdd={() => setDialog({ type: 'add', dayId: d.id })}
            onDetail={(item) => setDialog({ type: 'detail', dayId: d.id, item })}
            onStart={() => start(d)}
          />
        ))}
      </div>

      {rest.length > 0 && (
        <section className="card">
          <h2 className="h2 flex items-center gap-2"><Moon size={17} className="text-accent-text" /> {t('Rest days')}</h2>
          <p className="mb-3 text-sm text-muted">{t('Recovery is when muscle is built. Add a workout to a rest day if you want one.')}</p>
          <div className="flex flex-wrap gap-2">
            {rest.map((i) => <button key={i} type="button" className="btn btn-ghost btn-sm" onClick={() => addDay(i)}><Plus size={13} /> {t(WEEKDAYS[i])}</button>)}
          </div>
        </section>
      )}

      {dialog?.type === 'replace' && day && (
        <ReplaceDialog
          exerciseId={dialog.item.exerciseId}
          excludeIds={day.items.map((i) => i.exerciseId)}
          onClose={close}
          onPick={(id) => { run(replaceExercise, plan.id, day.id, dialog.item.uid, id); close() }}
        />
      )}
      {dialog?.type === 'add' && day && (
        <ExercisePicker
          excludeIds={day.items.map((i) => i.exerciseId)}
          onClose={close}
          onPick={(id) => {
            changeDay({ ...day, items: [...day.items, makeItem(id, { ...plan.config, experience: state.profile.experience }, getExercise(id).mechanic === 'compound' ? 'secondary' : 'accessory')] })
            close()
          }}
        />
      )}
      {dialog?.type === 'detail' && (
        <Modal wide title={t(getExercise(dialog.item.exerciseId).name)} onClose={close}>
          <ExerciseDetail exercise={getExercise(dialog.item.exerciseId)} item={dialog.item} compact showAlternatives={false} />
        </Modal>
      )}
      {dialog?.type === 'focus' && day && <FocusDialog plan={plan} day={day} onClose={close} onApply={setDay} />}
      {dialog?.type === 'regenerate' && day && <RegenerateDialog plan={plan} day={day} onClose={close} onApply={setDay} />}
      {dialog?.type === 'removeDay' && day && (
        <ConfirmDialog danger title={`${t('Remove')} ${day.name}?`} message={t('{day} becomes a rest day.', { day: t(WEEKDAYS[day.weekday]) })} confirmLabel={t('Remove day')} onClose={close} onConfirm={() => edit((p) => ({ ...p, days: p.days.filter((d) => d.id !== day.id) }))} />
      )}
      {dialog?.type === 'busy' && (
        <ConfirmDialog title={t('A workout is already in progress')} message={t('Finish or discard it before starting another.')} confirmLabel={t('Go to workout')} onClose={close} onConfirm={() => navigate('/workout')} />
      )}
    </div>
  )
}
