import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'

const ERRORS = {
  already_reviewed: 'This payment was already reviewed.',
  code_exists: 'That code already exists. Choose another.',
  bad_code: 'A custom code needs 4–20 letters or numbers, and only one can be created at a time.',
  bad_request: 'Check the values and try again.',
  forbidden: 'This Telegram account is not the admin.',
  unauthorized: 'Your sign-in expired. Close the app and open it again.',
  not_found: 'That record no longer exists.',
  bad_image: 'That file could not be used as an image.',
  too_large: 'That image is too large. Use a smaller one.',
}

export const errorText = (error) => ERRORS[error.code] ?? 'Something went wrong. Please try again.'

/** Loads one admin view, and reloads it when the path changes. */
export function useAdminData(path) {
  const [result, setResult] = useState({ path: null, data: null, error: null })
  const latest = useRef(0)
  const reload = useCallback(async () => {
    const request = ++latest.current
    try {
      const data = await api(path)
      if (request === latest.current) setResult({ path, data, error: null })
    } catch (e) {
      if (request === latest.current) setResult({ path, data: null, error: errorText(e) })
    }
  }, [path])
  useEffect(() => {
    reload()
  }, [reload])
  // Never show one list's rows under another list's filter.
  const current = result.path === path
  return { data: current ? result.data : null, error: current ? result.error : null, loading: !current, reload }
}

/** Runs an admin action and keeps the message to show afterwards. */
export function useAdminAction(after) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)
  const act = async (body, success) => {
    setBusy(true)
    setMessage(null)
    try {
      const result = await api('admin', { method: 'POST', body })
      const warning = result.notified === false ? ' The Telegram message to the user could not be delivered.' : ''
      setMessage({ tone: 'accent', text: `${success}${warning}` })
      return result
    } catch (e) {
      setMessage({ tone: 'bad', text: errorText(e) })
      return null
    } finally {
      setBusy(false)
      await after?.()
    }
  }
  return { act, busy, message }
}
