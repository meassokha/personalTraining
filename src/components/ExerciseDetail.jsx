import { AlertTriangle, Lightbulb, ShieldCheck, Wind } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PATTERNS } from '../data/exercises'
import { missingEquipment, restrictionStatus } from '../engine/availability'
import { findAlternatives } from '../engine/substitution'
import { prescribe } from '../engine/planGenerator'
import { useT } from '../i18n/i18n'
import { useStore } from '../store/store'
import { ExerciseDemo } from '../visuals/ExerciseDemo'
import { MuscleMap } from '../visuals/MuscleMap'
import { EquipmentBadges, equipmentText, repLabel, Thumb } from './ExerciseBits'
import { Badge, Notice } from './ui'

const Section = ({ title, icon: Icon, children }) => (
  <section className="card">
    <h3 className="h2 mb-3 flex items-center gap-2">{Icon && <Icon size={17} className="text-accent-text" />}{title}</h3>
    {children}
  </section>
)

function List({ items }) {
  const t = useT()
  return (
    <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted marker:text-accent-text">
      {items.map((i) => <li key={i}>{t(i)}</li>)}
    </ul>
  )
}

/** Full coaching view of an exercise. `item` supplies plan-specific targets when available. */
export function ExerciseDetail({ exercise, item, compact = false, showAlternatives = true }) {
  const { state } = useStore()
  const t = useT()
  const { profile } = state
  const rx = item ?? prescribe(exercise, profile, exercise.mechanic === 'compound' ? 'main' : 'accessory')
  const missing = missingEquipment(exercise, profile.equipment)
  const restriction = restrictionStatus(exercise, profile.restrictions)
  const alternatives = showAlternatives ? findAlternatives(exercise.id, { equipment: profile.equipment, restrictions: profile.restrictions, experience: profile.experience }).slice(0, 4) : []

  const params = [
    [t('Sets'), rx.sets],
    [t('Target'), repLabel(exercise, rx.repMin, rx.repMax, t)],
    [t('Rest'), `${rx.rest} ${t('s')}`],
    [t('Effort'), `RIR ${rx.rir}`],
    [t('Tempo'), exercise.tempo ?? t('Hold')],
  ]

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">{exercise.description}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="accent">{t(PATTERNS[exercise.pattern].name)}</Badge>
        <Badge>{exercise.mechanic === 'compound' ? t('Compound') : t('Isolation')}</Badge>
        <EquipmentBadges exercise={exercise} />
      </div>
      {missing.length > 0 && <Notice title={t('Not available with your equipment')}>{t('Needs')}: {missing.map((m) => equipmentText(m, t)).join(', ')}.</Notice>}
      {restriction !== 'ok' && (
        <Notice tone={restriction === 'avoid' ? 'bad' : 'warn'} title={restriction === 'avoid' ? t('Conflicts with a restriction you recorded') : t('Use caution')}>
          {t('This movement loads an area you listed as limited.')}
        </Notice>
      )}

      <ExerciseDemo exercise={exercise} compact={compact} />

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {params.map(([label, value]) => (
          <div key={label} className="rounded-xl bg-raised px-2 py-2.5 text-center">
            <p className="text-[11px] text-muted">{label}</p>
            <p className="text-sm font-semibold">{value}</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted">{t('RIR = reps in reserve: finish each set feeling you could have done about {n} more with good form. Tempo reads lower – pause – lift, in seconds.', { n: rx.rir })}</p>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title={t('How to do it')}>
          <ol className="space-y-3 text-sm">
            {[[t('Starting position'), exercise.instructions.start], [t('Movement'), exercise.instructions.movement], [t('Range of motion'), exercise.instructions.range], [t('Posture'), exercise.instructions.posture]].map(([title, text], i) => (
              <li key={title} className="flex gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-accent-ink">{i + 1}</span>
                <span><b className="block">{title}</b><span className="text-muted">{t(text)}</span></span>
              </li>
            ))}
          </ol>
        </Section>
        <Section title={t('Muscle activation')}>
          <MuscleMap primary={exercise.primary} secondary={exercise.secondary} stabilizers={exercise.stabilizers} />
        </Section>
        <Section title={t('Breathing')} icon={Wind}><p className="text-sm text-muted">{t(exercise.breathing)}</p></Section>
        <Section title={t('Beginner tip')} icon={Lightbulb}><p className="text-sm text-muted">{t(exercise.tip)}</p></Section>
        <Section title={t('Common mistakes')} icon={AlertTriangle}><List items={exercise.mistakes} /></Section>
        <Section title={t('Safety')} icon={ShieldCheck}><List items={exercise.safety} /></Section>
      </div>

      {alternatives.length > 0 && (
        <Section title={t('Alternatives you can do')}>
          <div className="grid gap-2 sm:grid-cols-2">
            {alternatives.map((a) => (
              <Link key={a.exercise.id} to={`/exercises/${a.exercise.id}`} className="flex items-center gap-3 rounded-xl bg-raised p-2 hover:brightness-110">
                <Thumb exercise={a.exercise} className="size-14" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{t(a.exercise.name)}</span>
                  <span className="text-xs text-muted">{a.similarity}% {t('similar')}</span>
                </span>
              </Link>
            ))}
          </div>
        </Section>
      )}
      <p className="text-xs text-muted">{t('Demonstrations use a simplified 3D figure to show positions, direction and which muscles work. They are a guide, not a substitute for coaching.')}</p>
    </div>
  )
}
