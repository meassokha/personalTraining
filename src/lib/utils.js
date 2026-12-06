export const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4)

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

export const roundTo = (value, step) => (step > 0 ? Math.round(value / step) * step : value)

export const cx = (...parts) => parts.filter(Boolean).join(' ')

export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

/** Monday-based weekday index (0 = Monday). */
export const weekdayIndex = (date) => (new Date(date).getDay() + 6) % 7

export const startOfDay = (date) => {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

export const addDays = (date, n) => {
  const d = new Date(date)
  d.setDate(d.getDate() + n)
  return d
}

export const startOfWeek = (date) => addDays(startOfDay(date), -weekdayIndex(date))

export const dateKey = (date) => {
  const d = new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const LOCALES = { en: 'en-GB', km: 'km-KH', zh: 'zh-CN' }
let locale = LOCALES.en
/** Dates follow the app language. Set once from the store when the language changes. */
export const setLocale = (language) => {
  locale = LOCALES[language] ?? LOCALES.en
}
export const currentLocale = () => locale

export const formatDate = (date, opts = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Date(date).toLocaleDateString(locale, opts)

export const formatClock = (seconds) => {
  const s = Math.max(0, Math.round(seconds))
  const h = Math.floor(s / 3600)
  const mm = String(Math.floor((s % 3600) / 60)).padStart(h ? 2 : 1, '0')
  const ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

export const ageFrom = (dob, now = new Date()) => {
  const b = new Date(dob)
  if (Number.isNaN(b.getTime())) return null
  let age = now.getFullYear() - b.getFullYear()
  if (now.getMonth() < b.getMonth() || (now.getMonth() === b.getMonth() && now.getDate() < b.getDate())) age -= 1
  return age
}

/** Small deterministic PRNG so plan generation is reproducible for a given seed. */
export function seededRandom(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
