import { Languages } from 'lucide-react'
import { LANGUAGES, saveLanguage, useLanguage, useT } from '../i18n/i18n'
import { cx } from '../lib/utils'
import { updateSettings } from '../store/actions'
import { useStore } from '../store/store'

/** One-tap language choice, shown at the top of every page. */
export function LanguageSwitch({ className }) {
  const store = useStore()
  const language = useLanguage()
  const t = useT()
  return (
    <div className={cx('inline-flex items-center gap-1 rounded-full border border-line bg-raised/50 p-0.5', className)} role="group" aria-label={t('Language')}>
      <Languages size={15} className="ml-2 mr-0.5 shrink-0 text-muted" aria-hidden="true" />
      {LANGUAGES.map((l) => (
        <button
          key={l.id}
          type="button"
          lang={l.id}
          aria-pressed={language === l.id}
          title={l.name}
          onClick={() => (store ? store.run(updateSettings, { language: l.id }) : saveLanguage(l.id))}
          className={cx('rounded-full px-2.5 py-1 text-xs font-semibold transition', language === l.id ? 'bg-accent text-accent-ink' : 'text-muted hover:text-ink')}
        >
          {l.short}
        </button>
      ))}
    </div>
  )
}
