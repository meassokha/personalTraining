import { createHmac } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { accessFor } from './access.js'
import { discountLabel, normaliseCode, randomCode } from './promo.js'
import admin, { userFilters } from './routes/admin.js'
import promo from './routes/promo.js'
import payment from './routes/payment.js'
import state from './routes/state.js'
import trial from './routes/trial.js'
import webhook from './routes/webhook.js'
import { verifyInitData } from './telegram.js'

const TOKEN = '123:TEST'
const NOW = Date.now()
const days = (n) => new Date(NOW + n * 86_400_000).toISOString()

function signed(authDate = Math.floor(NOW / 1000), token = TOKEN) {
  const fields = { auth_date: String(authDate), query_id: 'q', user: JSON.stringify({ id: 42, first_name: 'Test' }) }
  const check = Object.entries(fields).map(([k, v]) => `${k}=${v}`).sort().join('\n')
  const secret = createHmac('sha256', 'WebAppData').update(token).digest()
  return new URLSearchParams({ ...fields, hash: createHmac('sha256', secret).update(check).digest('hex') }).toString()
}

let calls
let replies
beforeEach(() => {
  Object.assign(process.env, { BOT_TOKEN: TOKEN, WEBHOOK_SECRET: 'hook', ADMIN_TELEGRAM_ID: '1', APP_URL: 'https://app.test', SUPABASE_URL: 'https://db.test', SUPABASE_SECRET_KEY: 'k', SUBSCRIPTION_PRICE: '$5', SUBSCRIPTION_YEARLY_PRICE: '$50' })
  calls = []
  replies = {}
  vi.stubGlobal('fetch', async (url, init) => {
    const database = url.startsWith('https://db.test')
    const name = database ? `${init.method} ${url.split('/rest/v1/')[1].split('?')[0]}` : url.split('/').pop()
    calls.push({ name, url, init })
    return Response.json(database ? (replies[name] ?? []) : { ok: true, result: replies[name] ?? {} })
  })
})
afterEach(() => vi.unstubAllGlobals())

const names = () => calls.map((c) => c.name)

describe('launch data', () => {
  it('accepts data signed with the bot token', () => expect(verifyInitData(signed(), TOKEN)?.id).toBe(42))
  it('rejects another token, a changed user and old data', () => {
    expect(verifyInitData(signed(undefined, '999:OTHER'), TOKEN)).toBeNull()
    expect(verifyInitData(signed().replace('42', '43'), TOKEN)).toBeNull()
    expect(verifyInitData(signed(Math.floor(NOW / 1000) - 90_000), TOKEN)).toBeNull()
    expect(verifyInitData('', TOKEN)).toBeNull()
  })
})

describe('access', () => {
  it('moves from trial to paid to expired', () => {
    expect(accessFor({ trial_ends_at: days(0), trial_available: true }, NOW).status).toBe('new')
    expect(accessFor({ trial_ends_at: days(30) }, NOW)).toMatchObject({ status: 'trial', daysLeft: 30 })
    expect(accessFor({ trial_ends_at: days(-1), paid_until: days(10) }, NOW)).toMatchObject({ status: 'active', daysLeft: 10 })
    expect(accessFor({ trial_ends_at: days(-40), paid_until: days(-2) }, NOW)).toMatchObject({ status: 'expired', daysLeft: 0, until: days(-2) })
  })
})

const request = (method, body, auth = `tma ${signed()}`) => new Request('https://app.test/api', { method, headers: { authorization: auth }, body: JSON.stringify(body) })
const appState = { version: 1, profile: {}, plans: [], sessions: [] }

describe('saving data', () => {
  it('refuses unsigned requests without touching the database', async () => {
    expect((await state(request('PUT', {}, 'tma user=1&hash=00'))).status).toBe(401)
    expect(calls).toHaveLength(0)
  })
  it('saves for a user with access, only under their own id', async () => {
    replies['GET users'] = [{ trial_ends_at: days(3) }]
    replies['PATCH user_state'] = [{ revision: 5 }]
    const response = await state(request('PUT', { state: appState, revision: 4 }))
    expect(await response.json()).toEqual({ revision: 5 })
    expect(calls.at(-1).url).toContain('telegram_id=eq.42&revision=eq.4')
  })
  it('blocks an expired user and reports a stale revision', async () => {
    replies['GET users'] = [{ trial_ends_at: days(-1) }]
    expect((await state(request('PUT', { state: appState, revision: 0 }))).status).toBe(402)
    replies['GET users'] = [{ trial_ends_at: days(1) }]
    expect((await state(request('PUT', { state: appState, revision: 0 }))).status).toBe(409)
  })
})

