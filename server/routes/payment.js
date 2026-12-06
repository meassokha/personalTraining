import { billing, required, trialDays } from '../config.js'
import { db } from '../db.js'
import { json, readJson, userRoute } from '../http.js'
import { discountLabel, normaliseCode } from '../promo.js'
import { bot } from '../telegram.js'

const MAX_IMAGE_BYTES = 3_000_000

/** The app sends the screenshot re-encoded as JPEG. */
function decodeJpeg(dataUrl) {
  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl ?? '')
  if (!match) return null
  const bytes = Buffer.from(match[1], 'base64')
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  return jpeg && bytes.length <= MAX_IMAGE_BYTES ? bytes : null
}

const caption = (user, payment, plan) =>
  [
    'New payment to review',
    `Name: ${[user.first_name, user.last_name].filter(Boolean).join(' ') || '—'}`,
    `Username: ${user.username ? `@${user.username}` : '—'}`,
    `Telegram ID: ${user.id}`,
    `Plan: ${plan.price} for ${plan.days} days`,
    ...(payment.promo_code ? [`Promo code: ${payment.promo_code}`] : []),
    `Ref: ${payment.id.slice(0, 8)}`,
    '',
    'Check that the money arrived in your bank account before approving. A screenshot alone can be faked.',
  ].join('\n')

export default userRoute('POST', async (request, telegramUser) => {
  const plan = billing()
  if (!plan.price) return json({ error: 'payments_not_configured' }, 503)
  const adminId = required('ADMIN_TELEGRAM_ID')
  const { body, tooLarge } = await readJson(request, MAX_IMAGE_BYTES * 1.4)
  if (tooLarge) return json({ error: 'too_large' }, 413)
  const image = decodeJpeg(body?.image)
  if (!image) return json({ error: 'bad_image' }, 400)

  await db.registerUser(telegramUser, trialDays())

  // The discounted price is worked out here, never taken from the app.
  let code = null
  if (body.promoCode) {
    code = normaliseCode(body.promoCode)
    const promo = code ? await db.checkPromo(code, telegramUser.id) : { error: 'promo_invalid' }
    if (promo.error || promo.kind !== 'percent') return json({ error: promo.error ?? 'promo_invalid' }, 400)
    const price = discountLabel(plan.price, promo.value)
    if (!price) return json({ error: 'payments_not_configured' }, 503)
    plan.price = price
  }
  const payment = code ? await db.createPromoPayment(code, telegramUser.id, plan.price, plan.days) : await db.createPayment(telegramUser.id, plan.price, plan.days)
  if (!payment) return json({ error: 'already_pending' }, 409)
  if (payment.error) return json({ error: payment.error }, 400)

  try {
    const form = new FormData()
    form.set('chat_id', adminId)
    form.set('photo', new Blob([image], { type: 'image/jpeg' }), 'payment.jpg')
    form.set('caption', caption(telegramUser, payment, plan))
    form.set('reply_markup', JSON.stringify({ inline_keyboard: [[{ text: '✅ Approve', callback_data: `pay:a:${payment.id}` }, { text: '❌ Reject', callback_data: `pay:r:${payment.id}` }]] }))
    const sent = await bot('sendPhoto', form)
    await db.setScreenshot(payment.id, sent.photo.at(-1).file_id)
  } catch (error) {
    // Without a message to the admin nobody can review it, so let the user try again.
    await db.deletePayment(payment.id)
    throw error
  }
  return json({ ok: true })
})
