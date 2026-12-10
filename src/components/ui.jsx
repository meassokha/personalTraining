import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Minus, Plus, X } from 'lucide-react'
import { useT } from '../i18n/i18n'
import { clamp, cx } from '../lib/utils'

export function PageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}

const TONES = {
  neutral: 'bg-raised text-muted',
  accent: 'bg-accent/15 text-accent-text',
  good: 'bg-emerald-500/15 text-emerald-500',
  warn: 'bg-amber-500/15 text-amber-500',
  bad: 'bg-rose-500/15 text-rose-500',
}

export const Badge = ({ tone = 'neutral', className, children }) => (
  <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap', TONES[tone], className)}>{children}</span>
)

export function Notice({ tone = 'warn', title, children, action }) {
  const border = { warn: 'border-amber-500/40 bg-amber-500/10', bad: 'border-rose-500/40 bg-rose-500/10', info: 'border-line bg-raised/60', accent: 'border-accent/40 bg-accent/10' }[tone]
  return (
    <div className={cx('flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-sm', border)}>
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className="text-muted">{children}</div>
      </div>
      {action}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="card flex flex-col items-center gap-3 py-12 text-center">
      {Icon && <Icon size={32} className="text-accent-text" />}
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="max-w-sm text-sm text-muted">{text}</p>
      {action}
    </div>
  )
}

