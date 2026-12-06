import { useState } from 'react'
import { Copy, Sparkles } from 'lucide-react'
import { Badge, Chips, EmptyState, Field, Notice, NumberInput } from '../components/ui'
import { date } from './format'
import { useAdminAction, useAdminData } from './useAdmin'

const KINDS = [{ id: 'days', name: 'Free days' }, { id: 'percent', name: 'Discount %' }]

const describe = (p) => (p.kind === 'days' ? `${p.value} free days` : `${p.value}% off`)

function state(p) {
  if (!p.active) return { tone: 'neutral', label: 'Off' }
  if (p.expires_at && Date.parse(p.expires_at) <= Date.now()) return { tone: 'bad', label: 'Expired' }
  if (p.max_uses && p.uses >= p.max_uses) return { tone: 'warn', label: 'Used up' }
  return { tone: 'good', label: 'Live' }
}

export default function Promos() {
  const { data, error, loading, reload } = useAdminData('admin?view=promos')
  const { act, busy, message } = useAdminAction(reload)
  const [form, setForm] = useState({ kind: 'days', value: 30, count: 1, code: '', maxUses: 1, expiresInDays: null, note: '' })
  const [created, setCreated] = useState([])
  const [copied, setCopied] = useState(null)
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const whole = (n) => (n ? Math.round(n) : null)

  const generate = async (e) => {
    e.preventDefault()
    const code = form.code.trim()
    const result = await act({ action: 'createPromos', kind: form.kind, value: whole(form.value), count: code ? 1 : whole(form.count), code: code || undefined, maxUses: whole(form.maxUses), expiresInDays: whole(form.expiresInDays), note: form.note }, 'Promo code created.')
    if (!result) return
    setCreated(result.codes)
    set({ code: '' })
  }

  // Copying can be blocked inside some webviews; the code stays selectable on screen.
  const copy = (text) => navigator.clipboard?.writeText(text).then(() => setCopied(text), () => setCopied(null))

  return (
    <div className="space-y-4">
      <form className="card space-y-4" onSubmit={generate}>
        <h2 className="h2">Generate promo codes</h2>
        <Chips label="Type" options={KINDS} value={form.kind} onChange={(kind) => set({ kind, value: kind === 'days' ? 30 : 20 })} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field label={form.kind === 'days' ? 'Free days' : 'Percent off (1–99)'}><NumberInput value={form.value} min={1} max={form.kind === 'days' ? 730 : 99} onChange={(value) => set({ value })} /></Field>
          <Field label="How many codes"><NumberInput value={form.code.trim() ? 1 : form.count} min={1} max={50} disabled={Boolean(form.code.trim())} onChange={(count) => set({ count })} /></Field>
          <Field label="Users per code" hint="Empty = unlimited"><NumberInput allowEmpty value={form.maxUses} min={1} max={100000} onChange={(maxUses) => set({ maxUses })} /></Field>
          <Field label="Expires after (days)" hint="Empty = never"><NumberInput allowEmpty value={form.expiresInDays} min={1} max={3650} onChange={(expiresInDays) => set({ expiresInDays })} /></Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Custom code (optional)" hint="Leave empty for a random code"><input className="field uppercase" maxLength={20} value={form.code} onChange={(e) => set({ code: e.target.value })} placeholder="NEWYEAR2027" /></Field>
          <Field label="Note (only you see it)"><input className="field" maxLength={200} value={form.note} onChange={(e) => set({ note: e.target.value })} /></Field>
        </div>
        <button type="submit" className="btn btn-primary" disabled={busy || !form.value}><Sparkles size={16} /> Generate</button>
      </form>

      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      {created.length > 0 && (
        <Notice tone="accent" title="New codes" action={<button type="button" className="btn btn-ghost btn-sm" onClick={() => copy(created.join('\n'))}><Copy size={14} /> {copied === created.join('\n') ? 'Copied' : 'Copy all'}</button>}>
          <p className="font-mono text-base break-all text-ink select-all">{created.join('  ')}</p>
        </Notice>
      )}
      {error && <Notice tone="bad">{error}</Notice>}
      {loading && <p className="text-sm text-muted">Loading…</p>}
      {data?.promos.length === 0 && <EmptyState title="No promo codes yet" text="Create one above and share it with your users." />}
      {data?.promos.map((p) => (
        <article key={p.code} className="card flex flex-wrap items-center justify-between gap-3 !p-4">
          <div className="min-w-0">
            <p className="font-semibold"><span className="font-mono select-all">{p.code}</span> <Badge tone={state(p).tone}>{state(p).label}</Badge></p>
            <p className="text-sm text-muted">{describe(p)} · used {p.uses}{p.max_uses ? ` of ${p.max_uses}` : ''}{p.expires_at && ` · expires ${date(p.expires_at)}`}</p>
            {p.note && <p className="text-xs text-muted">{p.note}</p>}
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => copy(p.code)}><Copy size={14} /> {copied === p.code ? 'Copied' : 'Copy'}</button>
            <button type="button" className={p.active ? 'btn btn-danger btn-sm' : 'btn btn-ghost btn-sm'} disabled={busy} onClick={() => act({ action: 'setPromoActive', code: p.code, active: !p.active }, `${p.code} turned ${p.active ? 'off' : 'on'}.`)}>{p.active ? 'Turn off' : 'Turn on'}</button>
          </div>
        </article>
      ))}
    </div>
  )
}
