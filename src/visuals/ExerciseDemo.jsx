import { Component, lazy, Suspense, useState } from 'react'
import { Box, Images, Pause, Play } from 'lucide-react'
import { useT } from '../i18n/i18n'
import { cx } from '../lib/utils'
import { PoseSvg } from './PoseSvg'
import { getMotion, ROLE_COLORS } from './skeleton'

const Viewer3D = lazy(() => import('./Viewer3D'))

const webglAvailable = (() => {
  try {
    const c = document.createElement('canvas')
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
})()

class Fallback extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

export function MuscleLegend({ className }) {
  const t = useT()
  return (
    <div className={cx('flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted', className)}>
      {Object.entries({ Primary: ROLE_COLORS.primary, Secondary: ROLE_COLORS.secondary, Stabilising: ROLE_COLORS.stabilizer }).map(([label, color]) => (
        <span key={label} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full" style={{ background: color }} />
          {t(label)}
        </span>
      ))}
    </div>
  )
}

function Frames({ exercise }) {
  const t = useT()
  return (
    <div className="grid grid-cols-3 gap-2">
      {[['1 · Start', 0, true], ['2 · Moving', 0.5, false], ['3 · End', 1, false]].map(([label, at, arrow]) => (
        <figure key={label} className="rounded-xl border border-line bg-stage p-1">
          <PoseSvg exercise={exercise} t={at} arrow={arrow} className="aspect-square w-full" title={`${t(exercise.name)}: ${t(label)}`} />
          <figcaption className="pb-1 text-center text-xs text-slate-300">{t(label)}</figcaption>
        </figure>
      ))}
    </div>
  )
}

const VIEWS = [['Best', null], ['Front', 0], ['Side', 90], ['Back', 180]]

/** Animated 3D demonstration with a still-frame sequence as the alternative view. */
export function ExerciseDemo({ exercise, compact = false }) {
  const t = useT()
  const [mode, setMode] = useState(webglAvailable ? '3d' : 'frames')
  const [playing, setPlaying] = useState(() => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const [phase, setPhase] = useState(0)
  const [view, setView] = useState('Best')
  const azimuth = VIEWS.find(([n]) => n === view)[1] ?? getMotion(exercise).view
  const frames = <Frames exercise={exercise} />

  const tab = (id, Icon, label) => (
    <button
      type="button"
      onClick={() => setMode(id)}
      aria-pressed={mode === id}
      className={cx('flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium', mode === id ? 'bg-accent text-accent-ink' : 'text-muted hover:text-ink')}
    >
      <Icon size={14} /> {label}
    </button>
  )

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1 rounded-xl bg-raised p-1">
          {webglAvailable && tab('3d', Box, t('3D model'))}
          {tab('frames', Images, t('Step frames'))}
        </div>
        {mode === '3d' && (
          <select aria-label={t('Camera view')} value={view} onChange={(e) => setView(e.target.value)} className="field !w-auto !py-1.5 text-xs">
            {VIEWS.map(([n]) => <option key={n} value={n}>{t(n)}</option>)}
          </select>
        )}
      </div>
      {mode === '3d' ? (
        <Fallback fallback={frames}>
          <div className={cx('overflow-hidden rounded-2xl border border-line bg-stage', compact ? 'h-60 sm:h-72' : 'h-80 sm:h-[26rem]')}>
            <Suspense fallback={<div className="grid h-full place-items-center text-sm text-slate-400">{t('Loading 3D model…')}</div>}>
              <Viewer3D exercise={exercise} playing={playing} phase={phase} onPhase={setPhase} azimuth={azimuth} />
            </Suspense>
          </div>
          <div className="mt-2 flex items-center gap-3">
            <button type="button" className="btn btn-ghost !p-2" onClick={() => setPlaying((p) => !p)} aria-label={playing ? t('Pause animation') : t('Play animation')}>
              {playing ? <Pause size={16} /> : <Play size={16} />}
            </button>
            <span className="text-xs text-muted">{t('Start')}</span>
            <input
              type="range" min="0" max="1" step="0.01" value={phase} aria-label={t('Movement position')}
              onChange={(e) => {
                setPlaying(false)
                setPhase(Number(e.target.value))
              }}
              className="h-1 flex-1 accent-(--accent)"
            />
            <span className="text-xs text-muted">{t('End')}</span>
          </div>
        </Fallback>
      ) : (
        frames
      )}
      <MuscleLegend />
    </div>
  )
}
