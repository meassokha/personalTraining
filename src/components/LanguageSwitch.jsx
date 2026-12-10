import { useEffect, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { LANGUAGES, saveLanguage, useLanguage, useT } from '../i18n/i18n'
import { cx } from '../lib/utils'
import { updateSettings } from '../store/actions'
import { useStore } from '../store/store'
import { Flag } from './Flag'

/** The current language as a round flag, with the choices in a drop-down. */
export function LanguageSwitch({ className }) {
  const store = useStore()
  const language = useLanguage()
  const t = useT()
  const [open, setOpen] = useState(false)
  const root = useRef(null)
  const trigger = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const outside = (e) => !root.current.contains(e.target) && setOpen(false)
    const escape = (e) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      trigger.current.focus()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  const choose = (id) => {
    if (store) store.run(updateSettings, { language: id })
    else saveLanguage(id)
    setOpen(false)
    trigger.current.focus()
  }
  const current = LANGUAGES.find((l) => l.id === language) ?? LANGUAGES[0]

  return (
    <div ref={root} className={cx('relative', className)}>
      <button ref={trigger} type="button" className="grid size-9 place-items-center rounded-full transition hover:bg-raised" aria-label={`${t('Language')}: ${current.name}`} aria-haspopup="true" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <Flag language={current.id} />
      </button>
      {open && (
        <ul className="absolute right-0 z-50 mt-1 w-44 rounded-xl border border-line bg-surface p-1 shadow-xl">
          {LANGUAGES.map((l) => (
            <li key={l.id}>
              <button type="button" lang={l.id} aria-pressed={language === l.id} onClick={() => choose(l.id)} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium hover:bg-raised">
                <Flag language={l.id} className="size-5" />
                <span className="flex-1">{l.name}</span>
                {language === l.id && <Check size={15} className="text-accent-text" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
