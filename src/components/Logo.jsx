import { cx } from '../lib/utils'

/** The iFit mark: a dumbbell on the accent colour, with the wordmark beside it. */
export function Logo({ className, large = false }) {
  return (
    <span className={cx('inline-flex items-center gap-2', className)}>
      <svg viewBox="0 0 64 64" className={large ? 'size-14' : 'size-8'} aria-hidden="true">
        <rect width="64" height="64" rx="16" className="fill-accent" />
        <g strokeWidth="6" strokeLinecap="round" className="stroke-accent-ink">
          <path d="M14 24v16M23 17v30M41 17v30M50 24v16M23 32h18" />
        </g>
      </svg>
      <span className={cx('font-extrabold tracking-tight', large ? 'text-4xl' : 'text-xl')}>
        <span className="text-accent-text">i</span>Fit
      </span>
    </span>
  )
}
