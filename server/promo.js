import { randomInt } from 'node:crypto'

// No 0/O or 1/I/L, which are easy to mistype.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

export const randomCode = (length = 8) => Array.from({ length }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')

/** Upper-cases what a person typed; null if it cannot be a code. */
export function normaliseCode(input) {
  const code = String(input ?? '').replace(/[\s-]/g, '').toUpperCase()
  return /^[A-Z0-9]{4,20}$/.test(code) ? code : null
}

/**
 * Applies a percentage to the first amount in a price label, keeping its style:
 * "$5.00" → "$4.00", "20,000 KHR" → "16,000 KHR". Null if the label holds no number.
 */
export function discountLabel(label, percent) {
  const match = /\d[\d,]*(\.\d+)?/.exec(label)
  if (!match) return null
  const decimals = match[1] ? match[1].length - 1 : 0
  const amount = Number(match[0].replaceAll(',', '')) * (1 - percent / 100)
  // Show cents when a whole-number price no longer divides evenly.
  const places = decimals || (Number.isInteger(Math.round(amount * 100) / 100) ? 0 : 2)
  const text = amount.toLocaleString('en-US', { minimumFractionDigits: places, maximumFractionDigits: places, useGrouping: match[0].includes(',') })
  return label.slice(0, match.index) + text + label.slice(match.index + match[0].length)
}
