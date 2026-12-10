import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CalendarDays, Check, HeartPulse, Save } from 'lucide-react'
import { EquipmentPicker } from '../components/EquipmentPicker'
import { Badge, Chips, Field, Notice, NumberInput, PageHeader, Select } from '../components/ui'
import { TARGET_AREAS } from '../data/muscles'
import { BODY_AREAS } from '../engine/availability'
import { bodyStats, DISCLAIMER, MARKERS, nutritionTips } from '../engine/health'
import { DEFAULT_WEEKDAYS, DURATIONS, EXPERIENCE, GOALS, incompatibleItems, SPLITS } from '../engine/planGenerator'
import { activePlan } from '../engine/schedule'
import { useT } from '../i18n/i18n'
import { clamp, WEEKDAYS } from '../lib/utils'
import { updateProfile } from '../store/actions'
import { useStore } from '../store/store'
import { MuscleIcon } from '../visuals/MuscleMap'

const Section = ({ id, title, hint, children }) => (
  <section id={id} className="card scroll-mt-4 space-y-4">
    <div>
      <h2 className="h2">{title}</h2>
      {hint && <p className="text-sm text-muted">{hint}</p>}
    </div>
    {children}
  </section>
)

const ACTIVITY = ['Mostly sedentary outside the gym', 'Lightly active', 'Moderately active', 'Very active']