describe('free trial', () => {
  it('starts only when asked, and only once', async () => {
    replies['POST rpc/start_trial'] = [{ trial_ends_at: days(30) }]
    expect((await (await trial(request('POST', {}))).json()).access.status).toBe('trial')
    replies['POST rpc/start_trial'] = []
    expect((await trial(request('POST', {}))).status).toBe(409)
  })
  it('lets a new user save their details but no training data', async () => {
    replies['GET users'] = [{ trial_ends_at: days(0), trial_available: true }]
    replies['PATCH user_state'] = [{ revision: 1 }]
    expect((await state(request('PUT', { state: appState, revision: 0 }))).status).toBe(200)
    expect((await state(request('PUT', { state: { ...appState, plans: [{}] }, revision: 0 }))).status).toBe(402)
  })
})

describe('payment upload', () => {
  const image = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xe0]).toString('base64')}`
  it('sends the screenshot to the admin', async () => {
    replies['POST payments'] = [{ id: '11111111-2222-3333-4444-555555555555' }]
    replies.sendPhoto = { photo: [{ file_id: 'f' }] }
    expect((await payment(request('POST', { image }))).status).toBe(200)
    const form = calls.find((c) => c.name === 'sendPhoto').init.body
    expect(form.get('chat_id')).toBe('1')
    expect(form.get('reply_markup')).toContain('pay:a:11111111')
  })
  it('takes the yearly price and length from the server', async () => {
    replies['POST payments'] = [{ id: '11111111-2222-3333-4444-555555555555' }]
    replies.sendPhoto = { photo: [{ file_id: 'f' }] }
    await payment(request('POST', { image, plan: 'yearly' }))
    expect(JSON.parse(calls.find((c) => c.name === 'POST payments').init.body)).toMatchObject({ amount_label: '$50', days: 365 })
    expect((await payment(request('POST', { image, plan: 'forever' }))).status).toBe(400)
  })
  it('rejects a file that is not a JPEG', async () => {
    expect((await payment(request('POST', { image: 'data:image/jpeg;base64,aGVsbG8=' }))).status).toBe(400)
    expect(calls).toHaveLength(0)
  })
})

describe('webhook', () => {
  const update = (body, secret = 'hook') => new Request('https://app.test/api/telegram/webhook', { method: 'POST', headers: { 'x-telegram-bot-api-secret-token': secret }, body: JSON.stringify(body) })
  const press = (from) => ({ callback_query: { id: 'c', from: { id: from }, data: 'pay:a:11111111-2222-3333-4444-555555555555', message: { chat: { id: 1 }, message_id: 9, caption: 'x' } } })

  it('rejects a wrong secret', async () => {
    expect((await webhook(update(press(1), 'nope'))).status).toBe(401)
    expect(calls).toHaveLength(0)
  })
  it('lets only the admin approve', async () => {
    await webhook(update(press(42)))
    expect(names()).toEqual(['answerCallbackQuery'])
  })
  it('approves and tells the user', async () => {
    replies['POST rpc/approve_payment'] = [{ telegram_id: 42, paid_until: days(30) }]
    await webhook(update(press(1)))
    expect(names()).toEqual(['POST rpc/approve_payment', 'sendMessage', 'answerCallbackQuery', 'editMessageCaption'])
  })
  it('does not apply a reviewed payment again', async () => {
    await webhook(update(press(1)))
    expect(names()).toEqual(['POST rpc/approve_payment', 'answerCallbackQuery'])
  })
})

describe('promo codes', () => {
  it('normalises typed codes and generates usable ones', () => {
    expect(normaliseCode(' new-year 27 ')).toBe('NEWYEAR27')
    expect(normaliseCode('a!')).toBeNull()
    expect(normaliseCode(randomCode())).toHaveLength(8)
  })
  it('discounts price labels in their own style', () => {
    expect(discountLabel('$5.00', 20)).toBe('$4.00')
    expect(discountLabel('20,000 KHR', 25)).toBe('15,000 KHR')
    expect(discountLabel('$5', 50)).toBe('$2.50')
    expect(discountLabel('free', 10)).toBeNull()
  })
  it('redeems a free-days code at once', async () => {
    replies['POST rpc/check_promo'] = { kind: 'days', value: 14 }
    replies['POST rpc/redeem_days_promo'] = { kind: 'days', value: 14 }
    expect(await (await promo(request('POST', { code: 'gift14' }))).json()).toEqual({ kind: 'days', days: 14 })
  })
  it('works out the discounted payment on the server', async () => {
    replies['POST rpc/check_promo'] = { kind: 'percent', value: 40 }
    replies['POST rpc/create_promo_payment'] = { id: '11111111-2222-3333-4444-555555555555', promo_code: 'SAVE40' }
    replies.sendPhoto = { photo: [{ file_id: 'f' }] }
    const image = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xe0]).toString('base64')}`
    expect((await payment(request('POST', { image, promoCode: 'save40', price: '$0' }))).status).toBe(200)
    expect(JSON.parse(calls.find((c) => c.name === 'POST rpc/create_promo_payment').init.body).p_amount_label).toBe('$3')
  })
})

