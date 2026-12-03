import { EQUIPMENT_CATEGORIES, EQUIPMENT_PRESETS } from '../data/equipment'
import { Chips } from './ui'

export function EquipmentPicker({ value, onChange }) {
  return (
    <div className="space-y-4">
      <div>
        <p className="label">Quick presets</p>
        <div className="flex flex-wrap gap-2">
          {EQUIPMENT_PRESETS.map((p) => (
            <button key={p.id} type="button" className="btn btn-ghost btn-sm" onClick={() => onChange([...p.items], p.location)}>{p.name}</button>
          ))}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange([])}>Clear all</button>
        </div>
      </div>
      {EQUIPMENT_CATEGORIES.map((c) => (
        <div key={c.id}>
          <p className="label">{c.name}</p>
          <Chips multiple label={c.name} options={c.items} value={value} onChange={(v) => onChange(v)} />
        </div>
      ))}
    </div>
  )
}
