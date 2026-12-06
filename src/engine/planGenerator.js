/**
 * Rule-based weekly plan generator. Pure: (config, restrictions, seed) -> plan.
 * `generatePlan` is the contract an AI-backed generator would need to satisfy.
 */
import { EXERCISES, getExercise, PATTERNS } from '../data/exercises'
import { MUSCLES, muscleShort, TARGET_AREAS } from '../data/muscles'
import { seededRandom, uid, WEEKDAYS } from '../lib/utils'
import { isUsable, maxDifficulty, restrictionStatus } from './availability'
import { estimateMinutes } from './duration'
import { focusBlueprint } from './focus'
import { GROUP_SLOTS, TARGET_SLOTS, TEMPLATES } from './templates'

export const GOALS = [
  { id: 'metabolic', name: 'Muscle gain + metabolic health' },
  { id: 'hypertrophy', name: 'Muscle hypertrophy' },
  { id: 'strength', name: 'Strength development' },
  { id: 'general', name: 'General fitness' },
  { id: 'fatLoss', name: 'Fat loss' },
]

export const EXPERIENCE = [
  { id: 'beginner', name: 'Beginner' },
  { id: 'intermediate', name: 'Intermediate' },
  { id: 'advanced', name: 'Advanced' },
]

export const SPLITS = [
  { id: 'auto', name: 'Recommended for me' },
  { id: 'fullBody', name: 'Full body' },
  { id: 'upperLower', name: 'Upper / Lower' },
  { id: 'ppl', name: 'Push / Pull / Legs' },
  { id: 'custom', name: 'Custom' },
]

export const DURATIONS = [30, 45, 60, 75, 90]

export const DEFAULT_WEEKDAYS = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] }

const rx = (sets, reps, rest, rir) => ({ sets, reps, rest, rir })
const GOAL_RX = {
  metabolic: { main: rx(3, [8, 12], 90, 2), compound: rx(3, [8, 12], 90, 2), isolation: rx(2, [10, 15], 60, 2) },
  hypertrophy: { main: rx(3, [8, 12], 90, 2), compound: rx(3, [8, 12], 90, 2), isolation: rx(3, [10, 15], 60, 1) },
  strength: { main: rx(4, [4, 6], 150, 2), compound: rx(3, [6, 8], 120, 2), isolation: rx(2, [8, 12], 75, 2) },
  general: { main: rx(3, [8, 12], 90, 3), compound: rx(2, [10, 12], 75, 3), isolation: rx(2, [10, 15], 60, 2) },
  fatLoss: { main: rx(3, [10, 12], 75, 2), compound: rx(3, [10, 12], 75, 2), isolation: rx(2, [12, 15], 45, 2) },
}

/** Weekly direct (primary-muscle) set ceiling per muscle, and per-session set ceiling. */
export const WEEKLY_CAP = { beginner: 12, intermediate: 16, advanced: 20 }
const SESSION_CAP = { beginner: 18, intermediate: 22, advanced: 26 }
const MAX_EXERCISES = 8

export function prescribe(exercise, config, role = 'accessory') {
  const table = GOAL_RX[config.goal] ?? GOAL_RX.metabolic
  const key = exercise.mechanic === 'isolation' ? 'isolation' : role === 'main' ? 'main' : 'compound'
  const base = table[key]
  let { sets, rest, rir } = base
  let [repMin, repMax] = base.reps
  if (config.experience === 'beginner') {
    sets = Math.min(sets, exercise.mechanic === 'isolation' ? 2 : 3)
    rir = Math.max(rir, 2)
    if (config.goal === 'strength' && key === 'main') [repMin, repMax] = [6, 8]
  } else if (config.experience === 'advanced' && role === 'main') {
    sets += 1
  }
  // Timed holds, bodyweight and band work use the exercise's own sensible range.
  if (exercise.unit === 'sec' || exercise.loadType === 'bodyweight' || exercise.loadType === 'band') {
    ;[repMin, repMax] = exercise.repRange
    rest = Math.min(rest, exercise.rest)
  }
  return { sets, repMin, repMax, rest, rir }
}

export const makeItem = (exerciseId, config, role) => ({
  uid: uid(),
  exerciseId,
  ...prescribe(getExercise(exerciseId), config, role),
  targetWeight: null,
})

export function resolveSplit(split, days) {
  if (split !== 'auto') return split
  if (days <= 3) return 'fullBody'
  if (days === 4) return 'upperLower'
  return 'ppl'
}

