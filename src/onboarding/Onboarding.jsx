import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { useAccount } from '../account/account'
import { EquipmentPicker } from '../components/EquipmentPicker'
import { LanguageSwitch } from '../components/LanguageSwitch'
import { Logo } from '../components/Logo'
import { Chips, Field, Notice, NumberInput, Select } from '../components/ui'
import { BODY_AREAS } from '../engine/availability'
import { DISCLAIMER } from '../engine/health'
import { DEFAULT_WEEKDAYS, DURATIONS, EXPERIENCE, GOALS } from '../engine/planGenerator'
import { useT } from '../i18n/i18n'
import { ageFrom } from '../lib/utils'
import { completeOnboarding } from '../store/actions'
import { useStore } from '../store/store'

const between = (value, min, max) => Number.isFinite(value) && value >= min && value <= max

export default function Onboarding() {
  const { state, run } = useStore()
  const t = useT()
  const account = useAccount()
  const [profile, setProfile] = useState(() => ({ ...state.profile, name: state.profile.name || account?.user.firstName || '' }))
  const [tried, setTried] = useState(false)
  const set = (patch) => setProfile((p) => ({ ...p, ...patch }))
  const named = (list) => list.map((o) => ({ ...o, name: t(o.name) }))

  const errors = {
    dob: between(ageFrom(profile.dob), 12, 100) ? null : t('Enter your date of birth.'),
    heightCm: between(profile.heightCm, 100, 250) ? null : t('Enter your height in cm.'),
    weightKg: between(profile.weightKg, 30, 250) ? null : t('Enter your weight in kg.'),
  }
  const invalid = Object.values(errors).some(Boolean)
  const error = (key) => tried && errors[key] && <span className="mt-1 block text-xs text-rose-500">{errors[key]}</span>

  const submit = (e) => {
    e.preventDefault()
    setTried(true)
    if (!invalid) run(completeOnboarding, profile)
  }

  const sore = Object.keys(profile.restrictions)
  const setSore = (areas) => set({ restrictions: Object.fromEntries(areas.map((a) => [a, profile.restrictions[a] ?? 'caution'])) })

  return (
    <form className="mx-auto max-w-2xl space-y-4 px-4 py-5 sm:px-6" onSubmit={submit} noValidate>
      <div className="flex items-center justify-between">
        <Logo />
        <LanguageSwitch />
      </div>
      <header>
        <h1 className="text-2xl font-bold tracking-tight">{t('Tell us about you')}</h1>
        <p className="mt-1 text-sm text-muted">{t('Your plan is built from these details. You can change them later in My Profile.')}</p>
      </header>

      <section className="card grid gap-3 sm:grid-cols-2">
        <Field label={t('Your name')} className="sm:col-span-2"><input className="field" autoComplete="given-name" maxLength={40} value={profile.name} onChange={(e) => set({ name: e.target.value })} /></Field>
        <Field label={t('Sex')}><Select value={profile.sex} onChange={(sex) => set({ sex })} options={[{ id: 'male', name: t('Male') }, { id: 'female', name: t('Female') }]} /></Field>
        <div>
          <Field label={t('Date of birth')}><input type="date" className="field" required value={profile.dob} onChange={(e) => set({ dob: e.target.value })} /></Field>
          {error('dob')}
        </div>
        <div>
          <Field label={t('Height (cm)')}><NumberInput value={profile.heightCm} allowEmpty min={100} max={250} onChange={(heightCm) => set({ heightCm })} /></Field>
          {error('heightCm')}
        </div>
        <div>
          <Field label={t('Weight (kg)')}><NumberInput value={profile.weightKg} allowEmpty min={30} max={250} onChange={(weightKg) => set({ weightKg })} /></Field>
          {error('weightKg')}
        </div>
        <Field label={t('Primary goal')}><Select value={profile.goal} onChange={(goal) => set({ goal })} options={named(GOALS)} /></Field>
        <Field label={t('Experience')}><Select value={profile.experience} onChange={(experience) => set({ experience })} options={named(EXPERIENCE)} /></Field>
      </section>

      <section className="card space-y-4">
        <div><p className="label">{t('Training days per week')}</p><Chips label={t('Days per week')} options={[2, 3, 4, 5, 6].map((d) => ({ id: d, name: String(d) }))} value={profile.daysPerWeek} onChange={(daysPerWeek) => set({ daysPerWeek, weekdays: DEFAULT_WEEKDAYS[daysPerWeek] })} /></div>
        <div><p className="label">{t('Session length')}</p><Chips label={t('Session length')} options={DURATIONS.map((d) => ({ id: d, name: `${d} ${t('min')}` }))} value={profile.duration} onChange={(duration) => set({ duration })} /></div>
        <div><p className="label">{t('Where you train')}</p><Chips label={t('Training location')} options={[{ id: 'home', name: t('Home training') }, { id: 'gym', name: t('Gym access') }]} value={profile.location} onChange={(location) => set({ location })} /></div>
        <EquipmentPicker value={profile.equipment} onChange={(equipment, location) => set(location ? { equipment, location } : { equipment })} />
      </section>

      <section className="card space-y-3">
        <div><p className="label">{t('Sore or injured areas (optional)')}</p><Chips multiple label={t('Sore or injured areas (optional)')} options={named(BODY_AREAS)} value={sore} onChange={setSore} /></div>
        <Field label={t('Medical restrictions, injuries and notes')}>
          <textarea className="field min-h-20" value={profile.medicalNotes} onChange={(e) => set({ medicalNotes: e.target.value })} />
        </Field>
      </section>

      <Notice title={t('Health disclaimer')}>{t(DISCLAIMER)}</Notice>
      {tried && invalid && <Notice tone="bad">{t('Please fill in the highlighted details.')}</Notice>}
      <button type="submit" className="btn btn-primary w-full !py-3">{t('Continue')} <ArrowRight size={17} /></button>
    </form>
  )
}
