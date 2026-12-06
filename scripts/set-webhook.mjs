/** Points the Telegram bot at the deployed webhook. Run: npm run webhook:set */
import { required } from '../server/config.js'
import { bot } from '../server/telegram.js'

const url = `${required('APP_URL').replace(/\/$/, '')}/api/telegram/webhook`
await bot('setWebhook', { url, secret_token: required('WEBHOOK_SECRET'), allowed_updates: ['message', 'callback_query'] })
await bot('setMyCommands', { commands: [{ command: 'start', description: 'Open my coach' }, { command: 'status', description: 'Check my subscription' }] })
const info = await bot('getWebhookInfo', {})
console.log(`Webhook set to ${info.url}`)
if (info.last_error_message) console.log(`Last delivery error: ${info.last_error_message}`)
