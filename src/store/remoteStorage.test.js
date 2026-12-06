import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRemoteStorage } from './remoteStorage'

const memory = () => {
  const data = new Map()
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) }
}
const make = (options = {}) => {
  const send = options.send ?? vi.fn(async ({ revision }) => ({ revision: revision + 1 }))
  const store = options.store ?? memory()
  return { send, store, storage: createRemoteStorage({ userId: 42, state: { n: 1 }, revision: 3, legacy: { load: () => null }, ...options, send, store }) }
}

describe('remote storage', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('uploads once after a burst of changes', async () => {
    const { storage, send } = make()
    storage.save({ n: 2 })
    storage.save({ n: 3 })
    await vi.advanceTimersByTimeAsync(2000)
    expect(send).toHaveBeenCalledTimes(1)
    expect(send.mock.calls[0][0]).toEqual({ state: { n: 3 }, revision: 3 })
  })
  it('keeps unsent changes for next time unless the server moved on', async () => {
    const offline = vi.fn(async () => { throw new TypeError('offline') })
    const first = make({ send: offline })
    first.storage.save({ n: 9 })
    await vi.advanceTimersByTimeAsync(2000)
    expect(first.storage.getStatus()).toBe('offline')
    expect(make({ store: first.store }).storage.load()).toEqual({ n: 9 })
    expect(make({ store: first.store, revision: 4 }).storage.load()).toEqual({ n: 1 })
  })
  it('stops after a conflict', async () => {
    const send = vi.fn(async () => { throw Object.assign(new Error(), { status: 409 }) })
    const { storage } = make({ send })
    storage.save({ n: 2 })
    await vi.advanceTimersByTimeAsync(2000)
    storage.save({ n: 3 })
    await vi.advanceTimersByTimeAsync(60_000)
    expect(send).toHaveBeenCalledTimes(1)
    expect(storage.getStatus()).toBe('conflict')
  })
  it('carries over old device data to one account only', () => {
    const store = memory()
    const legacy = { load: () => ({ n: 7 }) }
    expect(make({ store, legacy, state: null, revision: 0 }).storage.load()).toEqual({ n: 7 })
    expect(make({ store, legacy, state: null, revision: 0, userId: 43 }).storage.load()).toBeNull()
  })
})
