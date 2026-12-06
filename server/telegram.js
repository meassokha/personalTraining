import { createHmac, timingSafeEqual } from 'node:crypto'
import { required } from './config.js'

const MAX_AGE_SECONDS = 24 * 60 * 60

export function safeEqual(a, b) {
  const x = Buffer.from(String(a))
  const y = Buffer.from(String(b))
  return x.length === y.length && timingSafeEqual(x, y)
}

/**
 * Checks the signature Telegram puts on Mini App launch data and returns the user, or null.
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */
export function verifyInitData(initData, botToken, now = Date.now()) {
  const params = new URLSearchParams(initData)
  const hash = params.get('hash')
  if (!hash) return null
  params.delete('hash')
  const check = [...params].map(([k, v]) => `${k}=${v}`).sort().join('\n')
  const secret = createHmac('sha256', 'WebAppData').update(botToken).digest()
  if (!safeEqual(createHmac('sha256', secret).update(check).digest('hex'), hash)) return null
  const age = now / 1000 - Number(params.get('auth_date'))
  if (!(age < MAX_AGE_SECONDS)) return null
  try {
    const user = JSON.parse(params.get('user'))
    return Number.isSafeInteger(user?.id) ? user : null
  } catch {
    return null
  }
}

/** Calls a Bot API method. `body` is a plain object (JSON) or FormData (file upload). */
export async function bot(method, body) {
  const form = body instanceof FormData
  const response = await fetch(`https://api.telegram.org/bot${required('BOT_TOKEN')}/${method}`, {
    method: 'POST',
    headers: form ? undefined : { 'content-type': 'application/json' },
    body: form ? body : JSON.stringify(body),
  })
  const result = await response.json()
  // The URL holds the token, so only the method name and Telegram's description are reported.
  if (!result.ok) throw new Error(`Telegram ${method} failed: ${result.description}`)
  return result.result
}
