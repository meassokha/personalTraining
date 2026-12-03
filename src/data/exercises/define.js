import { PATTERNS } from './patterns'

const LEVELS = { 1: 'Beginner', 2: 'Intermediate', 3: 'Advanced' }

const DEFAULTS_BY_MECHANIC = {
  compound: { sets: 3, reps: [8, 12], rest: 90, tempo: '2-0-1' },
  isolation: { sets: 2, reps: [10, 15], rest: 60, tempo: '2-1-1' },
}

/**
 * Builds a full exercise record from a compact definition.
 * `eq` is a list of requirements; a nested array means "any one of these".
 */
export function define(d) {
  const pattern = PATTERNS[d.pattern]
  if (!pattern) throw new Error(`Unknown pattern ${d.pattern} on ${d.id}`)
  const mechanic = d.mech ?? 'compound'
  const base = DEFAULTS_BY_MECHANIC[mechanic]
  return {
    id: d.id,
    name: d.name,
    description: d.desc,
    category: d.category ?? pattern.category,
    pattern: d.pattern,
    mechanic,
    primary: d.p,
    secondary: d.s ?? [],
    stabilizers: d.st ?? [],
    equipment: d.eq ?? [],
    loadType: d.load ?? 'bodyweight',
    difficulty: d.lvl ?? 1,
    difficultyLabel: LEVELS[d.lvl ?? 1],
    instructions: {
      start: d.setup,
      movement: d.move,
      range: d.range ?? pattern.range,
      posture: d.posture ?? pattern.posture,
    },
    breathing: d.breath ?? pattern.breathing,
    mistakes: d.mistakes,
    safety: [...(d.safety ?? []), ...pattern.safety],
    tip: d.tip,
    sets: d.sets ?? base.sets,
    repRange: d.reps ?? base.reps,
    rest: d.rest ?? base.rest,
    tempo: d.tempo ?? (d.unit === 'sec' ? null : base.tempo),
    unit: d.unit ?? 'reps',
    unilateral: Boolean(d.uni),
    stress: d.stress ?? [],
    startKg: d.kg ?? null,
    /** Animation reference: a motion preset plus the prop drawn in the 3D viewer. */
    media: { motion: d.motion, prop: d.prop ?? 'none' },
    tags: [pattern.family, mechanic, ...(d.tags ?? [])],
    /** Preference weight used by the plan generator (higher = more of a staple). */
    staple: d.staple ?? 5,
  }
}
