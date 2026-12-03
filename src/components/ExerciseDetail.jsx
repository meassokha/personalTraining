import { AlertTriangle, Lightbulb, ShieldCheck, Wind } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PATTERNS } from '../data/exercises'
import { missingEquipment, restrictionStatus } from '../engine/availability'
import { findAlternatives } from '../engine/substitution'
import { prescribe } from '../engine/planGenerator'
import { useStore } from '../store/store'
import { ExerciseDemo } from '../visuals/ExerciseDemo'
import { MuscleMap } from '../visuals/MuscleMap'
import { EquipmentBadges, repLabel, Thumb } from './ExerciseBits'
import { Badge, Notice } from './ui'

const Section = ({ title, icon: Icon, children }) => (
  <section className="card">
    <h3 className="h2 mb-3 flex items-center gap-2">{Icon && <Icon size={17} className="text-accent-text" />}{title}</h3>
    {children}
  </section>
)

const List = ({ items }) => (
  <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted marker:text-accent-text">
    {items.map((i) => <li key={i}>{i}</li>)}
  </ul>
)

/** Full coaching view of an exercise. `item` supplies plan-specific targets when available. */
export function ExerciseDetail({ exercise, item, compact = false, showAlternatives = true }) {
  const { state } = useStore()
  const { profile } = state
  const rx = item ?? prescribe(exercise, profile, exercise.mechanic === 'compound' ? 'main' : 'accessory')
  const missing = missingEquipment(exercise, profile.equipment)
  const restriction = restrictionStatus(exercise, profile.restrictions)
  const alternatives = showAlternatives ? findAlternatives(exercise.id, { equipment: profile.equipment, restrictions: profile.restrictions, experience: profile.experience }).slice(0, 4) : []

  const params = [
    ['Sets', rx.sets],
    ['Target', repLabel(exercise, rx.repMin, rx.repMax)],
    ['Rest', `${rx.rest} s`],
    ['Effort', `RIR ${rx.rir}`],
    ['Tempo', exercise.tempo ?? 'Hold'],
  ]

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">{exercise.description}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="accent">{PATTERNS[exercise.pattern].name}</Badge>
        <Badge>{exercise.mechanic === 'compound' ? 'Compound' : 'Isolation'}</Badge>
        <EquipmentBadges exercise={exercise} />
      </div>
      {missing.length > 0 && <Notice title="Not available with your equipment">Needs: {missing.join(', ')}.</Notice>}
      {restriction !== 'ok' && (
        <Notice tone={restriction === 'avoid' ? 'bad' : 'warn'} title={restriction === 'avoid' ? 'Conflicts with a restriction you recorded' : 'Use caution'}>
          This movement loads an area you listed as limited.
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
      <p className="text-xs text-muted">RIR = reps in reserve: finish each set feeling you could have done about {rx.rir} more with good form. Tempo reads lower – pause – lift, in seconds.</p>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="How to do it">
          <ol className="space-y-3 text-sm">
            {[['Starting position', exercise.instructions.start], ['Movement', exercise.instructions.movement], ['Range of motion', exercise.instructions.range], ['Posture', exercise.instructions.posture]].map(([title, text], i) => (
              <li key={title} className="flex gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-accent-ink">{i + 1}</span>
                <span><b className="block">{title}</b><span className="text-muted">{text}</span></span>
              </li>
            ))}
          </ol>
        </Section>
        <Section title="Muscle activation">
          <MuscleMap primary={exercise.primary} secondary={exercise.secondary} stabilizers={exercise.stabilizers} />
        </Section>
        <Section title="Breathing" icon={Wind}><p className="text-sm text-muted">{exercise.breathing}</p></Section>
        <Section title="Beginner tip" icon={Lightbulb}><p className="text-sm text-muted">{exercise.tip}</p></Section>
        <Section title="Common mistakes" icon={AlertTriangle}><List items={exercise.mistakes} /></Section>
        <Section title="Safety" icon={ShieldCheck}><List items={exercise.safety} /></Section>
      </div>

      {alternatives.length > 0 && (
        <Section title="Alternatives you can do">
          <div className="grid gap-2 sm:grid-cols-2">
            {alternatives.map((a) => (
              <Link key={a.exercise.id} to={`/exercises/${a.exercise.id}`} className="flex items-center gap-3 rounded-xl bg-raised p-2 hover:brightness-110">
                <Thumb exercise={a.exercise} className="size-14" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{a.exercise.name}</span>
                  <span className="text-xs text-muted">{a.similarity}% similar</span>
                </span>
              </Link>
            ))}
          </div>
        </Section>
      )}
      <p className="text-xs text-muted">Demonstrations use a simplified 3D figure to show positions, direction and which muscles work. They are a guide, not a substitute for coaching.</p>
    </div>
  )
}
