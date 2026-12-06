/** Server settings, read at request time so a missing variable gives a clear error. */
export function required(name) {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`Missing environment variable ${name}`)
  return value
}

const positiveInt = (name, fallback) => {
  const n = Number(process.env[name])
  return Number.isInteger(n) && n > 0 ? n : fallback
}

export const trialDays = () => positiveInt('TRIAL_DAYS', 30)

export const billing = () => ({
  price: process.env.SUBSCRIPTION_PRICE?.trim() || '',
  days: positiveInt('SUBSCRIPTION_DAYS', 30),
})
