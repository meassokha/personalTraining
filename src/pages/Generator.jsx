import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, RefreshCw, Save, Sparkles } from 'lucide-react'
import { EquipmentPicker } from '../components/EquipmentPicker'
import { Thumb } from '../components/ExerciseBits'
import { Badge, Chips, Field, Notice, PageHeader, Select } from '../components/ui'
import { planConfigFrom } from '../data/defaultProfile'
import { getExercise } from '../data/exercises'
import { MUSCLE_GROUPS, TARGET_AREAS } from '../data/muscles'
import { estimateMinutes } from '../engine/duration'
import { DEFAULT_WEEKDAYS, DURATIONS, EXPERIENCE, generatePlan, GOALS, resolveSplit, reviewPlan, SPLITS } from '../engine/planGenerator'
import { clamp, WEEKDAYS } from '../lib/utils'
import { savePlan } from '../store/actions'
import { useStore } from '../store/store'

const opt = (values, label = String) => values.map((v) => ({ id: v, name: label(v) }))

export default function Generator() {
  const { state, run } = useStore()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [config, setConfig] = useState(() => {
    const base = planConfigFrom(state.profile)
    const days = clamp(Number(params.get('days')) || base.days, 2, 6)
    return { ...base, days, weekdays: base.weekdays.length === days ? base.weekdays : DEFAULT_WEEKDAYS[days] }
  })
  const [name, setName] = useState('')
  const [seed, setSeed] = useState(1)
  const [plan, setPlan] = useState(null)
  const set = (patch) => {
    setConfig((c) => ({ ...c, ...patch }))
    setPlan(null)
  }
  const ready = config.weekdays.length === config.days && (config.split !== 'custom' || Array.from({ length: config.days }, (_, i) => config.customDays[i]?.length).every(Boolean))

  const generate = (nextSeed) => {
    setSeed(nextSeed)
    setPlan(generatePlan(config, { restrictions: state.profile.restrictions, seed: nextSeed, name: name.trim() }))
    requestAnimationFrame(() => document.getElementById('preview')?.scrollIntoView({ behavior: 'smooth' }))
  }
  const save = (activate) => {
    const final = { ...plan, name: name.trim() || plan.name }
    run(savePlan, final, { activate })
    navigate(`/plan/${final.id}`)
  }
  const toggleWeekday = (list) => {
    const days = list.length
    if (days > 6) return
    set({ weekdays: list.sort((a, b) => a - b), days: clamp(days, 2, 6) })
  }

  return (
    <div className="space-y-4">
      <Link to="/plan" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft size={15} /> All plans</Link>
      <PageHeader eyebrow="Rule-based coach" title="Generate a training plan" subtitle="Pre-filled from your profile. Changes here apply to this plan only." />

      <div className="card space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Goal"><Select value={config.goal} onChange={(goal) => set({ goal })} options={GOALS} /></Field>
          <Field label="Experience"><Select value={config.experience} onChange={(experience) => set({ experience })} options={EXPERIENCE} /></Field>
          <Field label="Preferred split" hint={config.split === 'auto' ? `Will use: ${SPLITS.find((s) => s.id === resolveSplit('auto', config.days)).name}` : null}>
            <Select value={config.split} onChange={(split) => set({ split })} options={SPLITS} />
          </Field>
          <Field label="Plan name (optional)"><input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Evening strength" /></Field>
        </div>
        <div>
          <p className="label">Training days per week</p>
          <Chips label="Training days per week" options={opt([2, 3, 4, 5, 6])} value={config.days} onChange={(days) => set({ days, weekdays: DEFAULT_WEEKDAYS[days] })} />
        </div>
        <div>
          <p className="label">Which days ({config.weekdays.length} selected)</p>
          <Chips multiple label="Weekdays" options={WEEKDAYS.map((w, i) => ({ id: i, name: w.slice(0, 3) }))} value={config.weekdays} onChange={toggleWeekday} />
          {config.weekdays.length < 2 && <p className="mt-1 text-xs text-amber-500">Pick at least 2 days.</p>}
        </div>
        <div>
          <p className="label">Session length</p>
          <Chips label="Session length" options={opt(DURATIONS, (d) => `${d} min`)} value={config.duration} onChange={(duration) => set({ duration })} />
        </div>
        <div>
          <p className="label">Priority muscle groups (optional)</p>
          <Chips multiple label="Priority muscle groups" options={TARGET_AREAS} value={config.targets} onChange={(targets) => set({ targets })} />
        </div>
        {config.split === 'custom' && (
          <div className="space-y-3">
            <p className="label">Muscle groups for each day</p>
            {Array.from({ length: config.days }, (_, i) => (
              <div key={i}>
                <p className="mb-1.5 text-sm font-semibold">{WEEKDAYS[config.weekdays[i]] ?? `Day ${i + 1}`}</p>
                <Chips multiple label={`Groups for day ${i + 1}`} options={MUSCLE_GROUPS} value={config.customDays[i] ?? []} onChange={(v) => { const customDays = [...config.customDays]; customDays[i] = v; set({ customDays }) }} />
              </div>
            ))}
          </div>
        )}
        <details className="rounded-xl bg-raised/40 p-3">
          <summary className="text-sm font-semibold">Equipment for this plan ({config.equipment.length} items)</summary>
          <div className="mt-3"><EquipmentPicker value={config.equipment} onChange={(equipment) => set({ equipment })} /></div>
          <p className="mt-3 text-xs text-muted">To change what you own permanently, use My Profile.</p>
        </details>
        <button type="button" className="btn btn-primary w-full sm:w-auto" disabled={!ready} onClick={() => generate(seed)}><Sparkles size={16} /> Generate weekly schedule</button>
        {!ready && <p className="text-xs text-muted">Choose your weekdays{config.split === 'custom' ? ' and at least one muscle group for every day' : ''}.</p>}
      </div>

      {plan && (
        <section id="preview" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold">Preview</h2>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-ghost" onClick={() => generate(seed + 1)}><RefreshCw size={15} /> Another version</button>
              <button type="button" className="btn btn-ghost" onClick={() => save(false)}><Save size={15} /> Save</button>
              <button type="button" className="btn btn-primary" onClick={() => save(true)}>Save and activate</button>
            </div>
          </div>
          {[...plan.notes, ...reviewPlan(plan)].length > 0 && (
            <Notice title="Coach notes"><ul className="list-disc pl-4">{[...plan.notes, ...reviewPlan(plan)].map((n) => <li key={n}>{n}</li>)}</ul></Notice>
          )}
          <div className="grid items-start gap-4 lg:grid-cols-2">
            {plan.days.map((d) => (
              <article key={d.id} className="card">
                <p className="eyebrow">{WEEKDAYS[d.weekday]}</p>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-bold">{d.name}</h3>
                  <Badge tone="accent">≈ {estimateMinutes(d.items, config.duration)} min</Badge>
                </div>
                <ol className="mt-3 space-y-2">
                  {d.items.map((i) => {
                    const ex = getExercise(i.exerciseId)
                    return (
                      <li key={i.uid} className="flex items-center gap-3">
                        <Thumb exercise={ex} className="size-12" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{ex.name}</p>
                          <p className="text-xs text-muted">{i.sets} × {i.repMin}–{i.repMax}{ex.unit === 'sec' ? ' sec' : ''} · rest {i.rest}s · RIR {i.rir}</p>
                        </div>
                      </li>
                    )
                  })}
                </ol>
                {d.finisher && <p className="mt-3 text-xs text-muted">{d.finisher.text}</p>}
              </article>
            ))}
          </div>
          <p className="text-xs text-muted">Saving does not alter your other plans. You can edit, replace and reorder everything afterwards.</p>
        </section>
      )}
    </div>
  )
}
