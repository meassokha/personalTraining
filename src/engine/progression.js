/**
 * Progressive-overload rules. Only ever produces *recommendations*; nothing changes a plan
 * until the user accepts.
 */
import { getExercise } from '../data/exercises'
import { roundTo, uid } from '../lib/utils'

export const DEFAULT_INCREMENTS = { dumbbell: 1, barbell: 2.5, machine: 5, cable: 2.5, kettlebell: 4 }

export const isWeighted = (exercise) => ['dumbbell', 'barbell', 'machine', 'cable', 'kettlebell'].includes(exercise.loadType)

export const doneSets = (entry) => entry.sets.filter((s) => s.done && s.reps > 0)

export const topWeight = (entry) => Math.max(0, ...doneSets(entry).map((s) => s.weight || 0))

/** Entries for one exercise, oldest first. */
export function exerciseHistory(sessions, exerciseId) {
  return [...sessions]
    .sort((a, b) => new Date(a.startedAt) - new Date(b.startedAt))
    .flatMap((session) =>
      session.exercises.filter((e) => e.exerciseId === exerciseId && doneSets(e).length).map((e) => ({ ...e, sessionId: session.id, date: session.startedAt })),
    )
}

export const lastPerformance = (sessions, exerciseId) => exerciseHistory(sessions, exerciseId).at(-1) ?? null

/** Weight to pre-fill: plan target, else last used, else a conservative estimate. */
export function suggestedWeight(item, sessions, profile, increments = DEFAULT_INCREMENTS) {
  const ex = getExercise(item.exerciseId)
  if (item.targetWeight != null) return { weight: item.targetWeight, source: 'target' }
  const last = lastPerformance(sessions, item.exerciseId)
  if (last) return { weight: topWeight(last), source: 'last' }
  if (!isWeighted(ex) || !ex.startKg) return { weight: null, source: 'none' }
  const factor = { beginner: 1, intermediate: 1.25, advanced: 1.5 }[profile.experience] ?? 1
  const step = increments[ex.loadType] ?? 1
  return { weight: Math.max(step, roundTo(ex.startKg * factor, step)), source: 'estimate' }
}

export function assess(entry) {
  const done = doneSets(entry)
  const { sets, repMin, repMax } = entry.prescription
  const complete = done.length >= sets
  const weight = topWeight(entry)
  const atTop = complete && done.every((s) => s.reps >= repMax && (s.weight || 0) >= weight)
  const missed = done.filter((s) => s.reps < repMin).length >= Math.ceil(sets / 2)
  const maxEffort = entry.rir === 0
  return { done, complete, weight, atTop, missed, cleanTop: atTop && entry.goodForm !== false && !maxEffort }
}

/**
 * @param item    the plan item being progressed
 * @param history entries for this exercise, oldest first, including the latest session
 */
export function recommendFor(item, history, increments = DEFAULT_INCREMENTS) {
  const latest = history.at(-1)
  if (!latest || latest.exerciseId !== item.exerciseId) return null
  const ex = getExercise(item.exerciseId)
  const now = assess(latest)
  const prev = history.length > 1 ? assess(history.at(-2)) : null

  if (now.cleanTop) {
    if (isWeighted(ex) && now.weight > 0) {
      const step = increments[ex.loadType] ?? 1
      const bigJump = step / now.weight > 0.15
      // A large relative jump needs two clean sessions before it is suggested.
      if (bigJump && !(prev?.cleanTop && prev.weight === now.weight)) return null
      const to = Math.round((now.weight + step) * 100) / 100
      return {
        type: 'increaseWeight',
        changes: { targetWeight: to },
        title: `Increase to ${to} kg`,
        reason: `You completed all ${now.done.length} sets at ${latest.prescription.repMax}+ ${ex.unit === 'sec' ? 'seconds' : 'reps'} with ${now.weight} kg and good form${bigJump ? ', two sessions in a row' : ''}. Expect fewer reps at first.`,
      }
    }
    const step = ex.unit === 'sec' ? 5 : 2
    const ceiling = ex.repRange[1] + (ex.unit === 'sec' ? 30 : 5)
    if (item.repMax + step <= ceiling) {
      return {
        type: 'increaseReps',
        changes: { repMin: item.repMin + step, repMax: item.repMax + step },
        title: `Aim for ${item.repMin + step}–${item.repMax + step} ${ex.unit === 'sec' ? 'seconds' : 'reps'}`,
        reason: 'You hit the top of the range on every set with good form.',
      }
    }
    if (item.sets < 4) {
      return {
        type: 'addSet',
        changes: { sets: item.sets + 1 },
        title: `Add a set (${item.sets + 1} sets)`,
        reason: 'You are at the top of the useful rep range. One more set, or a harder variation, is the next step.',
      }
    }
    return null
  }

  if (now.missed && prev?.missed && isWeighted(ex) && now.weight > 0 && prev.weight >= now.weight) {
    const step = increments[ex.loadType] ?? 1
    const to = Math.max(step, roundTo(Math.min(now.weight - step, now.weight * 0.9), step))
    if (to < now.weight) {
      return {
        type: 'decreaseWeight',
        changes: { targetWeight: to },
        title: `Reduce to ${to} kg`,
        reason: `Reps fell below ${latest.prescription.repMin} in two sessions at ${now.weight} kg. A short step back rebuilds quality reps.`,
      }
    }
  }
  return null
}

/** Recommendations arising from a just-finished session against its plan. */
export function recommendationsForSession(session, plan, sessions, increments = DEFAULT_INCREMENTS) {
  const day = plan?.days.find((d) => d.id === session.dayId)
  if (!day) return []
  return session.exercises.flatMap((entry) => {
    const item = day.items.find((i) => i.uid === entry.itemUid && i.exerciseId === entry.exerciseId)
    if (!item || entry.skipped) return []
    const rec = recommendFor(item, exerciseHistory(sessions, entry.exerciseId), increments)
    if (!rec) return []
    return [{ id: uid(), planId: plan.id, dayId: day.id, itemUid: item.uid, exerciseId: item.exerciseId, sessionId: session.id, status: 'pending', createdAt: new Date().toISOString(), ...rec }]
  })
}
