/** Pure state transitions for a live workout. */
import { getExercise } from '../data/exercises'
import { uid } from '../lib/utils'
import { isWeighted, lastPerformance, suggestedWeight } from './progression'
import { substituteItem } from './substitution'

function makeEntry(item, ctx) {
  const ex = getExercise(item.exerciseId)
  const { weight } = suggestedWeight(item, ctx.sessions, ctx.profile, ctx.increments)
  const previous = lastPerformance(ctx.sessions, item.exerciseId)
  return {
    key: uid(),
    itemUid: item.uid,
    exerciseId: item.exerciseId,
    prescription: { sets: item.sets, repMin: item.repMin, repMax: item.repMax, rest: item.rest, rir: item.rir, targetWeight: item.targetWeight },
    sets: Array.from({ length: item.sets }, (_, i) => ({
      weight: weight ?? (isWeighted(ex) ? null : 0),
      // Pre-fill with last time's reps for this set so progression is visible.
      reps: previous?.sets[i]?.done ? Math.min(previous.sets[i].reps, item.repMax) : item.repMin,
      done: false,
    })),
    goodForm: true,
    rir: null,
    skipped: false,
  }
}

export function createSession(plan, day, ctx) {
  return {
    id: uid(),
    planId: plan.id,
    planName: plan.name,
    dayId: day.id,
    name: day.name,
    startedAt: new Date().toISOString(),
    pausedAt: null,
    pausedMs: 0,
    index: 0,
    rest: null,
    finisher: day.finisher ?? null,
    exercises: day.items.map((item) => makeEntry(item, ctx)),
  }
}

export const elapsedSeconds = (session, now = Date.now()) =>
  Math.max(0, ((session.pausedAt ?? now) - new Date(session.startedAt).getTime() - session.pausedMs) / 1000)

const mapEntry = (session, key, fn) => ({ ...session, exercises: session.exercises.map((e) => (e.key === key ? fn(e) : e)) })

export const updateEntry = (session, key, patch) => mapEntry(session, key, (e) => ({ ...e, ...patch }))

/** Editing a value carries it forward to later, not-yet-completed sets. */
export const updateSet = (session, key, index, patch) =>
  mapEntry(session, key, (e) => ({
    ...e,
    sets: e.sets.map((s, i) => (i === index || (i > index && !s.done && 'weight' in patch) ? { ...s, ...patch } : s)),
  }))

export const startRest = (seconds, now = Date.now()) => ({ endsAt: now + seconds * 1000, total: seconds })

export function completeSet(session, key, index, now = Date.now()) {
  const entry = session.exercises.find((e) => e.key === key)
  const set = entry.sets[index]
  const done = !set.done
  const next = mapEntry(session, key, (e) => ({
    ...e,
    skipped: false,
    sets: e.sets.map((s, i) => (i === index ? { ...s, done, completedAt: done ? new Date(now).toISOString() : null } : s)),
  }))
  if (!done) return { ...next, rest: null }
  const remaining = next.exercises.some((e) => !e.skipped && e.sets.some((s) => !s.done))
  return { ...next, rest: remaining ? startRest(entry.prescription.rest, now) : null }
}

export const adjustRest = (session, delta, now = Date.now()) => {
  if (!session.rest) return session
  if (session.rest.remaining != null) {
    const remaining = Math.max(0, session.rest.remaining + delta)
    return { ...session, rest: remaining ? { ...session.rest, remaining, total: Math.max(session.rest.total + delta, remaining) } : null }
  }
  const endsAt = session.rest.endsAt + delta * 1000
  return { ...session, rest: endsAt > now ? { endsAt, total: Math.max(5, session.rest.total + delta) } : null }
}

export function pauseSession(session, now = Date.now()) {
  if (session.pausedAt) return session
  const rest = session.rest ? { ...session.rest, remaining: Math.max(0, (session.rest.endsAt - now) / 1000) } : null
  return { ...session, pausedAt: now, rest }
}

export function resumeSession(session, now = Date.now()) {
  if (!session.pausedAt) return session
  const rest = session.rest?.remaining ? { endsAt: now + session.rest.remaining * 1000, total: session.rest.total } : null
  return { ...session, pausedAt: null, pausedMs: session.pausedMs + (now - session.pausedAt), rest }
}

export const goTo = (session, index) => ({ ...session, index: Math.max(0, Math.min(session.exercises.length - 1, index)) })

export function skipExercise(session) {
  const entry = session.exercises[session.index]
  const next = updateEntry(session, entry.key, { skipped: !entry.skipped })
  return next.exercises[session.index].skipped ? { ...goTo(next, session.index + 1), rest: null } : next
}

export const addSetTo = (session, key) =>
  mapEntry(session, key, (e) => ({ ...e, sets: [...e.sets, { ...(e.sets.at(-1) ?? { weight: 0, reps: e.prescription.repMin }), done: false, completedAt: null }] }))

export const removeSetFrom = (session, key) =>
  mapEntry(session, key, (e) => (e.sets.length > 1 ? { ...e, sets: e.sets.slice(0, -1) } : e))

/** Swaps the exercise for this session only. Completed sets of the old exercise are preserved. */
export function replaceInSession(session, key, exerciseId, ctx) {
  const at = session.exercises.findIndex((e) => e.key === key)
  const old = session.exercises[at]
  const item = substituteItem({ uid: old.itemUid, exerciseId: old.exerciseId, ...old.prescription }, exerciseId)
  const done = old.sets.filter((s) => s.done)
  const fresh = makeEntry({ ...item, sets: Math.max(1, old.sets.length - done.length) }, ctx)
  fresh.replacedFrom = old.exerciseId
  const exercises = [...session.exercises]
  if (done.length) exercises.splice(at, 1, { ...old, sets: done, prescription: { ...old.prescription, sets: done.length } }, fresh)
  else exercises.splice(at, 1, fresh)
  return { ...session, exercises, index: done.length ? at + 1 : at, rest: null }
}

export function finalizeSession(session, now = Date.now()) {
  const { index: _index, rest: _rest, pausedAt: _pausedAt, ...record } = session
  const duration = Math.round(elapsedSeconds(session, now))
  return {
    ...record,
    pausedMs: session.pausedMs,
    endedAt: new Date(now).toISOString(),
    durationSec: duration,
    exercises: session.exercises.map((e) => ({ ...e, skipped: !e.sets.some((s) => s.done) })),
  }
}

export const sessionProgress = (session) => {
  const active = session.exercises.filter((e) => !e.skipped)
  const total = active.reduce((t, e) => t + e.sets.length, 0)
  const done = active.reduce((t, e) => t + e.sets.filter((s) => s.done).length, 0)
  return { done, total, ratio: total ? done / total : 0 }
}