export default function Profile() {
  const { state, run } = useStore()
  const t = useT()
  const { profile: saved } = state
  // Edits are kept here until the user presses Save.
  const [profile, setDraft] = useState(saved)
  const [justSaved, setJustSaved] = useState(false)
  const timer = useRef(0)
  const { hash } = useLocation()
  const set = (patch) => {
    setJustSaved(false)
    setDraft((d) => ({ ...d, ...patch }))
  }
  const dirty = JSON.stringify(profile) !== JSON.stringify(saved)
  const stats = bodyStats(profile)
  const plan = activePlan(state.plans)
  const broken = plan ? incompatibleItems(plan, saved).length : 0
  const named = (list) => list.map((o) => ({ ...o, name: t(o.name) }))

  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView()
  }, [hash])
  useEffect(() => () => clearTimeout(timer.current), [])

  const save = () => {
    if (!dirty) return
    run(updateProfile, profile)
    setJustSaved(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setJustSaved(false), 3000)
  }
  const discard = () => setDraft(saved)

  const restriction = (area, value) => {
    const restrictions = { ...profile.restrictions }
    if (value) restrictions[area] = value
    else delete restrictions[area]
    set({ restrictions })
  }

  const saveButton = (
    <button type="button" className="btn btn-primary" disabled={!dirty && !justSaved} onClick={save}>
      {justSaved && !dirty ? <Check size={16} /> : <Save size={16} />} {justSaved && !dirty ? t('Saved') : t('Save')}
    </button>
  )

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow={t('About you')}
        title={t('My Profile')}
        subtitle={t('Press Save to keep your changes. Existing plans are never changed without your confirmation.')}
        actions={
          <>
            {saveButton}
            <Link to="/plan/new" onClick={save} className="btn btn-ghost"><CalendarDays size={16} /> {t('Generate plan')}</Link>
          </>
        }
      />
      {broken > 0 && (
        <Notice title={t(broken > 1 ? '{n} exercises in your active plan no longer fit' : '1 exercise in your active plan no longer fits', { n: broken })} action={<Link to={`/plan/${plan.id}`} className="btn btn-primary btn-sm">{t('Review plan')}</Link>}>
          {t('Your plan is unchanged until you pick replacements.')}
        </Notice>
      )}

      <Section title={t('Body profile')}>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label={t('Your name')} className="sm:col-span-3"><input className="field" autoComplete="given-name" maxLength={40} value={profile.name} onChange={(e) => set({ name: e.target.value })} /></Field>
          <Field label={t('Sex')}><Select value={profile.sex} onChange={(sex) => set({ sex })} options={[{ id: 'male', name: t('Male') }, { id: 'female', name: t('Female') }]} /></Field>
          <Field label={t('Date of birth')} hint={stats.age != null ? t('Age {n}', { n: stats.age }) : null}><input type="date" className="field" value={profile.dob} onChange={(e) => set({ dob: e.target.value })} /></Field>
          <Field label={t('Preferred training time')}><input type="time" className="field" value={profile.preferredTime} onChange={(e) => set({ preferredTime: e.target.value })} /></Field>
          <Field label={t('Height (cm)')}><NumberInput value={profile.heightCm} min={100} max={250} onChange={(heightCm) => set({ heightCm })} /></Field>
          <Field label={t('Weight (kg)')} hint={stats.bmi ? `BMI ${stats.bmi} · ${t(stats.bmiLabel)}` : null}><NumberInput value={profile.weightKg} min={30} max={250} onChange={(weightKg) => set({ weightKg })} /></Field>
          <Field label={t('Body type')}><input className="field" value={profile.bodyType} onChange={(e) => set({ bodyType: e.target.value })} /></Field>
          <Field label={t('Daily activity')} className="sm:col-span-2"><Select value={profile.activity} onChange={(activity) => set({ activity })} options={ACTIVITY.map((v) => ({ id: v, name: t(v) }))} /></Field>
          <Field label={t('Workout preference')}><input className="field" value={profile.preference} onChange={(e) => set({ preference: e.target.value })} /></Field>
        </div>
      </Section>

      <Section title={t('Training preferences')}>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label={t('Primary goal')}><Select value={profile.goal} onChange={(goal) => set({ goal })} options={named(GOALS)} /></Field>
          <Field label={t('Experience')}><Select value={profile.experience} onChange={(experience) => set({ experience })} options={named(EXPERIENCE)} /></Field>
          <Field label={t('Preferred split')}><Select value={profile.split} onChange={(split) => set({ split })} options={named(SPLITS)} /></Field>
        </div>
        <div><p className="label">{t('Training days per week')}</p><Chips label={t('Days per week')} options={[2, 3, 4, 5, 6].map((d) => ({ id: d, name: String(d) }))} value={profile.daysPerWeek} onChange={(daysPerWeek) => set({ daysPerWeek, weekdays: DEFAULT_WEEKDAYS[daysPerWeek] })} /></div>
        <div><p className="label">{t('Preferred weekdays')}</p><Chips multiple label={t('Preferred weekdays')} options={WEEKDAYS.map((w, i) => ({ id: i, name: t(w.slice(0, 3)) }))} value={profile.weekdays} onChange={(w) => w.length <= 6 && set({ weekdays: [...w].sort((a, b) => a - b), daysPerWeek: clamp(w.length, 2, 6) })} /></div>
        <div><p className="label">{t('Session length')}</p><Chips label={t('Session length')} options={DURATIONS.map((d) => ({ id: d, name: `${d} ${t('min')}` }))} value={profile.duration} onChange={(duration) => set({ duration })} /></div>
        <div><p className="label">{t('Priority muscle groups')}</p><Chips multiple label={t('Priority muscle groups')} options={named(TARGET_AREAS).map((a) => ({ ...a, image: <MuscleIcon muscles={a.muscles} /> }))} value={profile.targets} onChange={(targets) => set({ targets })} /></div>
      </Section>

      <Section id="equipment" title={t('Equipment')} hint={t('Recommendations and replacements only use what you tick here.')}>
        <div><p className="label">{t('Where you train')}</p><Chips label={t('Training location')} options={[{ id: 'home', name: t('Home training') }, { id: 'gym', name: t('Gym access') }]} value={profile.location} onChange={(location) => set({ location })} /></div>
        <EquipmentPicker value={profile.equipment} onChange={(equipment, location) => set(location ? { equipment, location } : { equipment })} />
      </Section>

      <Section title={t('Injuries and restrictions')} hint={t('“Avoid” removes exercises that load the area. “Caution” keeps them but ranks them lower and flags them.')}>
        <div className="grid gap-2 sm:grid-cols-2">
          {BODY_AREAS.map((a) => (
            <div key={a.id} className="flex items-center justify-between gap-3 rounded-xl bg-raised/50 px-3 py-2">
              <span className="text-sm font-medium">{t(a.name)}</span>
              <select className="field !w-32 !py-1.5" aria-label={`${t(a.name)} ${t('restriction')}`} value={profile.restrictions[a.id] ?? ''} onChange={(e) => restriction(a.id, e.target.value)}>
                <option value="">{t('No issue')}</option>
                <option value="caution">{t('Caution')}</option>
                <option value="avoid">{t('Avoid')}</option>
              </select>
            </div>
          ))}
        </div>
        <Field label={t('Medical restrictions, injuries and notes')}>
          <textarea className="field min-h-24" value={profile.medicalNotes} onChange={(e) => set({ medicalNotes: e.target.value })} placeholder={t("e.g. Doctor's advice, medication, past injuries")} />
        </Field>
        <p className="text-xs text-muted">{t('Free-text notes are for your reference; the planner acts on the area settings above.')}</p>
      </Section>

      <Section title={t('Health markers')} hint={t('Used to tailor the guidance below. Update after each blood test.')}>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {MARKERS.map((m) => {
            const value = profile.markers[m.id]
            const rating = value ? m.rate(value) : null
            return (
              <div key={m.id} className="rounded-xl bg-raised/50 p-3">
                <Field label={`${m.name} (${m.unit})`}><NumberInput value={value} allowEmpty min={0} max={5000} onChange={(v) => set({ markers: { ...profile.markers, [m.id]: v } })} /></Field>
                {rating && <div className="mt-2"><Badge tone={rating.tone}>{t(rating.status)}</Badge></div>}
                <p className="mt-2 text-xs text-muted">{t(m.note)}</p>
              </div>
            )
          })}
        </div>
        <div>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold"><HeartPulse size={16} className="text-accent-text" /> {t('Nutrition and lifestyle guidance')}</h3>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">{nutritionTips(profile).map((tip) => <li key={tip}>{t(tip)}</li>)}</ul>
        </div>
        <Notice title={t('Health disclaimer')}>{t(DISCLAIMER)}</Notice>
      </Section>

      {dirty && (
        <div className="sticky bottom-24 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/40 bg-surface/95 p-3 shadow-lg backdrop-blur lg:bottom-4" role="status">
          <p className="text-sm font-medium">{t('You have unsaved changes.')}</p>
          <div className="flex gap-2">
            <button type="button" className="btn btn-ghost" onClick={discard}>{t('Discard')}</button>
            <button type="button" className="btn btn-primary" onClick={save}><Save size={16} /> {t('Save')}</button>
          </div>
        </div>
      )}
    </div>
  )
}
