import { db } from '../db.js'
import { json, userRoute } from '../http.js'

export const KHQR_KEY = 'khqr'

/** The payment code the admin uploaded. Null means none, so the app falls back to /khqr.png. */
export default userRoute('GET', async () => json({ image: (await db.getSetting(KHQR_KEY))?.value ?? null }))
