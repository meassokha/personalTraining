/**
 * Persistence adapter. The app only uses load / save / clear, so a Supabase (or other) adapter
 * with the same shape can replace this without touching the UI.
 */
const KEY = 'my-resistance-coach/v1'

export const localStorageAdapter = {
  load() {
    try {
      const raw = window.localStorage.getItem(KEY)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  },
  save(state) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state))
      return true
    } catch {
      return false
    }
  },
  clear() {
    window.localStorage.removeItem(KEY)
  },
}