describe('admin panel', () => {
  const get = (query) => new Request(`https://app.test/api/admin?${query}`, { headers: { authorization: `tma ${signed()}` } })

  it('is closed to everyone but the admin', async () => {
    expect((await admin(get('view=users'))).status).toBe(403)
    expect((await admin(request('POST', { action: 'grant', userId: 42, days: 30 }))).status).toBe(403)
    expect(calls).toHaveLength(0)
  })
  it('activates a user and tells them', async () => {
    process.env.ADMIN_TELEGRAM_ID = '42'
    replies['POST rpc/admin_grant'] = [{ paid_until: days(30) }]
    expect(await (await admin(request('POST', { action: 'grant', userId: 7, days: 30 }))).json()).toEqual({ notified: true })
    expect(names()).toEqual(['POST rpc/admin_grant', 'sendMessage'])
  })
  it('validates input', async () => {
    process.env.ADMIN_TELEGRAM_ID = '42'
    for (const body of [{ action: 'grant', userId: 7, days: 100000 }, { action: 'createPromos', kind: 'percent', value: 100 }, { action: 'constructor' }, { action: 'review', paymentId: 'x', approve: true }]) {
      expect((await admin(request('POST', body))).status).toBe(400)
    }
    expect((await admin(get('view=toString'))).status).toBe(400)
    expect(calls).toHaveLength(0)
  })
  it('creates a batch of codes', async () => {
    process.env.ADMIN_TELEGRAM_ID = '42'
    replies['POST promo_codes'] = [{ code: 'A' }, { code: 'B' }]
    await admin(request('POST', { action: 'createPromos', kind: 'days', value: 7, count: 2, maxUses: 1 }))
    expect(JSON.parse(calls[0].init.body)).toHaveLength(2)
  })
  it('stores only a JPEG as the KHQR', async () => {
    process.env.ADMIN_TELEGRAM_ID = '42'
    expect((await admin(request('POST', { action: 'setKhqr', image: 'data:image/jpeg;base64,aGVsbG8=' }))).status).toBe(400)
    expect(calls).toHaveLength(0)
    await admin(request('POST', { action: 'setKhqr', image: `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xe0]).toString('base64')}` }))
    expect(names()).toEqual(['POST app_settings'])
  })
  it('keeps filter syntax out of the user search', () => {
    const filter = new URLSearchParams(userFilters('a),paid_until.gt.0,(*', 'all', 0)).get('and')
    expect(filter).toBe('(or(first_name.ilike.*apaid_untilgt0*,username.ilike.*apaid_untilgt0*))')
  })
})
