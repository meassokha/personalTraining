import { EQUIPMENT_CATEGORIES, EQUIPMENT_PRESETS } from '../data/equipment'
import { useT } from '../i18n/i18n'
import { EquipmentIcon } from './EquipmentIcon'
import { Chips } from './ui'

export function EquipmentPicker({ value, onChange }) {
  const t = useT()
  return (
    <div className="space-y-4">
      <div>
        <p className="label">{t('Quick presets')}</p>
        <div className="flex flex-wrap gap-2">
          {EQUIPMENT_PRESETS.map((p) => (
            <button key={p.id} type="button" className="btn btn-ghost btn-sm" onClick={() => onChange([...p.items], p.location)}>{t(p.name)}</button>
          ))}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange([])}>{t('Clear all')}</button>
        </div>
      </div>
      {EQUIPMENT_CATEGORIES.map((c) => (
        <div key={c.id}>
          <p className="label">{t(c.name)}</p>
          <Chips multiple label={t(c.name)} options={c.items.map((i) => ({ ...i, name: t(i.name), image: <EquipmentIcon id={i.id} /> }))} value={value} onChange={(v) => onChange(v)} />
        </div>
      ))}
    </div>
  )
}
