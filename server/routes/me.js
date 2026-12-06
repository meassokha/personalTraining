import { accessFor } from '../access.js'
import { billing, trialDays } from '../config.js'
import { db } from '../db.js'
import { json, userRoute } from '../http.js'

/** Signs the user in (starting the one-time trial on first visit) and returns their data. */
export default userRoute('GET', async (request, telegramUser) => {
  const user = await db.registerUser(telegramUser, trialDays())
  const [saved, pending] = await Promise.all([db.getState(telegramUser.id), db.pendingPayment(telegramUser.id)])
  return json({
    user: { id: user.telegram_id, firstName: user.first_name },
    access: accessFor(user),
    billing: billing(),
    pendingPayment: Boolean(pending),
    // Only decides whether to show the panel; every admin request is checked again.
    isAdmin: String(telegramUser.id) === process.env.ADMIN_TELEGRAM_ID?.trim(),
    state: saved?.state ?? null,
    revision: saved?.revision ?? 0,
  })
})
