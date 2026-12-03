import { equipmentName } from '../data/equipment'

/** Requirements the owned equipment does not satisfy, as readable strings. */
export function missingEquipment(exercise, owned) {
  const have = new Set(owned)
  return exercise.equipment
    .filter((req) => !(Array.isArray(req) ? req.some((r) => have.has(r)) : have.has(req)))
    .map((req) => (Array.isArray(req) ? req.map(equipmentName).join(' or ') : equipmentName(req)))
}

export const hasEquipment = (exercise, owned) => missingEquipment(exercise, owned).length === 0

export const requirementLabels = (exercise) =>
  exercise.equipment.length === 0
    ? ['No equipment']
    : exercise.equipment.map((req) => (Array.isArray(req) ? req.map(equipmentName).join(' / ') : equipmentName(req)))

export const BODY_AREAS = [
  { id: 'neck', name: 'Neck' },
  { id: 'shoulder', name: 'Shoulders' },
  { id: 'elbow', name: 'Elbows' },
  { id: 'wrist', name: 'Wrists' },
  { id: 'lowerBack', name: 'Lower back' },
  { id: 'hip', name: 'Hips' },
  { id: 'knee', name: 'Knees' },
  { id: 'ankle', name: 'Ankles' },
]

/** 'avoid' | 'caution' | 'ok' given the user's recorded injuries ({ [area]: 'avoid' | 'caution' }). */
export function restrictionStatus(exercise, restrictions = {}) {
  let status = 'ok'
  for (const area of exercise.stress) {
    if (restrictions[area] === 'avoid') return 'avoid'
    if (restrictions[area] === 'caution') status = 'caution'
  }
  return status
}

export const isUsable = (exercise, { equipment, restrictions }) =>
  hasEquipment(exercise, equipment) && restrictionStatus(exercise, restrictions) !== 'avoid'

export const maxDifficulty = (experience) => ({ beginner: 1, intermediate: 2, advanced: 3 })[experience] ?? 1
