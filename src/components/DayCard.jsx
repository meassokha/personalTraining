import { useState } from 'react'
import { ArrowDown, ArrowUp, Footprints, Info, Pencil, Play, Plus, RefreshCw, Replace, Trash2 } from 'lucide-react'
import { getExercise } from '../data/exercises'
import { muscleShort } from '../data/muscles'
import { isUsable } from '../engine/availability'
import { estimateMinutes } from '../engine/duration'
import { dayMuscles } from '../engine/planGenerator'
import { suggestedWeight } from '../engine/progression'
import { WEEKDAYS } from '../lib/utils'
import { useStore } from '../store/store'
import { repLabel, Thumb, weightLabel } from './ExerciseBits'
import { Badge, Field, Modal, NumberInput } from './ui'

function ItemEditor({ item, onSave, onClose }) {
  const [draft, setDraft] = useState(item)
  const ex = getExercise(item.exerciseId)
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }))
  const num = (key, label, min, max, extra) => (
    <Field label={label}><NumberInput value={draft[key]} min={min} max={max} onChange={(v) => set({ [key]: v })} {...extra} /></Field>
  )
  const save = () => {
    onSave({ ...draft, repMin: Math.min(draft.repMin, draft.repMax), repMax: Math.max(draft.repMin, draft.repMax) })
    onClose()
  }
  return (
    <Modal title={`Edit ${ex.name}`} onClose={onClose} footer={<><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="button" className="btn btn-primary" onClick={save}>Save</button></>}>
      <div className="grid grid-cols-2 gap-3">
        {num('sets', 'Sets', 1, 8)}
        {num('rest', 'Rest (seconds)', 0, 600)}
        {num('repMin', ex.unit === 'sec' ? 'Min seconds' : 'Min reps', 1, 300)}
        {num('repMax', ex.unit === 'sec' ? 'Max seconds' : 'Max reps', 1, 300)}
        {num('rir', 'Reps in reserve (RIR)', 0, 5)}
        {num('targetWeight', `Target ${weightLabel(ex)}`, 0, 500, { allowEmpty: true, placeholder: 'Auto' })}
      </div>
    </Modal>
  )
}

export function DayCard({ plan, day, onChange, onRemove, onRegenerate, onReplace, onAdd, onDetail, onStart, onMoveDay }) {
  const { state } = useStore()
  const [editing, setEditing] = useState(null)
  const setItems = (items) => onChange({ ...day, items })
  const move = (i, d) => {
    const items = [...day.items]
    ;[items[i], items[i + d]] = [items[i + d], items[i]]
    setItems(items)
  }
  const minutes = estimateMinutes(day.items, plan.config.duration)

  return (
    <section className="card">
      <div className="flex flex-wrap items-center gap-2">
        <select className="field !w-auto !py-1.5 font-semibold text-accent-text" aria-label={`Weekday for ${day.name}`} value={day.weekday} onChange={(e) => onMoveDay(Number(e.target.value))}>
          {WEEKDAYS.map((w, i) => <option key={w} value={i}>{w}</option>)}
        </select>
        <input className="min-w-32 flex-1 rounded-lg bg-transparent px-2 py-1 text-lg font-bold hover:bg-raised focus:bg-raised" aria-label="Workout name" value={day.name} onChange={(e) => onChange({ ...day, name: e.target.value })} />
        <button type="button" className="btn btn-ghost btn-sm" onClick={onRegenerate}><RefreshCw size={14} /> Regenerate</button>
        <button type="button" className="icon-btn" onClick={onRemove} aria-label={`Remove ${day.name}`}><Trash2 size={16} /></button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <Badge tone={minutes > plan.config.duration ? 'warn' : 'accent'}>≈ {minutes} min</Badge>
        {dayMuscles(day.items).slice(0, 7).map((m) => <Badge key={m}>{muscleShort(m)}</Badge>)}
      </div>

      <ol className="mt-3 space-y-2">
        {day.items.map((item, i) => {
          const ex = getExercise(item.exerciseId)
          const usable = isUsable(ex, state.profile)
          const { weight, source } = suggestedWeight(item, state.sessions, state.profile, state.settings.increments)
          return (
            <li key={item.uid} className={`rounded-2xl border p-3 ${usable ? 'border-line bg-raised/40' : 'border-amber-500/60 bg-amber-500/10'}`}>
              <div className="flex gap-3">
                <button type="button" onClick={() => onDetail(item)} aria-label={`Show how to do ${ex.name}`}><Thumb exercise={ex} className="size-16 sm:size-20" /></button>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold"><span className="mr-1.5 text-muted">{i + 1}.</span>{ex.name}</p>
                  <p className="text-sm">{item.sets} sets · {repLabel(ex, item.repMin, item.repMax)}</p>
                  <p className="text-xs text-muted">
                    Rest {item.rest}s · RIR {item.rir}
                    {weight ? ` · ${weight} ${weightLabel(ex)}${source === 'estimate' ? ' (suggested start)' : source === 'last' ? ' (last time)' : ''}` : ''}
                  </p>
                  <p className="text-xs text-muted">{[...ex.primary, ...ex.secondary].map(muscleShort).join(', ')}</p>
                  {!usable && <p className="mt-1 text-xs font-semibold text-amber-500">Not possible with your current equipment or restrictions. Replace it.</p>}
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => onReplace(item)}><Replace size={14} /> Replace</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(item)}><Pencil size={14} /> Edit</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => onDetail(item)}><Info size={14} /> How to</button>
                <span className="ml-auto flex">
                  <button type="button" className="icon-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${ex.name} up`}><ArrowUp size={16} /></button>
                  <button type="button" className="icon-btn" disabled={i === day.items.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${ex.name} down`}><ArrowDown size={16} /></button>
                  <button type="button" className="icon-btn" onClick={() => setItems(day.items.filter((x) => x.uid !== item.uid))} aria-label={`Remove ${ex.name}`}><Trash2 size={15} /></button>
                </span>
              </div>
            </li>
          )
        })}
      </ol>
      {day.finisher && (
        <p className="mt-3 flex gap-2 rounded-xl bg-raised/60 p-3 text-xs text-muted"><Footprints size={16} className="shrink-0 text-accent-text" />{day.finisher.text}</p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onAdd}><Plus size={14} /> Add exercise</button>
        {onStart && <button type="button" className="btn btn-primary btn-sm ml-auto" disabled={!day.items.length} onClick={onStart}><Play size={14} /> Start this workout</button>}
      </div>
      {editing && <ItemEditor item={editing} onClose={() => setEditing(null)} onSave={(next) => setItems(day.items.map((x) => (x.uid === next.uid ? next : x)))} />}
    </section>
  )
}
