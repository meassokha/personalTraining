/**
 * Storage adapter for signed-in users. Same load / save / clear shape as the local one:
 * changes are cached on the device at once and uploaded after a short pause.
 */
import { localStorageAdapter } from './storage'

const SAVE_DELAY = 2000
const RETRY_DELAY = 15_000
const PREFIX = 'my-resistance-coach/v1'

const read = (store, key) => {
  try {
    return JSON.parse(store.getItem(key))
  } catch {
    return null
  }
}
const write = (store, key, value) => {
  try {
    if (value === null) store.removeItem(key)
    else store.setItem(key, JSON.stringify(value))
  } catch {
    // The cache is a convenience; the server copy is the one that counts.
  }
}

export function createRemoteStorage({ userId, state, revision: serverRevision, send, store = window.localStorage, legacy = localStorageAdapter }) {
  const cacheKey = `${PREFIX}/tg-${userId}`
  const migratedKey = `${PREFIX}/migrated`
  const cached = read(store, cacheKey)

  let revision = serverRevision
  let synced = state ? JSON.stringify(state) : null
  let current = state
  // Unsent changes from last time win only if nothing else was saved in between.
  if (cached?.dirty && cached.revision === serverRevision) current = cached.state
  else if (!state && !read(store, migratedKey)) {
    // First sign-in: carry over what this device saved before accounts existed.
    current = legacy.load()
    if (current) write(store, migratedKey, userId)
  }

  let status = 'saved'
  let timer = null
  let sending = false
  let stopped = false
  const listeners = new Set()
  const setStatus = (next) => {
    if (next === status) return
    status = next
    listeners.forEach((listener) => listener())
  }
  const cache = () => write(store, cacheKey, { state: current, revision, dirty: JSON.stringify(current) !== synced })
  const schedule = (delay) => {
    clearTimeout(timer)
    timer = setTimeout(flush, delay)
  }

  async function flush({ keepalive = false } = {}) {
    clearTimeout(timer)
    if (sending || stopped || !current) return
    const text = JSON.stringify(current)
    if (text === synced) return
    sending = true
    let retry = null
    try {
      // Browsers only allow small bodies on requests that outlive the page.
      const result = await send({ state: JSON.parse(text), revision }, { keepalive: keepalive && text.length < 60_000 })
      revision = result.revision
      synced = text
      cache()
      setStatus('saved')
      if (JSON.stringify(current) !== synced) retry = SAVE_DELAY
    } catch (error) {
      if (error.status === 409) {
        stopped = true
        write(store, cacheKey, null)
        setStatus('conflict')
      } else if (error.status === 413) {
        stopped = true
        setStatus('too_large')
      } else if (error.status === 402) setStatus('expired')
      else if (error.status === 401) setStatus('signed_out')
      else {
        setStatus('offline')
        retry = RETRY_DELAY
      }
    } finally {
      sending = false
    }
    if (retry) schedule(retry)
  }

  return {
    load: () => current,
    save(next) {
      current = next
      if (!stopped) {
        cache()
        schedule(SAVE_DELAY)
      }
      return true
    },
    clear() {
      write(store, cacheKey, null)
    },
    flush,
    getStatus: () => status,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
