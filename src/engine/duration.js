import { getExercise } from '../data/exercises'

const SECONDS_PER_REP = 3.5
const TRANSITION = 75

export const warmupMinutes = (sessionMinutes) => (sessionMinutes <= 30 ? 5 : 8)

export function itemSeconds(item) {
  const ex = getExercise(item.exerciseId)
  const sides = ex.unilateral ? 2 : 1
  const work = (ex.unit === 'sec' ? item.repMax : item.repMax * SECONDS_PER_REP) * sides
  return item.sets * work + Math.max(0, item.sets - 1) * item.rest + TRANSITION
}

/** Estimated minutes including the warm-up. */
export function estimateMinutes(items, sessionMinutes = 60) {
  if (!items.length) return 0
  return Math.round(warmupMinutes(sessionMinutes) + items.reduce((t, i) => t + itemSeconds(i), 0) / 60)
}
