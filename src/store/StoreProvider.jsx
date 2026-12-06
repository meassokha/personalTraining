import { useCallback, useEffect, useMemo, useState } from 'react'
import { localStorageAdapter } from './storage'
import { hydrate, initialState } from './actions'
import { saveLanguage } from '../i18n/i18n'
import { setLocale } from '../lib/utils'
import { StoreContext } from './store'

export function StoreProvider({ children, storage = localStorageAdapter }) {
  const [state, setState] = useState(() => hydrate(storage.load()))
  const [saveFailed, setSaveFailed] = useState(false)

  useEffect(() => {
    setSaveFailed(!storage.save(state))
  }, [state, storage])

  useEffect(() => {
    document.documentElement.classList.toggle('light', state.settings.theme === 'light')
  }, [state.settings.theme])

  // Set during render so dates drawn in this same render already use the new language.
  setLocale(state.settings.language)
  useEffect(() => {
    document.documentElement.lang = state.settings.language ?? 'en'
    saveLanguage(state.settings.language)
  }, [state.settings.language])

  /** run(action, ...args) applies a pure action from ./actions. */
  const run = useCallback((action, ...args) => setState((s) => action(s, ...args)), [])
  const replaceState = useCallback((raw) => setState(hydrate(raw)), [])
  const reset = useCallback(() => {
    storage.clear()
    setState(initialState())
  }, [storage])

  const value = useMemo(() => ({ state, run, replaceState, reset, saveFailed }), [state, run, replaceState, reset, saveFailed])
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}
