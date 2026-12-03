/**
 * Exercise substitution engine. Ranks replacements on biomechanics, not names:
 * primary muscles > movement pattern > training purpose > (equipment is a hard filter) > difficulty.
 * Pure and dependency-free so an AI recommender can replace or re-rank it later.
 */
import { EXERCISES, getExercise } from '../data/exercises'
import { PATTERNS } from '../data/exercises/patterns'
import { muscleShort } from '../data/muscles'
import { isUsable, maxDifficulty, requirementLabels, restrictionStatus } from './availability'

const WEIGHTS = { primary: 38, pattern: 30, purpose: 12, secondary: 7, stabilizer: 3, difficulty: 7, load: 3 }

/** Biomechanical closeness between different patterns, 0..1. */
const RELATED = {
  'horizontalPush|inclinePush': 0.75,
  'chestFly|horizontalPush': 0.45,
  'chestFly|inclinePush': 0.4,
  'inclinePush|verticalPush': 0.45,
  'horizontalPush|verticalPush': 0.3,
  'horizontalPush|elbowExtension': 0.2,
  'frontRaise|verticalPush': 0.35,
  'lateralRaise|verticalPush': 0.3,
  'frontRaise|lateralRaise': 0.5,
  'horizontalPull|verticalPull': 0.55,
  'pullover|verticalPull': 0.6,
  'horizontalPull|pullover': 0.35,
  'horizontalPull|rearDelt': 0.4,
  'horizontalPull|shrug': 0.2,
  'lunge|squat': 0.75,
  'kneeExtension|squat': 0.35,
  'kneeExtension|lunge': 0.3,
  'hinge|hipExtension': 0.6,
  'hinge|kneeFlexion': 0.4,
  'backExtension|hinge': 0.45,
  'backExtension|hipExtension': 0.35,
  'hipExtension|lunge': 0.3,
  'hipExtension|squat': 0.3,
  'hipExtension|kneeFlexion': 0.3,
  'hipAbduction|lunge': 0.2,
  'coreRotation|coreStability': 0.55,
  'coreFlexion|coreStability': 0.45,
  'coreFlexion|coreRotation': 0.4,
  'carry|coreStability': 0.3,
  'carry|shrug': 0.4,
  'carry|wrist': 0.35,
}

export const patternCloseness = (a, b) => (a === b ? 1 : (RELATED[a + '|' + b] ?? RELATED[b + '|' + a] ?? 0))

const overlap = (a, b) => {
  if (!a.length && !b.length) return 1
  const setB = new Set(b)
  const shared = a.filter((x) => setB.has(x)).length
  return shared / new Set([...a, ...b]).size
}

function primaryMatch(original, candidate) {
  const direct = original.primary.filter((m) => candidate.primary.includes(m))
  const indirect = original.primary.filter((m) => !candidate.primary.includes(m) && candidate.secondary.includes(m))
  const coverage = (direct.length + indirect.length * 0.3) / original.primary.length
  const focus = direct.length / candidate.primary.length
  return { direct, score: coverage * 0.8 + focus * 0.2 }
}

export function scoreSimilarity(original, candidate) {
  const primary = primaryMatch(original, candidate)
  const closeness = patternCloseness(original.pattern, candidate.pattern)
  const difficultyGap = Math.abs(original.difficulty - candidate.difficulty)
  const points = {
    primary: primary.score * WEIGHTS.primary,
    pattern: closeness * WEIGHTS.pattern,
    purpose: (original.mechanic === candidate.mechanic ? 1 : 0.2) * WEIGHTS.purpose,
    secondary: overlap(original.secondary, candidate.secondary) * WEIGHTS.secondary,
    stabilizer: overlap(original.stabilizers, candidate.stabilizers) * WEIGHTS.stabilizer,
    difficulty: Math.max(0, 1 - difficultyGap * 0.5) * WEIGHTS.difficulty,
    load: (original.loadType === candidate.loadType ? 1 : original.loadType !== 'bodyweight' && candidate.loadType !== 'bodyweight' ? 0.5 : 0) * WEIGHTS.load,
  }
  const score = Object.values(points).reduce((a, b) => a + b, 0)
  return { score: Math.round(score), sharedPrimary: primary.direct, closeness, difficultyGap }
}

function explain(original, candidate, detail) {
  const reasons = []
  reasons.push(`Targets the same primary muscle${detail.sharedPrimary.length > 1 ? 's' : ''}: ${detail.sharedPrimary.map(muscleShort).join(', ')}.`)
  if (detail.closeness === 1) reasons.push(`Same movement pattern (${PATTERNS[candidate.pattern].name.toLowerCase()}).`)
  else if (detail.closeness >= 0.5) reasons.push(`Closely related movement (${PATTERNS[candidate.pattern].name.toLowerCase()}).`)
  else reasons.push(`Different movement (${PATTERNS[candidate.pattern].name.toLowerCase()}), so it is a looser match.`)
  reasons.push(
    original.mechanic === candidate.mechanic
      ? `Same training role: ${candidate.mechanic} exercise.`
      : `${candidate.mechanic === 'compound' ? 'Compound' : 'Isolation'} rather than ${original.mechanic}, so the stimulus differs somewhat.`,
  )
  reasons.push(candidate.equipment.length ? `Works with your equipment: ${requirementLabels(candidate).join(', ')}.` : 'Needs no equipment.')
  if (detail.difficultyGap === 0) reasons.push('Similar difficulty.')
  else reasons.push(candidate.difficulty > original.difficulty ? 'Harder than the original.' : 'Easier than the original.')
  return reasons
}

/**
 * @returns ranked alternatives usable with the given equipment and restrictions.
 * Exercises sharing no primary muscle are never offered.
 */
export function findAlternatives(originalId, { equipment, restrictions = {}, experience = 'advanced', excludeIds = [] }) {
  const original = getExercise(originalId)
  if (!original) return []
  const excluded = new Set([originalId, ...excludeIds])
  const cap = Math.max(maxDifficulty(experience), original.difficulty)
  return EXERCISES
    .filter((c) => !excluded.has(c.id) && c.difficulty <= cap && isUsable(c, { equipment, restrictions }))
    .map((c) => {
      const detail = scoreSimilarity(original, c)
      const caution = restrictionStatus(c, restrictions) === 'caution'
      return {
        exercise: c,
        similarity: detail.score,
        rank: detail.score - (caution ? 8 : 0) + c.staple * 0.2,
        sharedPrimary: detail.sharedPrimary,
        caution,
        reasons: explain(original, c, detail),
      }
    })
    .filter((r) => r.sharedPrimary.length > 0)
    .sort((a, b) => b.rank - a.rank)
}

/**
 * Moves a plan item to a new exercise, keeping the training intent (sets, rest, effort).
 * Rep targets are kept when comparable, otherwise taken from the new exercise.
 */
export function substituteItem(item, newExerciseId) {
  const from = getExercise(item.exerciseId)
  const to = getExercise(newExerciseId)
  const comparable = from && from.unit === to.unit && (from.loadType === 'bodyweight') === (to.loadType === 'bodyweight')
  const lightBand = to.loadType === 'band' && from?.loadType !== 'band'
  const keepReps = comparable && !lightBand
  return {
    ...item,
    exerciseId: newExerciseId,
    repMin: keepReps ? item.repMin : to.repRange[0],
    repMax: keepReps ? item.repMax : to.repRange[1],
    targetWeight: null,
  }
}
