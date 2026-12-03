import { useRef, useState } from 'react'
import { Download, Trash2, Upload } from 'lucide-react'
import { Chips, ConfirmDialog, Field, Notice, NumberInput, PageHeader, Toggle } from '../components/ui'
import { DISCLAIMER } from '../engine/health'
import { dateKey } from '../lib/utils'
import { updateSettings } from '../store/actions'
import { useStore } from '../store/store'

export default function Settings() {
  const { state, run, replaceState, reset } = useStore()
  const { settings } = state
  const set = (patch) => run(updateSettings, patch)
  const file = useRef(null)
  const [pending, setPending] = useState(null)
  const [message, setMessage] = useState(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const exportData = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `resistance-coach-backup-${dateKey(new Date())}.json`
    a.click()
    URL.revokeObjectURL(url)
  }
  const readFile = async (e) => {
    const chosen = e.target.files?.[0]
    e.target.value = ''
    if (!chosen) return
    try {
      const data = JSON.parse(await chosen.text())
      if (data.version !== 1 || !data.profile || !Array.isArray(data.plans) || !Array.isArray(data.sessions)) throw new Error('shape')
      setPending(data)
    } catch {
      setMessage('That file is not a valid backup from this app.')
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="App" title="Settings" />
      <section className="card space-y-3">
        <h2 className="h2">Appearance</h2>
        <Chips label="Theme" options={[{ id: 'dark', name: 'Dark' }, { id: 'light', name: 'Light' }]} value={settings.theme} onChange={(theme) => set({ theme })} />
      </section>

      <section className="card">
        <h2 className="h2 mb-1">Workout mode</h2>
        <Toggle label="Start rest timer automatically" checked={settings.autoRest} onChange={(autoRest) => set({ autoRest })} />
        <Toggle label="Sound when rest ends" checked={settings.sound} onChange={(sound) => set({ sound })} />
        <Toggle label="Vibrate when rest ends" hint="On phones that support it" checked={settings.vibrate} onChange={(vibrate) => set({ vibrate })} />
        <Toggle label="Keep screen awake" hint="While a workout is open, where the browser allows it" checked={settings.keepAwake} onChange={(keepAwake) => set({ keepAwake })} />
      </section>

      <section className="card space-y-3">
        <div>
          <h2 className="h2">Weight increments (kg)</h2>
          <p className="text-sm text-muted">The smallest step you can add. Used by progression suggestions.</p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {Object.entries({ dumbbell: 'Dumbbell', barbell: 'Barbell', machine: 'Machine', cable: 'Cable', kettlebell: 'Kettlebell' }).map(([key, label]) => (
            <Field key={key} label={label}>
              <NumberInput value={settings.increments[key]} min={0.25} max={25} onChange={(v) => set({ increments: { ...settings.increments, [key]: v } })} />
            </Field>
          ))}
        </div>
      </section>

      <section className="card space-y-3">
        <div>
          <h2 className="h2">Your data</h2>
          <p className="text-sm text-muted">Everything is stored only in this browser. Export a backup now and then, and use it to move to another device.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" onClick={exportData}><Download size={16} /> Export backup</button>
          <button type="button" className="btn btn-ghost" onClick={() => file.current.click()}><Upload size={16} /> Import backup</button>
          <button type="button" className="btn btn-danger" onClick={() => setConfirmReset(true)}><Trash2 size={16} /> Erase all data</button>
          <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={readFile} />
        </div>
        {message && <Notice tone="info">{message}</Notice>}
      </section>

      <Notice title="Health disclaimer">{DISCLAIMER}</Notice>

      {pending && (
        <ConfirmDialog danger title="Replace current data?" message={`The backup holds ${pending.plans.length} plans and ${pending.sessions.length} workouts. It replaces everything stored now.`} confirmLabel="Import" onClose={() => setPending(null)}
          onConfirm={() => { replaceState(pending); setMessage('Backup imported.') }} />
      )}
      {confirmReset && (
        <ConfirmDialog danger title="Erase all data?" message="Profile changes, plans and workout history will be permanently deleted." confirmLabel="Erase everything" onClose={() => setConfirmReset(false)}
          onConfirm={() => { reset(); setMessage('All data erased.') }} />
      )}
    </div>
  )
}
