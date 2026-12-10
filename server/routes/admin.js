/**
 * Admin panel API, one function to stay within Vercel's limits.
 * GET ?view=overview|payments|users|promos|screenshot|khqr, POST { action, ... }.
 */
import { accessFor } from '../access.js'
import { required } from '../config.js'
import { db } from '../db.js'
import { isAdmin, json, readJson, userRoute } from '../http.js'
import { decodeJpeg } from '../image.js'
import { openButton, reviewPayment, subscriptionActive, tryToSay } from '../notify.js'
import { normaliseCode, randomCode } from '../promo.js'
import { bot } from '../telegram.js'
import { KHQR_KEY } from './khqr.js'

const PAGE = 30
const MAX_QR_BYTES = 1_000_000
// Only the KHQR upload needs a large body; every other action stays small.
const MAX_BODY = MAX_QR_BYTES * 1.4
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

const whole = (value, min, max) => Number.isInteger(value) && value >= min && value <= max
const text = (value) => String(value ?? '').trim().slice(0, 200)
const bad = (error = 'bad_request', status = 400) => json({ error }, status)

/** Builds the PostgREST filter for the user list. Only letters, digits, spaces and _ reach the search. */
export function userFilters(search, status, offset, now = new Date().toISOString()) {
  const all = []
  const term = search.replace(/[^\p{L}\p{M}\p{N}_ ]/gu, '').trim().slice(0, 40)
  if (term) {
    const any = [`first_name.ilike.*${term}*`, `username.ilike.*${term}*`]
    if (/^\d{1,15}$/.test(term)) any.push(`telegram_id.eq.${term}`)
    all.push(`or(${any.join(',')})`)
  }
  const unpaid = `or(paid_until.is.null,paid_until.lte.${now})`
  if (status === 'active') all.push(`paid_until.gt.${now}`)
  if (status === 'trial') all.push(unpaid, `trial_ends_at.gt.${now}`)
  if (status === 'expired') all.push(unpaid, `trial_ends_at.lte.${now}`, 'trial_available.is.false')
  const params = new URLSearchParams({ limit: String(PAGE + 1), offset: String(offset) })
  if (all.length) params.set('and', `(${all.join(',')})`)
  return params.toString()
}

async function screenshot(paymentId) {
  const payment = UUID.test(paymentId) ? await db.getPayment(paymentId) : null
  if (!payment?.screenshot_file_id) return bad('not_found', 404)
  const file = await bot('getFile', { file_id: payment.screenshot_file_id })
  // This URL contains the bot token, so the image is passed through instead of linked.
  const image = await fetch(`https://api.telegram.org/file/bot${required('BOT_TOKEN')}/${file.file_path}`)
  if (!image.ok) return bad('not_found', 404)
  return new Response(image.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, no-store' } })
}

const views = {
  overview: async () => json({ stats: await db.stats() }),
  async payments(query) {
    const pending = query.get('status') !== 'reviewed'
    const filters = pending ? 'status=eq.pending&order=created_at.asc&limit=100' : 'status=neq.pending&order=reviewed_at.desc&limit=50'
    return json({ payments: await db.listPayments(filters) })
  },
  async users(query) {
    const offset = Math.max(0, Number.parseInt(query.get('offset'), 10) || 0)
    const rows = await db.listUsers(userFilters(query.get('search') ?? '', query.get('status'), offset))
    return json({ users: rows.slice(0, PAGE).map((u) => ({ ...u, access: accessFor(u) })), more: rows.length > PAGE })
  },
  async promos() {
    const rows = await db.listPromos()
    return json({ promos: rows.map(({ promo_redemptions: used, ...p }) => ({ ...p, uses: used?.[0]?.count ?? 0 })) })
  },
  screenshot: (query) => screenshot(query.get('id') ?? ''),
  async khqr() {
    const saved = await db.getSetting(KHQR_KEY)
    return json({ image: saved?.value ?? null, updatedAt: saved?.updated_at ?? null })
  },
}

const actions = {
  async setKhqr({ image }) {
    if (!decodeJpeg(image, MAX_QR_BYTES)) return bad('bad_image')
    await db.saveSetting(KHQR_KEY, image)
    return json({ ok: true })
  },
  async removeKhqr() {
    await db.deleteSetting(KHQR_KEY)
    return json({ ok: true })
  },
  async review({ paymentId, approve }) {
    if (!UUID.test(paymentId) || typeof approve !== 'boolean') return bad()
    const result = await reviewPayment(paymentId, approve)
    return result ? json({ notified: result.notified }) : bad('already_reviewed', 409)
  },
  async grant({ userId, days, note }) {
    if (!Number.isSafeInteger(userId) || !whole(days, 1, 730)) return bad()
    const result = await db.grant(userId, days, text(note))
    if (!result) return bad('not_found', 404)
    return json({ notified: await subscriptionActive(userId, result.paid_until) })
  },
  async revoke({ userId, note }) {
    if (!Number.isSafeInteger(userId)) return bad()
    if (!(await db.revoke(userId, text(note)))) return bad('not_found', 404)
    return json({ notified: await tryToSay(userId, 'Your subscription has been deactivated. Contact support if you think this is a mistake.', openButton('Subscription', '/subscribe')) })
  },
  async createPromos({ kind, value, count = 1, code, maxUses = null, expiresInDays = null, note }) {
    const limit = kind === 'days' ? 730 : kind === 'percent' ? 99 : 0
    if (!whole(value, 1, limit) || !whole(count, 1, 50)) return bad()
    if (maxUses !== null && !whole(maxUses, 1, 100_000)) return bad()
    if (expiresInDays !== null && !whole(expiresInDays, 1, 3650)) return bad()
    const custom = code ? normaliseCode(code) : null
    if (code && (!custom || count !== 1)) return bad('bad_code')
    const expires_at = expiresInDays ? new Date(Date.now() + expiresInDays * 86_400_000).toISOString() : null
    const rows = Array.from({ length: count }, () => ({ code: custom ?? randomCode(), kind, value, max_uses: maxUses, expires_at, note: text(note) }))
    const created = await db.createPromos(rows)
    return created ? json({ codes: created.map((p) => p.code) }) : bad('code_exists', 409)
  },
  async setPromoActive({ code, active }) {
    if (!normaliseCode(code) || typeof active !== 'boolean') return bad()
    return (await db.setPromoActive(normaliseCode(code), active)) ? json({ ok: true }) : bad('not_found', 404)
  },
}

export default userRoute(['GET', 'POST'], async (request, telegramUser) => {
  if (!isAdmin(telegramUser.id)) return bad('forbidden', 403)
  if (request.method === 'GET') {
    const query = new URL(request.url, 'http://localhost').searchParams
    const view = query.get('view')
    return Object.hasOwn(views, view) ? views[view](query) : bad()
  }
  const { body, tooLarge } = await readJson(request, MAX_BODY)
  if (tooLarge) return bad('too_large', 413)
  return body && Object.hasOwn(actions, body.action) ? actions[body.action](body) : bad()
})
