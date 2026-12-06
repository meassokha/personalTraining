import { useState } from 'react'
import { ArrowDown, ArrowUp, Crosshair, Footprints, Info, Pencil, Play, Plus, RefreshCw, Replace, Trash2 } from 'lucide-react'
import { getExercise } from '../data/exercises'
import { muscleShort } from '../data/muscles'
import { isUsable } from '../engine/availability'
import { estimateMinutes } from '../engine/duration'
import { FOCUS_AREAS, focusOf } from '../engine/focus'
import { dayMuscles } from '../engine/planGenerator'
import { suggestedWeight } from '../engine/progression'
import { useT } from '../i18n/i18n'
import { WEEKDAYS } from '../lib/utils'
import { useStore } from '../store/store'
import { repLabel, Thumb, weightLabel } from './ExerciseBits'
import { Badge, Field, Modal, NumberInput } from './ui'

function ItemEditor({ item, onSave, onClose }) {
  const [draft, setDraft] = useState(item)
  const t = useT()
  const ex = getExercise(item.exerciseId)
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }))
  const num = (key, label, min, max, extra) => (
    <Field label={t(label)}><NumberInput value={draft[key]} min={min} max={max} onChange={(v) => set({ [key]: v })} {...extra} /></Field>
  )
  const save = () => {
    onSave({ ...draft, repMin: Math.min(draft.repMin, draft.repMax), repMax: Math.max(draft.repMin, draft.repMax) })
    onClose()
  }
  return (
    <Modal title={`${t('Edit')} ${t(ex.name)}`} onClose={onClose} footer={<><button type="button" className="btn btn-ghost" onClick={onClose}>{t('Cancel')}</button><button type="button" className="btn btn-primary" onClick={save}>{t('Save')}</button></>}>
      <div className="grid grid-cols-2 gap-3">
        {num('sets', 'Sets', 1, 8)}
        {num('rest', 'Rest (seconds)', 0, 600)}
        {num('repMin', ex.unit === 'sec' ? 'Min seconds' : 'Min reps', 1, 300)}
        {num('repMax', ex.unit === 'sec' ? 'Max seconds' : 'Max reps', 1, 300)}
        {num('rir', 'Reps in reserve (RIR)', 0, 5)}
        {num('targetWeight', `${t('Target')} ${weightLabel(ex, t)}`, 0, 500, { allowEmpty: true, placeholder: 'Auto' })}
      </div>
    </Modal>
  )
}