const cycle = (keys, n) => Array.from({ length: n }, (_, i) => keys[i % keys.length])

function dayBlueprints(config) {
  const n = config.days
  const split = resolveSplit(config.split, n)
  if (split === 'custom') {
    return Array.from({ length: n }, (_, i) => {
      const groups = config.customDays?.[i]?.length ? config.customDays[i] : ['legs', 'chest', 'back']
      // Interleave groups so every chosen group gets its priority slot before any gets a second.
      const slots = []
      for (let r = 0; r < 4; r += 1) groups.forEach((g) => GROUP_SLOTS[g]?.[r] && slots.push(GROUP_SLOTS[g][r]))
      const name = groups.map((g) => g[0].toUpperCase() + g.slice(1)).join(' & ')
      return { key: 'custom', groups, name, slots, extras: [] }
    })
  }
  let keys
  if (split === 'fullBody') keys = cycle(['fullA', 'fullB', 'fullC'], n)
  else if (split === 'upperLower') keys = cycle(['upperA', 'lowerA', 'upperB', 'lowerB'], n)
  else if (n === 5 && config.split === 'auto') keys = ['push', 'pull', 'legs', 'upperB', 'lowerB']
  else keys = cycle(['push', 'pull', 'legs'], n)
  return keys.map((key) => ({ key, ...TEMPLATES[key] }))
}

function withTargets(blueprints, targets) {
  const days = blueprints.map((b) => ({ ...b, slots: [...b.slots] }))
  targets.forEach((target, t) => {
    const spec = TARGET_SLOTS[target]
    if (!spec) return
    const eligible = days.filter((d) => spec.days.includes(d.key) || d.groups?.includes(target))
    eligible.slice(t % 2, (t % 2) + 2).forEach((day) => {
      // Priority work goes after the main lifts so it is not the first thing cut for time.
      const at = Math.min(3, day.slots.length)
      day.slots.splice(at, 0, { ...spec.slot, target })
    })
  })
  return days
}

function pickExercise(slot, { config, restrictions, taken, usage, avoid, random }) {
  const profile = { equipment: config.equipment, restrictions }
  const cap = maxDifficulty(config.experience)
  for (const limit of [cap, Math.min(cap + 1, 3)]) {
    const scored = []
    slot.patterns.forEach((pattern, index) => {
      for (const ex of EXERCISES) {
        if (ex.pattern !== pattern || ex.difficulty > limit || taken.has(ex.id) || !isUsable(ex, profile)) continue
        let score = ex.staple - index * 4
        score -= (usage.get(ex.id) ?? 0) * 3.5
        if (restrictionStatus(ex, restrictions) === 'caution') score -= 5
        if (avoid.has(ex.id)) score -= 6
        if (config.goal === 'strength' && slot.role === 'main' && ex.loadType === 'barbell') score += 2
        if (slot.role === 'main' && (ex.loadType === 'bodyweight' || ex.loadType === 'band')) score -= 1.5
        if (config.experience !== 'beginner' && ex.difficulty === 2) score += 1
        score += random() * 2
        scored.push({ ex, score })
      }
    })
    if (scored.length) return scored.sort((a, b) => b.score - a.score)[0].ex
  }
  return null
}

/** A lift's first primary muscle gets full set credit, its other primaries half. */
const setCredit = (index) => (index === 0 ? 1 : 0.5)

const addMuscleSets = (map, item) => {
  getExercise(item.exerciseId).primary.forEach((m, i) => map.set(m, (map.get(m) ?? 0) + item.sets * setCredit(i)))
}

