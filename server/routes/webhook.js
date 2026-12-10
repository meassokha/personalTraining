import { accessFor } from '../access.js'
import { required, trialDays } from '../config.js'
import { db } from '../db.js'
import { isAdmin, json } from '../http.js'
import { day, openButton, reviewPayment, say } from '../notify.js'
import { bot, safeEqual } from '../telegram.js'

const describe = (access) => {
  if (access.status === 'new') return 'Open the app to add your details and start your free trial.'
  if (access.status === 'expired') return 'Your access has ended. Subscribe to continue.'
  return `${access.status === 'trial' ? 'Free trial' : 'Subscription'} active until ${day(access.until)} (${access.daysLeft} days left).`
}

async function onMessage({ chat, from, text }) {
  if (chat.type !== 'private' || !text) return
  const command = text.split(/[\s@]/)[0]
  if (command === '/id') return say(chat.id, `Your Telegram ID is ${from.id}`)
  if (command === '/admin' && isAdmin(from.id)) return say(chat.id, 'Manage subscriptions and promo codes.', openButton('Open admin panel', '/admin'))
  if (command === '/start') {
    const user = await db.registerUser(from, trialDays())
    return say(chat.id, `Welcome, ${from.first_name}! 💪\n${describe(accessFor(user))}`, openButton())
  }
  if (command === '/status') {
    const user = await db.getUser(from.id)
    return say(chat.id, user ? describe(accessFor(user)) : 'Send /start to get started.', openButton('Subscription', '/subscribe'))
  }
  return say(chat.id, 'Use /start to open your coach or /status to check your subscription.', openButton())
}

/** Approve / Reject buttons under a payment screenshot in the admin's chat. */
async function onCallback({ id, from, data, message }) {
  const answer = (text) => bot('answerCallbackQuery', { callback_query_id: id, text })
  const match = /^pay:([ar]):([0-9a-f-]{36})$/.exec(data ?? '')
  if (!match) return answer('Unknown action')
  if (!isAdmin(from.id)) return answer('Not allowed')

  const approve = match[1] === 'a'
  const result = await reviewPayment(match[2], approve)
  if (!result) return answer('This payment was already reviewed')

  const outcome = approve ? `✅ Approved. Active until ${day(result.paid_until)}.` : '❌ Rejected.'
  // The decision is already saved, so an expired button must not make Telegram retry.
  await Promise.allSettled([
    answer(approve ? 'Approved' : 'Rejected'),
    message && bot('editMessageCaption', { chat_id: message.chat.id, message_id: message.message_id, caption: `${message.caption ?? ''}\n\n${outcome}` }),
  ])
}

export default async function webhook(request) {
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)
  try {
    if (!safeEqual(request.headers.get('x-telegram-bot-api-secret-token') ?? '', required('WEBHOOK_SECRET'))) return json({ error: 'unauthorized' }, 401)
    const update = await request.json()
    if (update.message) await onMessage(update.message)
    else if (update.callback_query) await onCallback(update.callback_query)
    return json({ ok: true })
  } catch (error) {
    // A non-200 answer makes Telegram retry.
    console.error(error)
    return json({ error: 'server_error' }, 500)
  }
}