export function DayCard({ plan, day, onChange, onRemove, onRegenerate, onReplace, onAdd, onDetail, onStart, onMoveDay, onFocus }) {
  const { state } = useStore()
  const t = useT()
  const [editing, setEditing] = useState(null)
  const setItems = (items) => onChange({ ...day, items })
  const move = (i, d) => {
    const items = [...day.items]
    ;[items[i], items[i + d]] = [items[i + d], items[i]]
    setItems(items)
  }
  const minutes = estimateMinutes(day.items, plan.config.duration)
  const focus = focusOf(day)

  return (
    <section className="card">
      <div className="flex flex-wrap items-center gap-2">
        <select className="field !w-auto !py-1.5 font-semibold text-accent-text" aria-label={`${t('Weekday for')} ${day.name}`} value={day.weekday} onChange={(e) => onMoveDay(Number(e.target.value))}>
          {WEEKDAYS.map((w, i) => <option key={w} value={i}>{t(w)}</option>)}
        </select>
        <input className="min-w-32 flex-1 rounded-lg bg-transparent px-2 py-1 text-lg font-bold hover:bg-raised focus:bg-raised" aria-label={t('Workout name')} value={day.name} onChange={(e) => onChange({ ...day, name: e.target.value })} />
        <button type="button" className="btn btn-ghost btn-sm" onClick={onRegenerate}><RefreshCw size={14} /> {t('Regenerate')}</button>
        <button type="button" className="icon-btn" onClick={onRemove} aria-label={`${t('Remove')} ${day.name}`}><Trash2 size={16} /></button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-accent/10 px-3 py-2">
        <Crosshair size={15} className="shrink-0 text-accent-text" />
        <p className="min-w-0 flex-1 text-sm"><span className="text-muted">{t('Muscle focus')}:</span> <span className="font-semibold">{focus.length ? focus.map((id) => t(FOCUS_AREAS.find((a) => a.id === id).name)).join(' · ') : t('Not set')}</span></p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onFocus}>{t('Change focus')}</button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <Badge tone={minutes > plan.config.duration ? 'warn' : 'accent'}>≈ {minutes} {t('min')}</Badge>
        {dayMuscles(day.items).slice(0, 7).map((m) => <Badge key={m}>{t(muscleShort(m))}</Badge>)}
      </div>

      <ol className="mt-3 space-y-2">
        {day.items.map((item, i) => {
          const ex = getExercise(item.exerciseId)
          const usable = isUsable(ex, state.profile)
          const { weight, source } = suggestedWeight(item, state.sessions, state.profile, state.settings.increments)
          return (
            <li key={item.uid} className={`rounded-2xl border p-3 ${usable ? 'border-line bg-raised/40' : 'border-amber-500/60 bg-amber-500/10'}`}>
              <div className="flex gap-3">
                <button type="button" onClick={() => onDetail(item)} aria-label={`${t('How to')} ${t(ex.name)}`}><Thumb exercise={ex} className="size-16 sm:size-20" /></button>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold"><span className="mr-1.5 text-muted">{i + 1}.</span>{t(ex.name)}</p>
                  <p className="text-sm">{item.sets} {t('sets')} · {repLabel(ex, item.repMin, item.repMax, t)}</p>
                  <p className="text-xs text-muted">
                    {t('Rest')} {item.rest}s · RIR {item.rir}
                    {weight ? ` · ${weight} ${weightLabel(ex, t)}${source === 'estimate' ? ` (${t('suggested start')})` : source === 'last' ? ` (${t('last time')})` : ''}` : ''}
                  </p>
                  <p className="text-xs text-muted">{[...ex.primary, ...ex.secondary].map((m) => t(muscleShort(m))).join(', ')}</p>
                  {!usable && <p className="mt-1 text-xs font-semibold text-amber-500">{t('Not possible with your current equipment or restrictions. Replace it.')}</p>}
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => onReplace(item)}><Replace size={14} /> {t('Replace')}</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(item)}><Pencil size={14} /> {t('Edit')}</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => onDetail(item)}><Info size={14} /> {t('How to')}</button>
                <span className="ml-auto flex">
                  <button type="button" className="icon-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`${t('Move up')} ${t(ex.name)}`}><ArrowUp size={16} /></button>
                  <button type="button" className="icon-btn" disabled={i === day.items.length - 1} onClick={() => move(i, 1)} aria-label={`${t('Move down')} ${t(ex.name)}`}><ArrowDown size={16} /></button>
                  <button type="button" className="icon-btn" onClick={() => setItems(day.items.filter((x) => x.uid !== item.uid))} aria-label={`${t('Remove')} ${t(ex.name)}`}><Trash2 size={15} /></button>
                </span>
              </div>
            </li>
          )
        })}
      </ol>
      {day.finisher && (
        <p className="mt-3 flex gap-2 rounded-xl bg-raised/60 p-3 text-xs text-muted"><Footprints size={16} className="shrink-0 text-accent-text" />{t(day.finisher.text)}</p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onAdd}><Plus size={14} /> {t('Add exercise')}</button>
        {onStart && <button type="button" className="btn btn-primary btn-sm ml-auto" disabled={!day.items.length} onClick={onStart}><Play size={14} /> {t('Start this workout')}</button>}
      </div>
      {editing && <ItemEditor item={editing} onClose={() => setEditing(null)} onSave={(next) => setItems(day.items.map((x) => (x.uid === next.uid ? next : x)))} />}
    </section>
  )
}
