import { billing, trialDays } from '../config.js'
import { db } from '../db.js'
import { json, readJson, userRoute } from '../http.js'
import { discountLabel, normaliseCode } from '../promo.js'

/** Free-days codes take effect at once. Discount codes return the new prices to pay. */
export default userRoute('POST', async (request, telegramUser) => {
  const { body } = await readJson(request, 1000)
  const code = normaliseCode(body?.code)
  if (!code) return json({ error: 'promo_invalid' }, 400)
  await db.registerUser(telegramUser, trialDays())

  const promo = await db.checkPromo(code, telegramUser.id)
  if (promo.error) return json({ error: promo.error }, 400)

  if (promo.kind === 'days') {
    const redeemed = await db.redeemDaysPromo(code, telegramUser.id)
    return redeemed.error ? json({ error: redeemed.error }, 400) : json({ kind: 'days', days: redeemed.value })
  }
  const prices = Object.fromEntries(billing().plans.map((p) => [p.id, discountLabel(p.price, promo.value)]))
  const priced = Object.values(prices)
  return priced.length && priced.every(Boolean) ? json({ kind: 'percent', percent: promo.value, code, prices }) : json({ error: 'payments_not_configured' }, 503)
})
