import { useCallback, useSyncExternalStore } from 'react'
import { useStore } from '../store/store'
import { PATTERNS, TEXT } from './translations'

export const LANGUAGES = [
  { id: 'en', name: 'English', short: 'EN' },
  { id: 'km', name: 'ភាសាខ្មែរ', short: 'ខ្មែរ' },
  { id: 'zh', name: '中文', short: '中文' },
]

export const isLanguage = (id) => LANGUAGES.some((l) => l.id === id)

/** Best first guess for a new user: the language Telegram or the browser reports. */
export function guessLanguage(code) {
  const base = String(code ?? '').toLowerCase().slice(0, 2)
  return isLanguage(base) ? base : 'en'
}

const fill = (text, vars) => (vars ? text.replace(/\{(\w+)\}/g, (whole, key) => String(vars[key] ?? whole)) : text)

/**
 * Translates an English UI string. Unknown text is returned as written, so a missing
 * translation never breaks a screen. `{name}` placeholders are filled from `vars`.
 */
export function translate(language, text, vars) {
  if (language === 'en' || typeof text !== 'string') return fill(text, vars)
  const entry = TEXT[text]
  if (entry?.[language]) return fill(entry[language], vars)
  for (const [pattern, forms] of PATTERNS) {
    const match = pattern.exec(text)
    const make = match && forms[language]
    if (make) return make(match.slice(1), (part) => translate(language, part))
  }
  return fill(text, vars)
}

// A copy of the chosen language lives outside the app data so screens shown before it loads
// (sign-in errors, the subscription screen of an expired account) can use it too.
const KEY = 'coach-language'
const listeners = new Set()
const readSaved = () => {
  try {
    const value = localStorage.getItem(KEY)
    return isLanguage(value) ? value : 'en'
  } catch {
    return 'en'
  }
}

export function saveLanguage(language) {
  if (!isLanguage(language) || readSaved() === language) return
  try {
    localStorage.setItem(KEY, language)
  } catch {
    // Storage can be unavailable; the choice then lasts until the page closes.
  }
  listeners.forEach((fn) => fn())
}

const subscribe = (fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function useLanguage() {
  const saved = useSyncExternalStore(subscribe, readSaved)
  const stored = useStore()?.state.settings.language
  return isLanguage(stored) ? stored : saved
}

export function useT() {
  const language = useLanguage()
  return useCallback((text, vars) => translate(language, text, vars), [language])
}
