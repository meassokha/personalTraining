import { accessFor } from '../access.js'
import { trialDays } from '../config.js'
import { db } from '../db.js'
import { json, userRoute } from '../http.js'

/** Starts the one-time free trial, after the user has chosen it. */
export default userRoute('POST', async (request, telegramUser) => {
  await db.registerUser(telegramUser, trialDays())
  const user = await db.startTrial(telegramUser.id, trialDays())
  return user ? json({ access: accessFor(user) }) : json({ error: 'trial_used' }, 409)
})
