import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Moon, Pause, Play, Plus } from 'lucide-react'
import { DayCard } from '../components/DayCard'
import { ExerciseDetail } from '../components/ExerciseDetail'
import { ExercisePicker } from '../components/ExercisePicker'
import { Recommendations } from '../components/Recommendations'
import { ReplaceDialog } from '../components/ReplaceDialog'
import { Badge, ConfirmDialog, EmptyState, Modal, Notice } from '../components/ui'
import { getExercise } from '../data/exercises'
import { dayFinisher, incompatibleItems, makeItem, regenerateDay, reviewPlan } from '../engine/planGenerator'
import { uid, WEEKDAYS } from '../lib/utils'
import { replaceExercise, setPlanStatus, startWorkout, updatePlan } from '../store/actions'
import { useStore } from '../store/store'

function RegenerateDialog({ plan, day, onApply, onClose }) {
  const { state } = useStore()
  const { equipment, restrictions } = state.profile
  const make = () => regenerateDay(plan, day.id, { equipment, restrictions, seed: Math.floor(Math.random() * 1e9) })
  const [proposal, setProposal] = useState(make)
  const column = (title, items) => (
    <div className="rounded-xl bg-raised/60 p-3">
      <p className="label">{title}</p>
      <ol className="space-y-1 text-sm">
        {items.map((i) => <li key={i.uid} className="flex justify-between gap-2"><span>{getExercise(i.exerciseId).name}</span><span className="shrink-0 text-muted">{i.sets}×{i.repMin}–{i.repMax}</span></li>)}
      </ol>
    </div>
  )
  return (
    <Modal
      wide
      title={`Regenerate ${day.name}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost mr-auto" onClick={() => setProposal(make())}>Try another</button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Keep current</button>
          <button type="button" className="btn btn-primary" disabled={!proposal.items.length} onClick={() => { onApply(proposal); onClose() }}>Use new version</button>
        </>
      }
    >
      <p className="mb-3 text-sm text-muted">Nothing changes until you accept. Other days are not touched.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {column('Current', day.items)}
        {column('Proposed', proposal.items)}
      </div>
    </Modal>
  )
}

export default function PlanEditor() {
  const { planId } = useParams()
  const navigate = useNavigate()
  const { state, run } = useStore()
  const [dialog, setDialog] = useState(null)
  const plan = state.plans.find((p) => p.id === planId)

  if (!plan) return <EmptyState title="Plan not found" text="It may have been deleted." action={<Link to="/plan" className="btn btn-primary">All plans</Link>} />

  const edit = (fn) => run(updatePlan, plan.id, fn)
  const setDay = (next) => edit((p) => ({ ...p, days: p.days.map((d) => (d.id === next.id ? next : d)) }))
  // Items changed by hand keep the session-time estimate of the finisher honest.
  const changeDay = (next) => setDay({ ...next, finisher: next.finisher ? dayFinisher(plan.config, next.items) : next.finisher })
  const moveDay = (day, weekday) =>
    edit((p) => ({ ...p, days: p.days.map((d) => (d.id === day.id ? { ...d, weekday } : d.weekday === weekday ? { ...d, weekday: day.weekday } : d)) }))
  const rest = WEEKDAYS.map((_, i) => i).filter((i) => !plan.days.some((d) => d.weekday === i))
  const addDay = (weekday) =>
    edit((p) => ({ ...p, days: [...p.days, { id: uid(), weekday, template: 'custom', name: 'New workout', items: [], finisher: null }] }))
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
      <Link to="/plan" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft size={15} /> All plans</Link>
      <div className="flex flex-wrap items-center gap-3">
        <input className="min-w-0 flex-1 rounded-lg bg-transparent py-1 text-2xl font-bold hover:bg-raised focus:bg-raised focus:px-2" aria-label="Plan name" value={plan.name} onChange={(e) => edit((p) => ({ ...p, name: e.target.value }))} />
        <Badge tone={plan.status === 'active' ? 'good' : 'neutral'}>{plan.status}</Badge>
        {plan.status === 'active' ? (
          <button type="button" className="btn btn-ghost" onClick={() => run(setPlanStatus, plan.id, 'paused')}><Pause size={15} /> Pause plan</button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={() => run(setPlanStatus, plan.id, 'active')}><Play size={15} /> Set as active</button>
        )}
      </div>

      {broken.length > 0 && (
        <Notice title="Your equipment or restrictions changed">
          {broken.length} exercise{broken.length > 1 ? 's are' : ' is'} highlighted below. Nothing is changed until you choose a replacement.
        </Notice>
      )}
      {(warnings.length > 0 || plan.notes?.length > 0) && (
        <Notice title="Plan review" tone="info">
          <ul className="list-disc pl-4">{[...new Set([...(plan.notes ?? []), ...warnings])].map((w) => <li key={w}>{w}</li>)}</ul>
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
            onAdd={() => setDialog({ type: 'add', dayId: d.id })}
            onDetail={(item) => setDialog({ type: 'detail', dayId: d.id, item })}
            onStart={() => start(d)}
          />
        ))}
      </div>

      {rest.length > 0 && (
        <section className="card">
          <h2 className="h2 flex items-center gap-2"><Moon size={17} className="text-accent-text" /> Rest days</h2>
          <p className="mb-3 text-sm text-muted">Recovery is when muscle is built. Add a workout to a rest day if you want one.</p>
          <div className="flex flex-wrap gap-2">
            {rest.map((i) => <button key={i} type="button" className="btn btn-ghost btn-sm" onClick={() => addDay(i)}><Plus size={13} /> {WEEKDAYS[i]}</button>)}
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
        <Modal wide title={getExercise(dialog.item.exerciseId).name} onClose={close}>
          <ExerciseDetail exercise={getExercise(dialog.item.exerciseId)} item={dialog.item} compact showAlternatives={false} />
        </Modal>
      )}
      {dialog?.type === 'regenerate' && day && <RegenerateDialog plan={plan} day={day} onClose={close} onApply={setDay} />}
      {dialog?.type === 'removeDay' && day && (
        <ConfirmDialog danger title={`Remove ${day.name}?`} message={`${WEEKDAYS[day.weekday]} becomes a rest day.`} confirmLabel="Remove day" onClose={close} onConfirm={() => edit((p) => ({ ...p, days: p.days.filter((d) => d.id !== day.id) }))} />
      )}
      {dialog?.type === 'busy' && (
        <ConfirmDialog title="A workout is already in progress" message="Finish or discard it before starting another." confirmLabel="Go to workout" onClose={close} onConfirm={() => navigate('/workout')} />
      )}
    </div>
  )
}
