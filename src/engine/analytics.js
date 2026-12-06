import { getExercise } from '../data/exercises'
import { MUSCLE_GROUPS, MUSCLES } from '../data/muscles'
import { addDays, currentLocale, dateKey, formatDate, startOfWeek } from '../lib/utils'
import { doneSets, exerciseHistory, topWeight } from './progression'

/** Two-dumbbell lifts count both hands; one-side-at-a-time lifts count both sides. */
const loadMultiplier = (ex) => (ex.unilateral ? 2 : ex.loadType === 'dumbbell' && ex.media.prop === 'dumbbells' ? 2 : 1)

export function entryVolume(entry) {
  const ex = getExercise(entry.exerciseId)
  if (!ex || ex.unit === 'sec') return 0
  return doneSets(entry).reduce((t, s) => t + (s.weight || 0) * s.reps, 0) * loadMultiplier(ex)
}

export const sessionVolume = (session) => Math.round(session.exercises.reduce((t, e) => t + entryVolume(e), 0))

export const sessionSets = (session) => session.exercises.reduce((t, e) => t + doneSets(e).length, 0)

/** Epley estimate; only meaningful for weighted sets of moderate reps. */
export const estimate1RM = (weight, reps) => (weight > 0 && reps > 0 ? Math.round(weight * (1 + Math.min(reps, 12) / 30) * 10) / 10 : 0)

export function weeklyBuckets(sessions, weeks = 8, now = new Date()) {
  const first = addDays(startOfWeek(now), -7 * (weeks - 1))
  return Array.from({ length: weeks }, (_, i) => {
    const from = addDays(first, 7 * i)
    const to = addDays(from, 7)
    const inWeek = sessions.filter((s) => new Date(s.startedAt) >= from && new Date(s.startedAt) < to)
    return {
      from,
      label: formatDate(from, { day: 'numeric', month: 'short' }),
      workouts: inWeek.length,
      volume: inWeek.reduce((t, s) => t + sessionVolume(s), 0),
      sets: inWeek.reduce((t, s) => t + sessionSets(s), 0),
    }
  })
}

export function monthlyBuckets(sessions, months = 6, now = new Date()) {
  return Array.from({ length: months }, (_, i) => {
    const from = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i), 1)
    const to = new Date(from.getFullYear(), from.getMonth() + 1, 1)
    return {
      label: from.toLocaleDateString(currentLocale(), { month: 'short' }),
      workouts: sessions.filter((s) => new Date(s.startedAt) >= from && new Date(s.startedAt) < to).length,
    }
  })
}

/** Consecutive weeks meeting the target. An unfinished current week never breaks the streak. */
export function weekStreak(sessions, target = 2, now = new Date()) {
  if (!sessions.length) return 0
  const counts = new Map()
  sessions.forEach((s) => {
    const k = dateKey(startOfWeek(s.startedAt))
    counts.set(k, (counts.get(k) ?? 0) + 1)
  })
  let cursor = startOfWeek(now)
  let streak = (counts.get(dateKey(cursor)) ?? 0) >= target ? 1 : 0
  cursor = addDays(cursor, -7)
  while ((counts.get(dateKey(cursor)) ?? 0) >= target) {
    streak += 1
    cursor = addDays(cursor, -7)
  }
  return streak
}

export function muscleFrequency(sessions, days = 28, now = new Date()) {
  const since = addDays(now, -days)
  const totals = Object.fromEntries(MUSCLE_GROUPS.map((g) => [g.id, { sets: 0, sessions: new Set() }]))
  sessions
    .filter((s) => new Date(s.startedAt) >= since)
    .forEach((s) =>
      s.exercises.forEach((e) => {
        const n = doneSets(e).length
        if (!n) return
        const groups = new Set(getExercise(e.exerciseId).primary.map((m) => MUSCLES[m].group))
        groups.forEach((g) => {
          totals[g].sets += n
          totals[g].sessions.add(s.id)
        })
      }),
    )
  return MUSCLE_GROUPS.map((g) => ({ group: g.name, sets: totals[g.id].sets, sessions: totals[g.id].sessions.size }))
}

export function exerciseSeries(sessions, exerciseId) {
  return exerciseHistory(sessions, exerciseId).map((entry) => {
    const done = doneSets(entry)
    return {
      date: entry.date,
      label: formatDate(entry.date, { day: 'numeric', month: 'short' }),
      weight: topWeight(entry),
      reps: Math.max(...done.map((s) => s.reps)),
      e1rm: Math.max(0, ...done.map((s) => estimate1RM(s.weight, s.reps))),
      volume: Math.round(entryVolume(entry)),
    }
  })
}

export const performedExerciseIds = (sessions) => [
  ...new Set(sessions.flatMap((s) => s.exercises.filter((e) => doneSets(e).length).map((e) => e.exerciseId))),
]

export function personalRecords(sessions) {
  return performedExerciseIds(sessions)
    .map((id) => {
      const ex = getExercise(id)
      const all = exerciseHistory(sessions, id).flatMap((e) => doneSets(e).map((s) => ({ ...s, date: e.date })))
      const best = (score) => all.reduce((a, b) => (score(b) > score(a) ? b : a))
      const heaviest = best((s) => (s.weight || 0) * 1000 + s.reps)
      const strongest = best((s) => estimate1RM(s.weight, s.reps))
      const mostReps = best((s) => s.reps)
      const weighted = heaviest.weight > 0
      return {
        exerciseId: id,
        name: ex.name,
        unit: ex.unit,
        weighted,
        best: weighted ? heaviest : mostReps,
        e1rm: estimate1RM(strongest.weight, strongest.reps),
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name))
}

/** The previous session of the same plan day, for side-by-side comparison. */
export function previousComparable(sessions, session) {
  return (
    [...sessions]
      .filter((s) => s.id !== session.id && s.dayId === session.dayId && new Date(s.startedAt) < new Date(session.startedAt))
      .sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt))[0] ?? null
  )
}
