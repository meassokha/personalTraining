import { required } from './config.js'
import { verifyInitData } from './telegram.js'

export const json = (data, status = 200) => Response.json(data, { status, headers: { 'cache-control': 'no-store' } })

/** The one Telegram account that may manage subscriptions. */
export const isAdmin = (userId) => String(userId) === required('ADMIN_TELEGRAM_ID')

/**
 * Wraps a handler for the given method or methods. The caller's identity comes only from the
 * signed Telegram launch data in the Authorization header: `tma <initData>`.
 */
export const userRoute = (methods, handler) => async (request) => {
  if (![methods].flat().includes(request.method)) return json({ error: 'method_not_allowed' }, 405)
  try {
    const [scheme, initData] = (request.headers.get('authorization') ?? '').split(/ (.*)/s)
    const user = scheme === 'tma' && initData ? verifyInitData(initData, required('BOT_TOKEN')) : null
    if (!user) return json({ error: 'unauthorized' }, 401)
    return await handler(request, user)
  } catch (error) {
    console.error(error)
    return json({ error: 'server_error' }, 500)
  }
}

export async function readJson(request, maxBytes) {
  const text = await request.text()
  if (Buffer.byteLength(text) > maxBytes) return { tooLarge: true }
  try {
    return { body: JSON.parse(text) }
  } catch {
    return {}
  }
}
