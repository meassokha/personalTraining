/**
 * Muscle focus for a single training day. The user picks up to three areas and the planner
 * builds a day around them, so a push day can become "Chest & Triceps".
 */
import { getExercise } from '../data/exercises'

const s = (patterns, role) => ({ patterns: patterns.split(' '), role })

export const MAX_FOCUS = 3

/** `muscles` is used to read the current focus back from a day's exercises. */
export const FOCUS_AREAS = [
  {
    id: 'chest', name: 'Chest', muscles: ['pecMajor', 'pecMinor'],
    slots: [s('horizontalPush', 'main'), s('inclinePush horizontalPush', 'secondary'), s('chestFly', 'accessory'), s('inclinePush', 'accessory'), s('chestFly horizontalPush', 'accessory')],
  },
  {
    id: 'back', name: 'Back', muscles: ['lats', 'traps', 'rhomboids', 'erectors'],
    slots: [s('verticalPull pullover', 'main'), s('horizontalPull', 'main'), s('horizontalPull', 'secondary'), s('rearDelt', 'accessory'), s('shrug backExtension', 'accessory')],
  },
  {
    id: 'shoulders', name: 'Shoulders', muscles: ['antDelt', 'latDelt', 'postDelt'],
    slots: [s('verticalPush', 'main'), s('lateralRaise', 'accessory'), s('rearDelt', 'accessory'), s('lateralRaise frontRaise', 'accessory'), s('verticalPush', 'secondary')],
  },
  {
    id: 'biceps', name: 'Biceps', muscles: ['biceps', 'brachialis'],
    slots: [s('elbowFlexion', 'accessory'), s('elbowFlexion', 'accessory'), s('elbowFlexion', 'accessory'), s('elbowFlexion', 'accessory')],
  },
  {
    id: 'triceps', name: 'Triceps', muscles: ['triceps'],
    slots: [s('elbowExtension', 'accessory'), s('elbowExtension', 'accessory'), s('elbowExtension', 'accessory'), s('elbowExtension', 'accessory')],
  },
  {
    id: 'quads', name: 'Quadriceps', muscles: ['quads'],
    slots: [s('squat lunge', 'main'), s('lunge squat', 'secondary'), s('kneeExtension', 'accessory'), s('squat lunge', 'accessory')],
  },
  {
    id: 'posterior', name: 'Glutes & Hamstrings', muscles: ['gluteMax', 'hams', 'gluteMed'],
    slots: [s('hinge hipExtension', 'main'), s('hipExtension kneeFlexion', 'secondary'), s('kneeFlexion', 'accessory'), s('hipAbduction hipExtension', 'accessory')],
  },
  {
    id: 'calves', name: 'Calves', muscles: ['gastroc', 'soleus'],
    slots: [s('calfRaise', 'accessory'), s('calfRaise', 'accessory'), s('calfRaise', 'accessory')],
  },
  {
    id: 'core', name: 'Core', muscles: ['abs', 'obliques', 'tva'],
    slots: [s('coreStability', 'core'), s('coreRotation', 'core'), s('coreFlexion', 'core')],
  },
]

const area = (id) => FOCUS_AREAS.find((a) => a.id === id)

/** Day blueprint for the chosen areas. Each area gets its priority slot before any gets a second. */
export function focusBlueprint(ids) {
  const chosen = ids.map(area).filter(Boolean)
  const slots = []
  for (let round = 0; round < 5; round += 1) chosen.forEach((a) => a.slots[round] && slots.push(a.slots[round]))
  return { key: 'custom', name: chosen.map((a) => a.name).join(' & '), groups: [], slots: slots.slice(0, 7), extras: [] }
}

/** The areas a day mostly trains right now, strongest first. */
export function currentFocus(items) {
  const score = new Map()
  items.forEach((item) => {
    getExercise(item.exerciseId).primary.forEach((muscle, i) => {
      FOCUS_AREAS.forEach((a) => {
        if (a.muscles.includes(muscle)) score.set(a.id, (score.get(a.id) ?? 0) + item.sets * (i === 0 ? 1 : 0.5))
      })
    })
  })
  const ranked = [...score.entries()].sort((a, b) => b[1] - a[1])
  if (!ranked.length) return []
  return ranked.filter(([, value]) => value >= ranked[0][1] * 0.45).slice(0, MAX_FOCUS).map(([id]) => id)
}

export const focusOf = (day) => (day.focus?.length ? day.focus : currentFocus(day.items))
