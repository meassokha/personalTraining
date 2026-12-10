import { useId } from 'react'

// Drawn as SVG because Windows has no flag emoji.
const FLAGS = {
  en: (
    <>
      <path fill="#012169" d="M0 0h24v24H0z" />
      <path stroke="#fff" strokeWidth="5" d="M0 0l24 24M24 0L0 24" />
      <path stroke="#c8102e" strokeWidth="2" d="M0 0l24 24M24 0L0 24" />
      <path stroke="#fff" strokeWidth="8" d="M12 0v24M0 12h24" />
      <path stroke="#c8102e" strokeWidth="4.5" d="M12 0v24M0 12h24" />
    </>
  ),
  km: (
    <>
      <path fill="#032ea1" d="M0 0h24v24H0z" />
      <path fill="#e00025" d="M0 6h24v12H0z" />
      <path fill="#fff" d="M5 16.5h14V15h-1.5v-3l-1-1.5-1 1.5V13h-2V10L12 7.5 10.5 10v3h-2v-1.5l-1-1.5-1 1.5v3H5z" />
    </>
  ),
  zh: (
    <>
      <path fill="#de2910" d="M0 0h24v24H0z" />
      <path fill="#ffde00" d="M8 4.5l1.3 3.9h4.1l-3.3 2.5 1.3 3.9L8 12.4l-3.4 2.4 1.3-3.9-3.3-2.5h4.1z" />
      <g fill="#ffde00"><circle cx="15" cy="5.5" r="1.1" /><circle cx="17.5" cy="8.5" r="1.1" /><circle cx="17.5" cy="12.5" r="1.1" /><circle cx="15" cy="15.5" r="1.1" /></g>
    </>
  ),
}

/** A round flag standing for a language. */
export function Flag({ language, className = 'size-6' }) {
  const clip = useId()
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <clipPath id={clip}><circle cx="12" cy="12" r="12" /></clipPath>
      <g clipPath={`url(#${clip})`}>{FLAGS[language] ?? FLAGS.en}</g>
      <circle cx="12" cy="12" r="11.5" fill="none" stroke="currentColor" strokeOpacity="0.25" />
    </svg>
  )
}
