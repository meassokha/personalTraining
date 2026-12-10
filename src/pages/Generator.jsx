import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, RefreshCw, Save, Sparkles } from 'lucide-react'
import { EquipmentPicker } from '../components/EquipmentPicker'
import { Thumb } from '../components/ExerciseBits'
import { Badge, Chips, Field, Notice, PageHeader, Select } from '../components/ui'
import { planConfigFrom } from '../data/defaultProfile'
import { getExercise } from '../data/exercises'
import { MUSCLE_GROUPS, musclesIn, TARGET_AREAS } from '../data/muscles'
import { estimateMinutes } from '../engine/duration'
import { useT } from '../i18n/i18n'
import { DEFAULT_WEEKDAYS, DURATIONS, EXPERIENCE, generatePlan, GOALS, resolveSplit, reviewPlan, SPLITS } from '../engine/planGenerator'
import { clamp, WEEKDAYS } from '../lib/utils'
import { savePlan } from '../store/actions'
import { useStore } from '../store/store'
import { MuscleIcon } from '../visuals/MuscleMap'

const opt = (values, label = String) => values.map((v) => ({ id: v, name: label(v) }))

export default function Generator() {
  const { state, run } = useStore()
  const t = useT()
  const named = (list) => list.map((o) => ({ ...o, name: t(o.name) }))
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
      <Link to="/plan" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft size={15} /> {t('All plans')}</Link>
      <PageHeader eyebrow={t('Rule-based coach')} title={t('Generate a training plan')} subtitle={t('Pre-filled from your profile. Changes here apply to this plan only.')} />

      <div className="card space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('Goal')}><Select value={config.goal} onChange={(goal) => set({ goal })} options={named(GOALS)} /></Field>
          <Field label={t('Experience')}><Select value={config.experience} onChange={(experience) => set({ experience })} options={named(EXPERIENCE)} /></Field>
          <Field label={t('Preferred split')} hint={config.split === 'auto' ? `${t('Will use')}: ${t(SPLITS.find((s) => s.id === resolveSplit('auto', config.days)).name)}` : null}>
            <Select value={config.split} onChange={(split) => set({ split })} options={named(SPLITS)} />
          </Field>
          <Field label={t('Plan name (optional)')}><input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('e.g. Evening strength')} /></Field>
        </div>
        <div>
          <p className="label">{t('Training days per week')}</p>
          <Chips label={t('Training days per week')} options={opt([2, 3, 4, 5, 6])} value={config.days} onChange={(days) => set({ days, weekdays: DEFAULT_WEEKDAYS[days] })} />
        </div>
        <div>
          <p className="label">{t('Which days ({n} selected)', { n: config.weekdays.length })}</p>
          <Chips multiple label={t('Weekdays')} options={WEEKDAYS.map((w, i) => ({ id: i, name: t(w.slice(0, 3)) }))} value={config.weekdays} onChange={toggleWeekday} />
          {config.weekdays.length < 2 && <p className="mt-1 text-xs text-amber-500">{t('Pick at least 2 days.')}</p>}
        </div>
        <div>
          <p className="label">{t('Session length')}</p>
          <Chips label={t('Session length')} options={opt(DURATIONS, (d) => `${d} ${t('min')}`)} value={config.duration} onChange={(duration) => set({ duration })} />
        </div>
        <div>
          <p className="label">{t('Priority muscle groups (optional)')}</p>
          <Chips multiple label={t('Priority muscle groups')} options={named(TARGET_AREAS).map((a) => ({ ...a, image: <MuscleIcon muscles={a.muscles} /> }))} value={config.targets} onChange={(targets) => set({ targets })} />
        </div>
        {config.split === 'custom' && (
          <div className="space-y-3">
            <p className="label">{t('Muscle groups for each day')}</p>
            {Array.from({ length: config.days }, (_, i) => (
              <div key={i}>
                <p className="mb-1.5 text-sm font-semibold">{t(WEEKDAYS[config.weekdays[i]] ?? `Day ${i + 1}`)}</p>
                <Chips multiple label={t('Groups for day {n}', { n: i + 1 })} options={named(MUSCLE_GROUPS).map((g) => ({ ...g, image: <MuscleIcon muscles={musclesIn(g.id)} /> }))} value={config.customDays[i] ?? []} onChange={(v) => { const customDays = [...config.customDays]; customDays[i] = v; set({ customDays }) }} />
              </div>
            ))}
          </div>
        )}
        <details className="rounded-xl bg-raised/40 p-3">
          <summary className="text-sm font-semibold">{t('Equipment for this plan ({n} items)', { n: config.equipment.length })}</summary>
          <div className="mt-3"><EquipmentPicker value={config.equipment} onChange={(equipment) => set({ equipment })} /></div>
          <p className="mt-3 text-xs text-muted">{t('To change what you own permanently, use My Profile.')}</p>
        </details>
        <button type="button" className="btn btn-primary w-full sm:w-auto" disabled={!ready} onClick={() => generate(seed)}><Sparkles size={16} /> {t('Generate weekly schedule')}</button>
        {!ready && <p className="text-xs text-muted">{t(config.split === 'custom' ? 'Choose your weekdays and at least one muscle group for every day.' : 'Choose your weekdays.')}</p>}
      </div>

      {plan && (
        <section id="preview" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold">{t('Preview')}</h2>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-ghost" onClick={() => generate(seed + 1)}><RefreshCw size={15} /> {t('Another version')}</button>
              <button type="button" className="btn btn-ghost" onClick={() => save(false)}><Save size={15} /> {t('Save')}</button>
              <button type="button" className="btn btn-primary" onClick={() => save(true)}>{t('Save and activate')}</button>
            </div>
          </div>
          {[...plan.notes, ...reviewPlan(plan)].length > 0 && (
            <Notice title={t('Coach notes')}><ul className="list-disc pl-4">{[...plan.notes, ...reviewPlan(plan)].map((n) => <li key={n}>{t(n)}</li>)}</ul></Notice>
          )}
          <div className="grid items-start gap-4 lg:grid-cols-2">
            {plan.days.map((d) => (
              <article key={d.id} className="card">
                <p className="eyebrow">{t(WEEKDAYS[d.weekday])}</p>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-bold">{t(d.name)}</h3>
                  <Badge tone="accent">≈ {estimateMinutes(d.items, config.duration)} {t('min')}</Badge>
                </div>
                <ol className="mt-3 space-y-2">
                  {d.items.map((i) => {
                    const ex = getExercise(i.exerciseId)
                    return (
                      <li key={i.uid} className="flex items-center gap-3">
                        <Thumb exercise={ex} className="size-12" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{t(ex.name)}</p>
                          <p className="text-xs text-muted">{i.sets} × {i.repMin}–{i.repMax}{ex.unit === 'sec' ? ` ${t('sec')}` : ''} · {t('rest')} {i.rest}s · RIR {i.rir}</p>
                        </div>
                      </li>
                    )
                  })}
                </ol>
                {d.finisher && <p className="mt-3 text-xs text-muted">{t(d.finisher.text)}</p>}
              </article>
            ))}
          </div>
          <p className="text-xs text-muted">{t('Saving does not alter your other plans. You can edit, replace and reorder everything afterwards.')}</p>
        </section>
      )}
    </div>
  )
}
