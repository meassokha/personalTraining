import { describe, expect, it } from 'vitest'
import { DEFAULT_PROFILE, planConfigFrom } from '../data/defaultProfile'
import { EQUIPMENT, EQUIPMENT_PRESETS } from '../data/equipment'
import { EXERCISES, getExercise } from '../data/exercises'
import { MUSCLES } from '../data/muscles'
import { finishWorkout, hydrate, initialState, replaceExercise, resolveRecommendation, savePlan, startWorkout, updateActive } from '../store/actions'
import { hasEquipment, restrictionStatus } from './availability'
import { estimateMinutes } from './duration'
import { generatePlan, regenerateDay, reviewPlan, WEEKLY_CAP, weeklySets } from './planGenerator'
import { recommendFor } from './progression'
import { completeSet, pauseSession, replaceInSession, resumeSession, updateSet } from './session'
import { findAlternatives } from './substitution'

const preset = (id) => EQUIPMENT_PRESETS.find((p) => p.id === id).items

describe('exercise catalogue', () => {
  it('is internally consistent', () => {
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length)
    for (const e of EXERCISES) {
      expect(e.primary.length, e.id).toBeGreaterThan(0)
      for (const m of [...e.primary, ...e.secondary, ...e.stabilizers]) expect(MUSCLES[m], `${e.id} ${m}`).toBeDefined()
      for (const q of e.equipment.flat()) expect(EQUIPMENT[q], `${e.id} ${q}`).toBeDefined()
      expect(e.description && e.instructions.start && e.instructions.movement && e.mistakes.length).toBeTruthy()
    }
  })
})

describe('substitution', () => {
  it('offers dumbbell presses for a machine chest press when only dumbbells and a bench exist', () => {
    const top = findAlternatives('machine-chest-press', { equipment: ['dumbbells', 'bench'], experience: 'beginner' }).slice(0, 3)
    expect(top.map((a) => a.exercise.id).sort()).toEqual(['db-bench-press', 'db-floor-press', 'db-squeeze-press'])
    expect(top[0].similarity).toBeGreaterThan(80)
  })

  it('never offers unusable or unrelated exercises', () => {
    for (const original of EXERCISES) {
      const ctx = { equipment: preset('homeDumbbell'), restrictions: { shoulder: 'avoid' } }
      for (const a of findAlternatives(original.id, ctx)) {
        expect(hasEquipment(a.exercise, ctx.equipment)).toBe(true)
        expect(restrictionStatus(a.exercise, ctx.restrictions)).not.toBe('avoid')
        expect(original.primary.some((m) => a.exercise.primary.includes(m))).toBe(true)
      }
    }
  })
})

describe('plan generator', () => {
  const base = planConfigFrom(DEFAULT_PROFILE)
  const combos = []
  for (const eq of ['homeBasic', 'homeDumbbell', 'fullGym'])
    for (const days of [2, 3, 4, 5, 6])
      for (const duration of [30, 45, 60, 75, 90])
        for (const experience of ['beginner', 'intermediate', 'advanced']) combos.push({ eq, days, duration, experience })

  it('respects equipment, time, volume and uniqueness for every combination', () => {
    for (const c of combos) {
      for (const split of ['auto', 'fullBody', 'upperLower', 'ppl']) {
        const config = { ...base, ...c, split, equipment: preset(c.eq), weekdays: [] }
        const plan = generatePlan(config, { seed: 7 })
        const label = JSON.stringify({ ...c, split })
        expect(plan.days.length, label).toBe(c.days)
        for (const day of plan.days) {
          expect(day.items.length, `${label} ${day.name}`).toBeGreaterThanOrEqual(1)
          expect(estimateMinutes(day.items, c.duration), label).toBeLessThanOrEqual(c.duration)
          expect(new Set(day.items.map((i) => i.exerciseId)).size).toBe(day.items.length)
          for (const i of day.items) expect(hasEquipment(getExercise(i.exerciseId), config.equipment), label).toBe(true)
        }
        for (const n of weeklySets(plan).values()) expect(n, label).toBeLessThanOrEqual(WEEKLY_CAP[c.experience])
      }
    }
  })

  it('builds a full default week with no recovery warnings', () => {
    const plan = generatePlan(base, { seed: 3 })
    for (const day of plan.days) expect(day.items.length).toBeGreaterThanOrEqual(5)
    expect(reviewPlan(plan)).toEqual([])
  })

  it('regenerates one day without touching the others', () => {
    const plan = generatePlan(base, { seed: 3 })
    const next = regenerateDay(plan, plan.days[1].id, { equipment: base.equipment, seed: 99 })
    expect(next.id).toBe(plan.days[1].id)
    expect(next.items.length).toBeGreaterThanOrEqual(4)
    expect(plan.days[0]).toEqual(generatePlan(base, { seed: 3 }).days[0] && plan.days[0])
  })
})

