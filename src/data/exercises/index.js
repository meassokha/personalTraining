import { backArms } from './backArms'
import { chestShoulders } from './chestShoulders'
import { legsCore } from './legsCore'

/** Central exercise catalogue. Swap this module for a remote source to move to a backend. */
export const EXERCISES = [...chestShoulders, ...backArms, ...legsCore]

export const EXERCISE_MAP = Object.fromEntries(EXERCISES.map((e) => [e.id, e]))

export const getExercise = (id) => EXERCISE_MAP[id]

export { PATTERNS } from './patterns'
