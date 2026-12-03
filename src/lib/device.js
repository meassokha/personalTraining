import { useEffect, useState } from 'react'

let audio = null

/** Must be called from a user gesture at least once so mobile browsers allow later beeps. */
export function primeAudio() {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)()
    if (audio.state === 'suspended') audio.resume()
  } catch {
    audio = null
  }
}

export function beep() {
  if (!audio) return
  ;[0, 0.22, 0.44].forEach((at, i) => {
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.frequency.value = i === 2 ? 1175 : 880
    gain.gain.setValueAtTime(0.2, audio.currentTime + at)
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + at + 0.18)
    osc.connect(gain).connect(audio.destination)
    osc.start(audio.currentTime + at)
    osc.stop(audio.currentTime + at + 0.2)
  })
}

export const buzz = () => navigator.vibrate?.([200, 100, 200])

export function useNow(active, interval = 250) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return undefined
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), interval)
    return () => clearInterval(id)
  }, [active, interval])
  return now
}

export function useWakeLock(enabled) {
  useEffect(() => {
    if (!enabled || !navigator.wakeLock) return undefined
    let lock = null
    let cancelled = false
    const request = async () => {
      try {
        const next = await navigator.wakeLock.request('screen')
        if (cancelled) next.release()
        else lock = next
      } catch {
        /* The browser may refuse, for example on low battery. */
      }
    }
    const onVisible = () => document.visibilityState === 'visible' && request()
    request()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      lock?.release().catch(() => {})
    }
  }, [enabled])
}
