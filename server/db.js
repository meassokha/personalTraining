/** Minimal Supabase REST client. Uses the secret key, so it must only ever run on the server. */
import { required } from './config.js'

async function request(path, { method = 'GET', body, prefer } = {}) {
  const key = required('SUPABASE_SECRET_KEY')
  const response = await fetch(`${required('SUPABASE_URL').replace(/\/$/, '')}/rest/v1/${path}`, {
    method,
    headers: { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json', ...(prefer && { prefer }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  if (!response.ok) {
    const error = new Error(`Database ${method} ${path.split('?')[0]} failed (${response.status}): ${text}`)
    error.status = response.status
    throw error
  }
  return text ? JSON.parse(text) : null
}

const rpc = (name, body) => request(`rpc/${name}`, { method: 'POST', body })
const representation = 'return=representation'
const one = (rows) => rows?.[0] ?? null
const id = (value) => encodeURIComponent(value)

export const db = {
  registerUser: (user, days) =>
    request('rpc/register_user', {
      method: 'POST',
      body: { p_telegram_id: user.id, p_first_name: user.first_name ?? '', p_username: user.username ?? null, p_language_code: user.language_code ?? null, p_trial_days: days },
    }),
  /** The updated user, or null if the free trial was already used. */
  startTrial: async (userId, days) => one(await rpc('start_trial', { p_telegram_id: userId, p_trial_days: days })),
  getSetting: async (key) => one(await request(`app_settings?key=eq.${id(key)}&select=value,updated_at`)),
  saveSetting: (key, value) => request('app_settings', { method: 'POST', prefer: 'resolution=merge-duplicates', body: { key, value, updated_at: new Date().toISOString() } }),
  deleteSetting: (key) => request(`app_settings?key=eq.${id(key)}`, { method: 'DELETE' }),
  getUser: async (userId) => one(await request(`users?telegram_id=eq.${id(userId)}&select=*`)),
  getState: async (userId) => one(await request(`user_state?telegram_id=eq.${id(userId)}&select=state,revision`)),
  /** Writes only if nobody else saved since `revision`. Returns the new revision, or null on conflict. */
  async saveState(userId, state, revision) {
    const rows = await request(`user_state?telegram_id=eq.${id(userId)}&revision=eq.${id(revision)}&select=revision`, {
      method: 'PATCH',
      prefer: representation,
      body: { state, revision: revision + 1, updated_at: new Date().toISOString() },
    })
    return one(rows)?.revision ?? null
  },
  pendingPayment: async (userId) => one(await request(`payments?telegram_id=eq.${id(userId)}&status=eq.pending&select=id,created_at`)),
  /** Returns null when the user already has a payment waiting for review. */
  async createPayment(userId, amountLabel, days) {
    try {
      return one(await request('payments', { method: 'POST', prefer: representation, body: { telegram_id: userId, amount_label: amountLabel, days } }))
    } catch (error) {
      if (error.status === 409) return null
      throw error
    }
  },
  setScreenshot: (paymentId, fileId) => request(`payments?id=eq.${id(paymentId)}`, { method: 'PATCH', body: { screenshot_file_id: fileId } }),
  deletePayment: (paymentId) => request(`payments?id=eq.${id(paymentId)}`, { method: 'DELETE' }),
  approvePayment: async (paymentId) => one(await request('rpc/approve_payment', { method: 'POST', body: { p_payment_id: paymentId } })),
  rejectPayment: async (paymentId) => one(await request('rpc/reject_payment', { method: 'POST', body: { p_payment_id: paymentId } })),

  checkPromo: (code, userId) => rpc('check_promo', { p_code: code, p_telegram_id: userId }),
  redeemDaysPromo: (code, userId) => rpc('redeem_days_promo', { p_code: code, p_telegram_id: userId }),
  /** The new payment, `{ error }` if the code cannot be used, or null when one is already waiting. */
  async createPromoPayment(code, userId, amountLabel, days) {
    try {
      return await rpc('create_promo_payment', { p_code: code, p_telegram_id: userId, p_amount_label: amountLabel, p_days: days })
    } catch (error) {
      if (error.status === 409) return null
      throw error
    }
  },

  stats: () => rpc('admin_stats', {}),
  listUsers: (filters) => request(`users?select=telegram_id,first_name,username,trial_ends_at,paid_until,trial_available,created_at,last_seen_at&order=created_at.desc&${filters}`),
  listPayments: (filters) => request(`payments?select=id,telegram_id,amount_label,days,promo_code,status,created_at,reviewed_at,users(first_name,username)&${filters}`),
  getPayment: async (paymentId) => one(await request(`payments?id=eq.${id(paymentId)}&select=screenshot_file_id`)),
  grant: async (userId, days, note) => one(await rpc('admin_grant', { p_telegram_id: userId, p_days: days, p_note: note })),
  revoke: async (userId, note) => one(await rpc('admin_revoke', { p_telegram_id: userId, p_note: note })),
  listPromos: () => request('promo_codes?select=*,promo_redemptions(count)&order=created_at.desc&limit=200'),
  /** Returns null if one of the codes already exists. */
  async createPromos(rows) {
    try {
      return await request('promo_codes', { method: 'POST', prefer: representation, body: rows })
    } catch (error) {
      if (error.status === 409) return null
      throw error
    }
  },
  setPromoActive: async (code, active) => one(await request(`promo_codes?code=eq.${id(code)}`, { method: 'PATCH', prefer: representation, body: { active } })),
}
