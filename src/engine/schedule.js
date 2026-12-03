import { addDays, dateKey, startOfDay, startOfWeek, weekdayIndex } from '../lib/utils'

export const activePlan = (plans) => plans.find((p) => p.status === 'active') ?? null

export const dayForWeekday = (plan, weekday) => plan?.days.find((d) => d.weekday === weekday) ?? null

const trainedOn = (sessions, date, dayId) => sessions.some((s) => dateKey(s.startedAt) === dateKey(date) && (!dayId || s.dayId === dayId))

export function todayInfo(plan, sessions, now = new Date()) {
  const day = dayForWeekday(plan, weekdayIndex(now))
  return { day, done: trainedOn(sessions, now), isRest: Boolean(plan) && !day }
}

/** Next scheduled session after today (or today, if still outstanding). */
export function nextSession(plan, sessions, now = new Date()) {
  if (!plan?.days.length) return null
  for (let offset = 0; offset <= 7; offset += 1) {
    const date = addDays(startOfDay(now), offset)
    const day = dayForWeekday(plan, weekdayIndex(date))
    if (day && !(offset === 0 && trainedOn(sessions, date))) return { day, date, offset }
  }
  return null
}

export function weekOverview(plan, sessions, now = new Date()) {
  const monday = startOfWeek(now)
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i)
    return { date, weekday: i, day: dayForWeekday(plan, i), done: trainedOn(sessions, date), isToday: dateKey(date) === dateKey(now), isPast: date < startOfDay(now) }
  })
}
