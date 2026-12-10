import { useEffect, useState } from 'react'
import { getExercise } from '../data/exercises'
import { FOCUS_AREAS, focusOf } from '../engine/focus'
import { useT } from '../i18n/i18n'
import { cx } from '../lib/utils'
import { PoseSvg } from '../visuals/PoseSvg'

/** A running workout described as a plan day, so it can be shown the same way. */
export function sessionDay(session, plans) {
  const planned = plans.find((p) => p.id === session.planId)?.days.find((d) => d.id === session.dayId)
  return { focus: planned?.focus, items: session.exercises.map((e) => ({ exerciseId: e.exerciseId, sets: e.sets.length })) }
}

/** The 3D still: a main exercise of the day with the focus muscles lit up. */
function Figure({ exercise, muscles }) {
  const [image, setImage] = useState(null)
  const key = muscles.join()
  useEffect(() => {
    let current = true
    // Loaded on demand so three.js stays out of the first download.
    import('../visuals/renderStill')
      .then(({ renderStill }) => current && setImage(renderStill(exercise, key.split(','))))
      .catch(() => current && setImage(null))
    return () => {
      current = false
    }
  }, [exercise, key])
  return image
    ? <img src={image} alt="" className="size-full object-contain" />
    // Shown while loading, and kept if the device cannot draw 3D.
    : <PoseSvg exercise={{ ...exercise, primary: muscles, secondary: [], stabilizers: [] }} t={0.5} className="size-full" />
}

/** Banner for a plan day or workout: which muscles it focuses on, with a picture of them. */
export function MuscleBanner({ day, eyebrow, title, subtitle, children, className }) {
  const t = useT()
  const areas = focusOf(day).map((id) => FOCUS_AREAS.find((a) => a.id === id))
  const muscles = areas.flatMap((a) => a.muscles)
  const exercises = day.items.map((i) => getExercise(i.exerciseId))
  const exercise = exercises.find((e) => muscles.includes(e.primary[0])) ?? exercises[0]
  return (
    <div className={cx('flex min-h-36 overflow-hidden rounded-2xl bg-stage text-white', className)}>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 p-4">
        {eyebrow && <p className="text-[11px] font-semibold tracking-widest text-accent uppercase">{eyebrow}</p>}
        {title && <p className="text-lg leading-tight font-bold">{title}</p>}
        <p className="text-sm"><span className="text-white/60">{t('Muscle focus')}:</span> <span className="font-semibold">{areas.length ? areas.map((a) => t(a.name)).join(' · ') : t('Not set')}</span></p>
        {subtitle && <p className="text-xs text-white/60">{subtitle}</p>}
        {children && <div className="mt-2 flex flex-wrap gap-2">{children}</div>}
      </div>
      {exercise && muscles.length > 0 && (
        <div className="relative w-2/5 max-w-56 shrink-0 self-stretch">
          <div className="absolute inset-1"><Figure exercise={exercise} muscles={muscles} /></div>
        </div>
      )}
    </div>
  )
}
