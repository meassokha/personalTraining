import { accessFor } from '../access.js'
import { db } from '../db.js'
import { json, readJson, userRoute } from '../http.js'

// Vercel rejects request bodies above 4.5 MB.
export const MAX_STATE_BYTES = 4_000_000

const isState = (s) => s?.version === 1 && typeof s.profile === 'object' && Array.isArray(s.plans) && Array.isArray(s.sessions)

export default userRoute('PUT', async (request, telegramUser) => {
  const { body, tooLarge } = await readJson(request, MAX_STATE_BYTES)
  if (tooLarge) return json({ error: 'too_large' }, 413)
  if (!isState(body?.state) || !Number.isInteger(body.revision)) return json({ error: 'bad_request' }, 400)
  const user = await db.getUser(telegramUser.id)
  const status = user && accessFor(user).status
  // Before choosing the trial or a plan, only the personal details from onboarding can be saved.
  const onboarding = status === 'new' && !body.state.plans.length && !body.state.sessions.length
  if (!status || status === 'expired' || (status === 'new' && !onboarding)) return json({ error: 'subscription_required' }, 402)
  const revision = await db.saveState(telegramUser.id, body.state, body.revision)
  return revision === null ? json({ error: 'conflict' }, 409) : json({ revision })
})
