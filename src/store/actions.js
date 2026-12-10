/** Pure state updates: (state, ...args) -> state. */
import { DEFAULT_PROFILE, DEFAULT_SETTINGS } from '../data/defaultProfile'
import { getExercise } from '../data/exercises'
import { recommendationsForSession } from '../engine/progression'
import { createSession, finalizeSession } from '../engine/session'
import { substituteItem } from '../engine/substitution'
import { uid } from '../lib/utils'

export const initialState = () => ({
  version: 1,
  profile: structuredClone(DEFAULT_PROFILE),
  settings: structuredClone(DEFAULT_SETTINGS),
  plans: [],
  sessions: [],
  activeSession: null,
  recommendations: [],
  setupDone: false,
  onboarded: false,
})

/** Fills gaps in stored or imported data and drops references to exercises that no longer exist. */
export function hydrate(raw) {
  const base = initialState()
  if (!raw || typeof raw !== 'object') return base
  const known = (e) => Boolean(getExercise(e.exerciseId))
  const session = (s) => ({ ...s, exercises: (s.exercises ?? []).filter(known) })
  const active = raw.activeSession ? session(raw.activeSession) : null
  return {
    ...base,
    ...raw,
    profile: { ...base.profile, ...raw.profile, markers: { ...base.profile.markers, ...raw.profile?.markers } },
    settings: { ...base.settings, ...raw.settings, increments: { ...base.settings.increments, ...raw.settings?.increments } },
    plans: (raw.plans ?? []).map((p) => ({ ...p, days: p.days.map((d) => ({ ...d, items: d.items.filter(known) })) })),
    sessions: (raw.sessions ?? []).map(session),
    activeSession: active?.exercises.length ? { ...active, index: Math.min(active.index, active.exercises.length - 1) } : null,
    recommendations: (raw.recommendations ?? []).filter(known),
  }
}

export const updateProfile = (state, patch) => ({ ...state, profile: { ...state.profile, ...patch } })
export const updateSettings = (state, patch) => ({ ...state, settings: { ...state.settings, ...patch } })
/** Saves the details asked on the first visit. Equipment was chosen there, so setup is done too. */
export const completeOnboarding = (state, profile) => ({ ...updateProfile(state, profile), onboarded: true, setupDone: true })

/** People who used the app before onboarding existed are not asked again. */
export const isOnboarded = ({ onboarded, plans, sessions, profile }) =>
  Boolean(onboarded || plans.length || sessions.length || (profile.dob && profile.heightCm && profile.weightKg))
export const completeSetup = (state) => ({ ...state, setupDone: true })

const sortDays = (days) => [...days].sort((a, b) => a.weekday - b.weekday)

/** Inserts or replaces a plan. Only one plan can be active. */
export function savePlan(state, plan, { activate = false } = {}) {
  const next = { ...plan, days: sortDays(plan.days), updatedAt: new Date().toISOString(), status: activate ? 'active' : plan.status }
  const exists = state.plans.some((p) => p.id === plan.id)
  let plans = exists ? state.plans.map((p) => (p.id === plan.id ? next : p)) : [next, ...state.plans]
  if (next.status === 'active') plans = plans.map((p) => (p.id !== next.id && p.status === 'active' ? { ...p, status: 'paused' } : p))
  return { ...state, plans }
}

export const updatePlan = (state, planId, fn) => {
  const plan = state.plans.find((p) => p.id === planId)
  return plan ? savePlan(state, fn(plan)) : state
}

export const setPlanStatus = (state, planId, status) => updatePlan(state, planId, (p) => ({ ...p, status }))

export const deletePlan = (state, planId) => ({
  ...state,
  plans: state.plans.filter((p) => p.id !== planId),
  recommendations: state.recommendations.filter((r) => r.planId !== planId),
})

export function duplicatePlan(state, planId) {
  const plan = state.plans.find((p) => p.id === planId)
  if (!plan) return state
  const now = new Date().toISOString()
  const copy = {
    ...structuredClone(plan),
    id: uid(),
    name: `${plan.name} (copy)`,
    status: 'paused',
    createdAt: now,
    days: plan.days.map((d) => ({ ...d, id: uid(), items: d.items.map((i) => ({ ...i, uid: uid() })) })),
  }
  return savePlan(state, copy)
}

export const updateDay = (state, planId, dayId, fn) =>
  updatePlan(state, planId, (p) => ({ ...p, days: p.days.map((d) => (d.id === dayId ? fn(d) : d)) }))

/** Changes exactly one item; every other exercise and day is left untouched. */
export const replaceExercise = (state, planId, dayId, itemUid, exerciseId) => {
  const next = updateDay(state, planId, dayId, (d) => ({ ...d, items: d.items.map((i) => (i.uid === itemUid ? substituteItem(i, exerciseId) : i)) }))
  return { ...next, recommendations: next.recommendations.filter((r) => !(r.itemUid === itemUid && r.status === 'pending')) }
}

export function startWorkout(state, planId, dayId) {
  const plan = state.plans.find((p) => p.id === planId)
  const day = plan?.days.find((d) => d.id === dayId)
  if (!day?.items.length || state.activeSession) return state
  return { ...state, activeSession: createSession(plan, day, sessionContext(state)) }
}

export const sessionContext = (state) => ({ sessions: state.sessions, profile: state.profile, increments: state.settings.increments })

export const updateActive = (state, fn) => (state.activeSession ? { ...state, activeSession: fn(state.activeSession) } : state)

export const discardWorkout = (state) => ({ ...state, activeSession: null })

export function finishWorkout(state, notes = '') {
  if (!state.activeSession) return state
  const record = { ...finalizeSession(state.activeSession), notes }
  if (!record.exercises.some((e) => e.sets.some((s) => s.done))) return discardWorkout(state)
  const sessions = [...state.sessions, record]
  const plan = state.plans.find((p) => p.id === record.planId)
  const fresh = recommendationsForSession(record, plan, sessions, state.settings.increments)
  // A newer result supersedes any older pending advice for the same plan item.
  const performed = new Set(record.exercises.filter((e) => !e.skipped).map((e) => e.itemUid))
  const kept = state.recommendations.filter((r) => !(r.status === 'pending' && performed.has(r.itemUid)))
  return { ...state, sessions, activeSession: null, recommendations: [...kept, ...fresh] }
}

export const deleteSession = (state, id) => ({
  ...state,
  sessions: state.sessions.filter((s) => s.id !== id),
  recommendations: state.recommendations.filter((r) => r.sessionId !== id),
})

export function resolveRecommendation(state, id, accept) {
  const rec = state.recommendations.find((r) => r.id === id)
  if (!rec) return state
  let next = state
  if (accept) {
    next = updateDay(state, rec.planId, rec.dayId, (d) => ({
      ...d,
      items: d.items.map((i) => (i.uid === rec.itemUid && i.exerciseId === rec.exerciseId ? { ...i, ...rec.changes } : i)),
    }))
  }
  return { ...next, recommendations: next.recommendations.map((r) => (r.id === id ? { ...r, status: accept ? 'accepted' : 'rejected' } : r)) }
}
