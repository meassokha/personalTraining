/** Messages to users, shared by the bot's buttons and the admin panel. */
import { required } from './config.js'
import { db } from './db.js'
import { bot } from './telegram.js'

export const openButton = (text = 'Open my coach', path = '') => ({ inline_keyboard: [[{ text, web_app: { url: `${required('APP_URL').replace(/\/$/, '')}${path}` } }]] })

export const day = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Phnom_Penh' })

export const say = (chatId, text, replyMarkup) => bot('sendMessage', { chat_id: chatId, text, reply_markup: replyMarkup })

/** Sends a message without failing the action that triggered it. Returns whether it was delivered. */
export const tryToSay = (...args) =>
  say(...args).then(
    () => true,
    (error) => {
      console.error(error)
      return false
    },
  )

export const subscriptionActive = (userId, until) => tryToSay(userId, `Your subscription is active until ${day(until)}. 💪`, openButton())

/** Records the decision on a pending payment and tells the user. Null if it was already reviewed. */
export async function reviewPayment(paymentId, approve) {
  const result = approve ? await db.approvePayment(paymentId) : await db.rejectPayment(paymentId)
  if (!result) return null
  const notified = approve
    ? await subscriptionActive(result.telegram_id, result.paid_until)
    : await tryToSay(result.telegram_id, 'We could not confirm your payment. Please check it and upload the screenshot again.', openButton('Try again', '/subscribe'))
  return { ...result, notified }
}