function buildDay(blueprint, ctx) {
  const { config, weekly } = ctx
  const items = []
  const taken = new Set()
  const notes = []
  const limit = config.duration
  const queue = [...blueprint.slots]
  if (limit >= 60) queue.push(...(blueprint.extras ?? []))
  // Short sessions keep a slot for core so it is not always squeezed out.
  const totalSets = () => items.reduce((t, i) => t + i.sets, 0)

  for (const slot of queue) {
    if (items.length >= MAX_EXERCISES) break
    const ex = pickExercise(slot, { ...ctx, taken })
    if (!ex) {
      if (slot.role !== 'accessory') notes.push(`No suitable ${PATTERNS[slot.patterns[0]].name.toLowerCase()} exercise with your equipment and restrictions.`)
      continue
    }
    const item = { ...makeItem(ex.id, config, slot.role), role: slot.role }
    if (slot.target && item.sets < 3 && config.experience !== 'beginner') item.sets += 1

    const room = Math.floor(Math.min(...ex.primary.map((m, i) => (WEEKLY_CAP[config.experience] - (weekly.get(m) ?? 0)) / setCredit(i))))
    item.sets = Math.min(item.sets, Math.max(room, 0), SESSION_CAP[config.experience] - totalSets())
    if (item.sets < 2) continue

    while (estimateMinutes([...items, item], limit) > limit && item.sets > 2) item.sets -= 1
    if (estimateMinutes([...items, item], limit) > limit) continue

    items.push(item)
    taken.add(ex.id)
    ctx.usage.set(ex.id, (ctx.usage.get(ex.id) ?? 0) + 1)
    addMuscleSets(weekly, item)
  }

  const order = { main: 0, secondary: 1, accessory: 2, core: 3 }
  items.sort((a, b) => order[a.role] - order[b.role])
  return { items: items.map(({ role: _role, ...item }) => item), notes }
}

export function dayMuscles(items) {
  const sets = new Map()
  items.forEach((i) => addMuscleSets(sets, i))
  return [...sets.entries()].sort((a, b) => b[1] - a[1]).map(([m]) => m)
}

export function dayFinisher(config, items) {
  if (!['metabolic', 'fatLoss'].includes(config.goal) || !items.length) return null
  const fits = estimateMinutes(items, config.duration) + 10 <= config.duration
  return {
    minutes: 10,
    included: fits,
    text: `10 min brisk walk or easy cycling to support blood sugar and triglycerides${fits ? '' : ' (optional, beyond your session time)'}.`,
  }
}

export function weeklySets(plan) {
  const sets = new Map()
  plan.days.forEach((d) => d.items.forEach((i) => addMuscleSets(sets, i)))
  return sets
}

/** Recovery and balance review of any plan, generated or hand-edited. */
export function reviewPlan(plan) {
  const warnings = []
  const byDay = new Map()
  for (const day of plan.days) {
    const sets = byDay.get(day.weekday) ?? new Map()
    day.items.forEach((i) => addMuscleSets(sets, i))
    byDay.set(day.weekday, sets)
  }
  for (const [weekday, sets] of byDay) {
    const next = byDay.get((weekday + 1) % 7)
    if (!next) continue
    const clash = [...sets.keys()].filter((m) => MUSCLES[m].group !== 'core' && sets.get(m) >= 3 && (next.get(m) ?? 0) >= 3)
    if (clash.length) {
      warnings.push(`Recovery: ${clash.map(muscleShort).join(', ')} trained hard on both ${WEEKDAYS[weekday]} and ${WEEKDAYS[(weekday + 1) % 7]}.`)
    }
  }
  const cap = WEEKLY_CAP[plan.config.experience] ?? 16
  const total = weeklySets(plan)
  const over = [...total.entries()].filter(([, n]) => n > cap)
  if (over.length) warnings.push(`Volume: above ${cap} weekly sets for ${over.map(([m, n]) => `${muscleShort(m)} (${n})`).join(', ')}.`)

  let push = 0
  let pull = 0
  plan.days.forEach((d) =>
    d.items.forEach((i) => {
      const family = PATTERNS[getExercise(i.exerciseId).pattern].family
      if (family === 'push' || family === 'overhead') push += i.sets
      if (family === 'pull') pull += i.sets
    }),
  )
  if (push > pull * 1.6 + 2) warnings.push(`Balance: ${push} pushing sets vs ${pull} pulling sets. Consider adding a row or pull.`)
  if (plan.days.some((d) => estimateMinutes(d.items, plan.config.duration) > plan.config.duration)) {
    warnings.push(`Time: at least one day is estimated to run longer than ${plan.config.duration} minutes.`)
  }
  if (plan.days.length > 6) warnings.push('Rest: keep at least one full rest day each week.')
  return warnings
}

