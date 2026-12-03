import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CalendarDays, HeartPulse } from 'lucide-react'
import { EquipmentPicker } from '../components/EquipmentPicker'
import { Badge, Chips, Field, Notice, NumberInput, PageHeader, Select } from '../components/ui'
import { TARGET_AREAS } from '../data/muscles'
import { BODY_AREAS } from '../engine/availability'
import { bodyStats, DISCLAIMER, MARKERS, nutritionTips } from '../engine/health'
import { DEFAULT_WEEKDAYS, DURATIONS, EXPERIENCE, GOALS, incompatibleItems, SPLITS } from '../engine/planGenerator'
import { activePlan } from '../engine/schedule'
import { clamp, WEEKDAYS } from '../lib/utils'
import { updateProfile } from '../store/actions'
import { useStore } from '../store/store'

const Section = ({ id, title, hint, children }) => (
  <section id={id} className="card scroll-mt-4 space-y-4">
    <div>
      <h2 className="h2">{title}</h2>
      {hint && <p className="text-sm text-muted">{hint}</p>}
    </div>
    {children}
  </section>
)

const text = (v) => ({ id: v, name: v })

export default function Profile() {
  const { state, run } = useStore()
  const { profile } = state
  const { hash } = useLocation()
  const set = (patch) => run(updateProfile, patch)
  const stats = bodyStats(profile)
  const plan = activePlan(state.plans)
  const broken = plan ? incompatibleItems(plan, profile).length : 0

  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView()
  }, [hash])

  const restriction = (area, value) => {
    const restrictions = { ...profile.restrictions }
    if (value) restrictions[area] = value
    else delete restrictions[area]
    set({ restrictions })
  }

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="About you" title="My Profile" subtitle="Changes save automatically. Existing plans are never changed without your confirmation." actions={<Link to="/plan/new" className="btn btn-primary"><CalendarDays size={16} /> Generate plan</Link>} />
      {broken > 0 && (
        <Notice title={`${broken} exercise${broken > 1 ? 's' : ''} in your active plan no longer ${broken > 1 ? 'fit' : 'fits'}`} action={<Link to={`/plan/${plan.id}`} className="btn btn-primary btn-sm">Review plan</Link>}>
          Your plan is unchanged until you pick replacements.
        </Notice>
      )}

      <Section title="Body profile">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Sex"><Select value={profile.sex} onChange={(sex) => set({ sex })} options={[{ id: 'male', name: 'Male' }, { id: 'female', name: 'Female' }]} /></Field>
          <Field label="Date of birth" hint={stats.age != null ? `Age ${stats.age}` : null}><input type="date" className="field" value={profile.dob} onChange={(e) => set({ dob: e.target.value })} /></Field>
          <Field label="Preferred training time"><input type="time" className="field" value={profile.preferredTime} onChange={(e) => set({ preferredTime: e.target.value })} /></Field>
          <Field label="Height (cm)"><NumberInput value={profile.heightCm} min={100} max={250} onChange={(heightCm) => set({ heightCm })} /></Field>
          <Field label="Weight (kg)" hint={stats.bmi ? `BMI ${stats.bmi} · ${stats.bmiLabel}` : null}><NumberInput value={profile.weightKg} min={30} max={250} onChange={(weightKg) => set({ weightKg })} /></Field>
          <Field label="Body type"><input className="field" value={profile.bodyType} onChange={(e) => set({ bodyType: e.target.value })} /></Field>
          <Field label="Daily activity" className="sm:col-span-2"><Select value={profile.activity} onChange={(activity) => set({ activity })} options={['Mostly sedentary outside the gym', 'Lightly active', 'Moderately active', 'Very active'].map(text)} /></Field>
          <Field label="Workout preference"><input className="field" value={profile.preference} onChange={(e) => set({ preference: e.target.value })} /></Field>
        </div>
      </Section>

      <Section title="Training preferences">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Primary goal"><Select value={profile.goal} onChange={(goal) => set({ goal })} options={GOALS} /></Field>
          <Field label="Experience"><Select value={profile.experience} onChange={(experience) => set({ experience })} options={EXPERIENCE} /></Field>
          <Field label="Preferred split"><Select value={profile.split} onChange={(split) => set({ split })} options={SPLITS} /></Field>
        </div>
        <div><p className="label">Training days per week</p><Chips label="Days per week" options={[2, 3, 4, 5, 6].map((d) => ({ id: d, name: String(d) }))} value={profile.daysPerWeek} onChange={(daysPerWeek) => set({ daysPerWeek, weekdays: DEFAULT_WEEKDAYS[daysPerWeek] })} /></div>
        <div><p className="label">Preferred weekdays</p><Chips multiple label="Preferred weekdays" options={WEEKDAYS.map((w, i) => ({ id: i, name: w.slice(0, 3) }))} value={profile.weekdays} onChange={(w) => w.length <= 6 && set({ weekdays: [...w].sort((a, b) => a - b), daysPerWeek: clamp(w.length, 2, 6) })} /></div>
        <div><p className="label">Session length</p><Chips label="Session length" options={DURATIONS.map((d) => ({ id: d, name: `${d} min` }))} value={profile.duration} onChange={(duration) => set({ duration })} /></div>
        <div><p className="label">Priority muscle groups</p><Chips multiple label="Priority muscle groups" options={TARGET_AREAS} value={profile.targets} onChange={(targets) => set({ targets })} /></div>
      </Section>

      <Section id="equipment" title="Equipment" hint="Recommendations and replacements only use what you tick here.">
        <div><p className="label">Where you train</p><Chips label="Training location" options={[{ id: 'home', name: 'Home training' }, { id: 'gym', name: 'Gym access' }]} value={profile.location} onChange={(location) => set({ location })} /></div>
        <EquipmentPicker value={profile.equipment} onChange={(equipment, location) => set(location ? { equipment, location } : { equipment })} />
      </Section>

      <Section title="Injuries and restrictions" hint="“Avoid” removes exercises that load the area. “Caution” keeps them but ranks them lower and flags them.">
        <div className="grid gap-2 sm:grid-cols-2">
          {BODY_AREAS.map((a) => (
            <div key={a.id} className="flex items-center justify-between gap-3 rounded-xl bg-raised/50 px-3 py-2">
              <span className="text-sm font-medium">{a.name}</span>
              <select className="field !w-32 !py-1.5" aria-label={`${a.name} restriction`} value={profile.restrictions[a.id] ?? ''} onChange={(e) => restriction(a.id, e.target.value)}>
                <option value="">No issue</option>
                <option value="caution">Caution</option>
                <option value="avoid">Avoid</option>
              </select>
            </div>
          ))}
        </div>
        <Field label="Medical restrictions, injuries and notes">
          <textarea className="field min-h-24" value={profile.medicalNotes} onChange={(e) => set({ medicalNotes: e.target.value })} placeholder="e.g. Doctor's advice, medication, past injuries" />
        </Field>
        <p className="text-xs text-muted">Free-text notes are for your reference; the planner acts on the area settings above.</p>
      </Section>

      <Section title="Health markers" hint="Used to tailor the guidance below. Update after each blood test.">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {MARKERS.map((m) => {
            const value = profile.markers[m.id]
            const rating = value ? m.rate(value) : null
            return (
              <div key={m.id} className="rounded-xl bg-raised/50 p-3">
                <Field label={`${m.name} (${m.unit})`}><NumberInput value={value} allowEmpty min={0} max={5000} onChange={(v) => set({ markers: { ...profile.markers, [m.id]: v } })} /></Field>
                {rating && <div className="mt-2"><Badge tone={rating.tone}>{rating.status}</Badge></div>}
                <p className="mt-2 text-xs text-muted">{m.note}</p>
              </div>
            )
          })}
        </div>
        <div>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold"><HeartPulse size={16} className="text-accent-text" /> Nutrition and lifestyle guidance</h3>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">{nutritionTips(profile).map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
        <Notice title="Health disclaimer">{DISCLAIMER}</Notice>
      </Section>
    </div>
  )
}
