import { formatDate } from '../lib/utils'

export const date = (iso) => formatDate(new Date(iso), { day: 'numeric', month: 'short', year: 'numeric' })

export const dateTime = (iso) => formatDate(new Date(iso), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export const personName = (user, telegramId) => user?.first_name || (user?.username ? `@${user.username}` : `User ${telegramId}`)