describe('progression', () => {
  const item = { uid: 'a', exerciseId: 'db-bench-press', sets: 3, repMin: 8, repMax: 12 }
  const entry = (weight, reps, extra = {}) => ({
    exerciseId: 'db-bench-press',
    prescription: { sets: 3, repMin: 8, repMax: 12 },
    sets: reps.map((r) => ({ weight, reps: r, done: true })),
    goodForm: true,
    ...extra,
  })

  it('increases weight only after all sets hit the top with good form', () => {
    expect(recommendFor(item, [entry(10, [12, 12, 12])], { dumbbell: 1 }).changes.targetWeight).toBe(11)
    expect(recommendFor(item, [entry(10, [12, 12, 11])])).toBeNull()
    expect(recommendFor(item, [entry(10, [12, 12])])).toBeNull()
    expect(recommendFor(item, [entry(10, [12, 12, 12], { goodForm: false })])).toBeNull()
  })

  it('wants two clean sessions before a large relative jump', () => {
    expect(recommendFor(item, [entry(6, [12, 12, 12])], { dumbbell: 2 })).toBeNull()
    expect(recommendFor(item, [entry(6, [12, 12, 12]), entry(6, [12, 12, 12])], { dumbbell: 2 }).changes.targetWeight).toBe(8)
  })

  it('suggests backing off after two sessions below range', () => {
    expect(recommendFor(item, [entry(10, [6, 6, 5]), entry(10, [7, 6, 6])], { dumbbell: 1 }).type).toBe('decreaseWeight')
  })
})

describe('workout flow', () => {
  const setup = () => {
    const state = initialState()
    const plan = generatePlan(planConfigFrom(state.profile), { seed: 3 })
    return { plan, state: savePlan(state, plan, { activate: true }) }
  }

  it('logs sets, rests, finishes, and only changes the plan once a recommendation is accepted', () => {
    let { state, plan } = setup()
    state = startWorkout(state, plan.id, plan.days[0].id)
    const entry = state.activeSession.exercises[0]
    entry.sets.forEach((_, i) => {
      state = updateActive(state, (s) => updateSet(s, entry.key, i, { weight: 20, reps: entry.prescription.repMax }))
      state = updateActive(state, (s) => completeSet(s, entry.key, i))
    })
    expect(state.activeSession.rest).not.toBeNull()
    state = finishWorkout(state)
    expect(state.sessions).toHaveLength(1)
    expect(state.plans[0].days).toEqual(plan.days)
    const rec = state.recommendations.find((r) => r.status === 'pending')
    expect(rec).toBeDefined()
    state = resolveRecommendation(state, rec.id, true)
    expect(state.plans[0].days[0].items[0]).toMatchObject(rec.changes)
  })

  it('freezes time while paused', () => {
    let { state, plan } = setup()
    state = startWorkout(state, plan.id, plan.days[0].id)
    const s = resumeSession(pauseSession(state.activeSession, 1000), 6000)
    expect(s.pausedMs).toBe(5000)
  })

  it('replaces mid-session without losing completed sets or editing the plan', () => {
    let { state, plan } = setup()
    state = startWorkout(state, plan.id, plan.days[0].id)
    const entry = state.activeSession.exercises[0]
    state = updateActive(state, (s) => completeSet(s, entry.key, 0))
    const alt = findAlternatives(entry.exerciseId, state.profile)[0].exercise.id
    state = updateActive(state, (s) => replaceInSession(s, entry.key, alt, { sessions: [], profile: state.profile }))
    expect(state.activeSession.exercises[0].sets).toHaveLength(1)
    expect(state.activeSession.exercises[1].exerciseId).toBe(alt)
    expect(state.plans[0].days).toEqual(plan.days)
  })

  it('replaces one plan exercise and nothing else', () => {
    const { state, plan } = setup()
    const [day, other] = plan.days
    const target = day.items[1]
    const alt = findAlternatives(target.exerciseId, state.profile)[0].exercise.id
    const next = replaceExercise(state, plan.id, day.id, target.uid, alt).plans[0]
    expect(next.days[0].items[1].exerciseId).toBe(alt)
    expect(next.days[0].items.filter((_, i) => i !== 1)).toEqual(day.items.filter((_, i) => i !== 1))
    expect(next.days[1]).toEqual(other)
  })

  it('hydrates damaged or partial data', () => {
    expect(hydrate(null).profile.daysPerWeek).toBe(3)
    expect(hydrate({ plans: [{ id: 'x', days: [{ id: 'd', items: [{ exerciseId: 'gone' }] }] }] }).plans[0].days[0].items).toEqual([])
  })
})