export function generatePlan(config, { restrictions = {}, seed = 1, name } = {}) {
  const blueprints = withTargets(dayBlueprints(config), config.targets ?? [])
  const weekdays = config.weekdays?.length === config.days ? [...config.weekdays].sort((a, b) => a - b) : DEFAULT_WEEKDAYS[config.days]
  const random = seededRandom(seed)
  const usage = new Map()
  const notes = new Set()

  // Share each muscle's weekly allowance across days so early days cannot consume it all.
  const weekly = new Map()
  const days = blueprints.map((blueprint, i) => {
    const built = buildDay(blueprint, { config, restrictions, usage, weekly, avoid: new Set(), random })
    built.notes.forEach((n) => notes.add(n))
    return {
      id: uid(),
      weekday: weekdays[i],
      template: blueprint.key,
      groups: blueprint.groups,
      name: blueprint.name,
      items: built.items,
      finisher: dayFinisher(config, built.items),
    }
  })

  const split = resolveSplit(config.split, config.days)
  if (split === 'fullBody' && config.days > 3) notes.add('Full-body training on 4+ days leaves little recovery. Upper / Lower is usually a better fit.')
  if (config.experience === 'beginner' && config.days > 4) notes.add('3–4 days is usually plenty for a beginner. Watch your recovery.')
  for (const target of config.targets ?? []) {
    const area = TARGET_AREAS.find((a) => a.id === target)
    if (area && !days.some((d) => d.items.some((i) => getExercise(i.exerciseId).primary.some((m) => area.muscles.includes(m))))) {
      notes.add(`Could not fit priority area "${area.name}" with this split, time and equipment.`)
    }
  }

  const goal = GOALS.find((g) => g.id === config.goal)
  const now = new Date().toISOString()
  return {
    id: uid(),
    name: name || `${goal?.name ?? 'Training'} · ${config.days} days`,
    status: 'paused',
    createdAt: now,
    updatedAt: now,
    config: { ...config, equipment: [...config.equipment] },
    days,
    notes: [...notes],
  }
}

/** What the other days already use, so a rebuilt day balances the week. */
function otherDays(plan, dayId) {
  const others = plan.days.filter((d) => d.id !== dayId)
  const usage = new Map()
  others.forEach((d) => d.items.forEach((i) => usage.set(i.exerciseId, (usage.get(i.exerciseId) ?? 0) + 1)))
  return { weekly: weeklySets({ days: others }), usage }
}

/** Proposes a version of one day built around the chosen muscle areas. The caller decides whether to apply it. */
export function focusDay(plan, dayId, areas, { equipment, restrictions = {}, seed = Date.now() }) {
  const day = plan.days.find((d) => d.id === dayId)
  const config = { ...plan.config, equipment }
  const blueprint = focusBlueprint(areas)
  const built = buildDay(blueprint, { config, restrictions, ...otherDays(plan, dayId), avoid: new Set(day.items.map((i) => i.exerciseId)), random: seededRandom(seed) })
  return { ...day, template: 'custom', focus: areas, name: blueprint.name, items: built.items, finisher: dayFinisher(config, built.items) }
}

/** Proposes a fresh version of one day. The caller decides whether to apply it. */
export function regenerateDay(plan, dayId, { equipment, restrictions = {}, seed = Date.now() }) {
  const day = plan.days.find((d) => d.id === dayId)
  // A day the user gave a muscle focus keeps that focus and name.
  if (day.focus?.length) return { ...focusDay(plan, dayId, day.focus, { equipment, restrictions, seed }), name: day.name }
  const config = { ...plan.config, equipment }
  const index = plan.days.indexOf(day)
  const fromTemplate = TEMPLATES[day.template]
  let blueprint
  if (fromTemplate) blueprint = { key: day.template, ...fromTemplate }
  else {
    const groups = day.groups?.length ? day.groups : [...new Set(dayMuscles(day.items).map((m) => MUSCLES[m].group))].slice(0, 3)
    blueprint = dayBlueprints({ ...config, days: 1, split: 'custom', customDays: [groups] })[0]
  }
  const targeted = TEMPLATES[day.template] ? withTargets(dayBlueprints(config), config.targets ?? [])[index] : null
  if (targeted?.key === day.template) blueprint = targeted

  const built = buildDay(blueprint, {
    config,
    restrictions,
    ...otherDays(plan, dayId),
    avoid: new Set(day.items.map((i) => i.exerciseId)),
    random: seededRandom(seed),
  })
  return { ...day, items: built.items, finisher: dayFinisher(config, built.items) }
}

/** Plan items that can no longer be performed with the current equipment / restrictions. */
export function incompatibleItems(plan, profile) {
  return plan.days.flatMap((day) =>
    day.items.filter((i) => !isUsable(getExercise(i.exerciseId), profile)).map((item) => ({ day, item, exercise: getExercise(item.exerciseId) })),
  )
}
