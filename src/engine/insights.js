/** Phase 4 adaptation: observes performance and proposes changes. Never applies them itself. */
import { getExercise } from '../data/exercises'
import { addDays, startOfWeek, uid } from '../lib/utils'
import { exerciseSeries } from './analytics'
import { incompatibleItems } from './planGenerator'

export function trainingInsights({ plan, sessions, profile }, now = new Date()) {
  if (!plan) return []
  const insights = []

  const broken = incompatibleItems(plan, profile)
  if (broken.length) {
    insights.push({
      id: 'equipment',
      kind: 'warning',
      title: `${broken.length} exercise${broken.length > 1 ? 's' : ''} no longer ${broken.length > 1 ? 'fit' : 'fits'} your setup`,
      text: 'Your equipment or restrictions changed. Review the plan and pick replacements.',
      action: { label: 'Review plan', to: `/plan/${plan.id}` },
    })
  }

  const since = addDays(now, -28)
  const recent = sessions.filter((s) => new Date(s.startedAt) >= since)
  if (new Date(plan.createdAt) <= since && plan.days.length > 2) {
    const adherence = recent.length / (plan.days.length * 4)
    if (adherence < 0.6) {
      insights.push({
        id: 'adherence',
        kind: 'info',
        title: 'A shorter week might serve you better',
        text: `You completed about ${Math.round(adherence * 100)}% of planned sessions over 4 weeks. A ${plan.days.length - 1}-day plan you finish beats a longer one you miss.`,
        action: { label: 'Create a new plan', to: `/plan/new?days=${plan.days.length - 1}` },
      })
    }
  }

  let weeks = 0
  for (let i = 1; i <= 12; i += 1) {
    const from = addDays(startOfWeek(now), -7 * i)
    if (sessions.filter((s) => new Date(s.startedAt) >= from && new Date(s.startedAt) < addDays(from, 7)).length >= 2) weeks += 1
    else break
  }
  if (weeks >= 7 && !plan.isDeload) {
    insights.push({
      id: 'deload',
      kind: 'info',
      title: 'Consider an easier week',
      text: `You have trained consistently for ${weeks} weeks. A lighter deload week helps recovery.`,
      action: { label: 'Create deload copy', type: 'deload' },
    })
  }

  const skips = new Map()
  recent.forEach((s) => s.exercises.filter((e) => e.skipped).forEach((e) => skips.set(e.exerciseId, (skips.get(e.exerciseId) ?? 0) + 1)))
  const planned = new Set(plan.days.flatMap((d) => d.items.map((i) => i.exerciseId)))
  for (const [id, n] of skips) {
    if (n >= 2 && planned.has(id)) {
      insights.push({
        id: `skip-${id}`,
        kind: 'info',
        title: `${getExercise(id).name} keeps getting skipped`,
        text: `Skipped ${n} times in 4 weeks. Swapping it for an alternative may help.`,
        action: { label: 'Open plan', to: `/plan/${plan.id}` },
      })
    }
  }

  for (const id of planned) {
    const series = exerciseSeries(sessions, id).slice(-5)
    if (series.length < 5 || !series[0].e1rm) continue
    if (Math.max(...series.slice(1).map((p) => p.e1rm)) <= series[0].e1rm) {
      insights.push({
        id: `plateau-${id}`,
        kind: 'info',
        title: `${getExercise(id).name} has plateaued`,
        text: 'No strength gain across the last 5 sessions. Check sleep and protein, reduce the load briefly, or try a variation.',
        action: { label: 'View exercise', to: `/exercises/${id}` },
      })
    }
  }
  return insights
}

export function deloadCopy(plan) {
  const now = new Date().toISOString()
  return {
    ...plan,
    id: uid(),
    name: `${plan.name} (deload)`,
    isDeload: true,
    status: 'paused',
    createdAt: now,
    updatedAt: now,
    days: plan.days.map((d) => ({
      ...d,
      id: uid(),
      items: d.items.map((i) => ({
        ...i,
        uid: uid(),
        sets: Math.max(1, Math.round(i.sets * 0.65)),
        rir: Math.min(4, i.rir + 1),
        targetWeight: i.targetWeight != null ? Math.round(i.targetWeight * 0.9 * 2) / 2 : null,
      })),
    })),
  }
}