export const Stat = ({ label, value, hint, icon: Icon }) => (
  <div className="card !p-4">
    <div className="flex items-center justify-between text-xs text-muted">
      <span>{label}</span>
      {Icon && <Icon size={15} />}
    </div>
    <p className="mt-1.5 text-xl font-bold tracking-tight tabular-nums sm:text-2xl">{value}</p>
    {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
  </div>
)

export const ProgressBar = ({ ratio, label }) => (
  <div className="h-2 overflow-hidden rounded-full bg-raised" role="progressbar" aria-label={label} aria-valuenow={Math.round(ratio * 100)} aria-valuemin={0} aria-valuemax={100}>
    <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${Math.min(100, ratio * 100)}%` }} />
  </div>
)

export function Field({ label, hint, children, className }) {
  return (
    <label className={cx('block', className)}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  )
}

export function Select({ value, onChange, options, ...rest }) {
  return (
    <select className="field" value={value} onChange={(e) => onChange(e.target.value)} {...rest}>
      {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
    </select>
  )
}

/** Pill buttons for single (value) or multiple (array value) choice. Options with an `image` are shown as picture tiles. */
export function Chips({ options, value, onChange, multiple = false, label }) {
  const selected = (id) => (multiple ? value.includes(id) : value === id)
  const toggle = (id) => onChange(multiple ? (value.includes(id) ? value.filter((v) => v !== id) : [...value, id]) : id)
  if (options.some((o) => o.image)) {
    return (
      <div className="grid grid-cols-[repeat(auto-fill,minmax(5.75rem,1fr))] gap-2" role="group" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={selected(o.id)}
            disabled={o.disabled}
            onClick={() => toggle(o.id)}
            className={cx(
              'relative flex flex-col items-center gap-1.5 rounded-xl border p-2 text-center text-xs font-medium transition disabled:opacity-40',
              selected(o.id) ? 'border-accent bg-accent/15 text-ink' : 'border-line bg-raised/50 text-muted hover:text-ink',
            )}
          >
            {selected(o.id) && <Check size={14} className="absolute top-1.5 right-1.5 text-accent-text" />}
            <span className="grid h-16 place-items-center">{o.image}</span>
            <span className="leading-tight">{o.name}</span>
          </button>
        ))}
      </div>
    )
  }
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={selected(o.id)}
          disabled={o.disabled}
          onClick={() => toggle(o.id)}
          className={cx(
            'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition disabled:opacity-40',
            selected(o.id) ? 'border-accent bg-accent/15 text-ink' : 'border-line bg-raised/50 text-muted hover:text-ink',
          )}
        >
          {multiple && selected(o.id) && <Check size={14} className="text-accent-text" />}
          {o.name}
        </button>
      ))}
    </div>
  )
}

export function Toggle({ checked, onChange, label, hint }) {
  const id = useId()
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <label htmlFor={id} className="cursor-pointer">
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cx('relative h-6 w-11 shrink-0 rounded-full transition', checked ? 'bg-accent' : 'bg-raised border border-line')}
      >
        <span className={cx('absolute top-1/2 size-4 -translate-y-1/2 rounded-full transition-all', checked ? 'left-6 bg-accent-ink' : 'left-1 bg-muted')} />
      </button>
    </div>
  )
}

/** Number entry that tolerates partial typing and commits a clamped value on blur. */
export function NumberInput({ value, onChange, min = 0, max = 9999, allowEmpty = false, className, ...rest }) {
  const [text, setText] = useState(value ?? '')
  const focused = useRef(false)
  useEffect(() => {
    if (!focused.current) setText(value ?? '')
  }, [value])
  const parse = (raw) => {
    if (raw === '') return allowEmpty ? null : undefined
    const n = Number(raw.replace(',', '.'))
    return Number.isFinite(n) ? n : undefined
  }
  return (
    <input
      type="text"
      inputMode="decimal"
      className={cx('field tabular-nums', className)}
      value={text}
      onFocus={(e) => {
        focused.current = true
        e.target.select()
      }}
      onChange={(e) => {
        setText(e.target.value)
        const n = parse(e.target.value)
        if (n === null || (n !== undefined && n >= min && n <= max)) onChange(n)
      }}
      onBlur={() => {
        focused.current = false
        const n = parse(String(text))
        const next = n === undefined ? value : n === null ? null : clamp(n, min, max)
        setText(next ?? '')
        if (next !== value) onChange(next)
      }}
      {...rest}
    />
  )
}

export function Stepper({ value, onChange, step = 1, min = 0, max = 999, label }) {
  const bump = (d) => onChange(clamp(Math.round(((value ?? 0) + d) * 100) / 100, min, max))
  return (
    <div className="flex items-center rounded-xl border border-line bg-raised">
      <button type="button" className="icon-btn" onClick={() => bump(-step)} aria-label={`Decrease ${label}`}><Minus size={16} /></button>
      <NumberInput value={value} onChange={onChange} min={min} max={max} allowEmpty aria-label={label} placeholder="–" className="!w-full min-w-0 !border-0 !bg-transparent !px-0 text-center !text-base font-semibold" />
      <button type="button" className="icon-btn" onClick={() => bump(step)} aria-label={`Increase ${label}`}><Plus size={16} /></button>
    </div>
  )
}

export function Modal({ title, onClose, children, footer, wide = false }) {
  const t = useT()
  const ref = useRef(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const previous = document.activeElement
    const onKey = (e) => {
      // Only the top-most dialog responds.
      const all = document.querySelectorAll('[role="dialog"]')
      if (e.key === 'Escape' && all[all.length - 1] === ref.current) close.current()
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    ref.current?.focus()
    return () => {
      window.removeEventListener('keydown', onKey)
      if (document.querySelectorAll('[role="dialog"]').length <= 1) document.body.style.overflow = ''
      previous?.focus?.()
    }
  }, [])
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} className={cx('flex max-h-[92dvh] w-full flex-col rounded-t-3xl border border-line bg-surface outline-none sm:rounded-3xl', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}>
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
          <h2 className="min-w-0 truncate text-lg font-semibold">{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t('Close')}><X size={18} /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-4 py-3 pb-[max(.75rem,env(safe-area-inset-bottom))] sm:px-5">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function ConfirmDialog({ title, message, confirmLabel, danger = false, onConfirm, onClose, children }) {
  const t = useT()
  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>{t('Cancel')}</button>
          <button type="button" className={cx('btn', danger ? 'bg-rose-600 text-white' : 'btn-primary')} onClick={() => { onConfirm(); onClose() }}>{confirmLabel ?? t('Confirm')}</button>
        </>
      }
    >
      {message && <p className="text-sm text-muted">{message}</p>}
      {children}
    </Modal>
  )
}
