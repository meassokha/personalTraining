import { useEffect, useState } from 'react'
import { Ban, ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react'
import { Badge, Chips, ConfirmDialog, EmptyState, Field, Modal, Notice, NumberInput } from '../components/ui'
import { date, personName } from './format'
import { useAdminAction, useAdminData } from './useAdmin'

const PAGE = 30
const STATUS = { trial: { tone: 'accent', label: 'Trial' }, active: { tone: 'good', label: 'Subscribed' }, expired: { tone: 'bad', label: 'Expired' }, new: { tone: 'neutral', label: 'Not started' } }
const FILTERS = [{ id: 'all', name: 'All' }, { id: 'active', name: 'Subscribed' }, { id: 'trial', name: 'Trial' }, { id: 'expired', name: 'Expired' }]
const PRESETS = [30, 90, 180, 365]

function Activate({ user, busy, onClose, onGrant }) {
  const [days, setDays] = useState(30)
  const [note, setNote] = useState('')
  return (
    <Modal title={`Activate ${personName(user, user.telegram_id)}`} onClose={onClose}
      footer={<><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="button" className="btn btn-primary" disabled={busy || !days} onClick={() => onGrant(Math.round(days), note)}>Activate {days || 0} days</button></>}>
      <div className="space-y-4">
        <Chips label="Length" options={PRESETS.map((d) => ({ id: d, name: `${d} days` }))} value={days} onChange={setDays} />
        <Field label="Or enter a number of days"><NumberInput value={days} min={1} max={730} onChange={setDays} /></Field>
        <Field label="Note (only you see it)" hint="For example the bank reference"><input className="field" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        <p className="text-xs text-muted">The days are added after any trial or subscription time still left.</p>
      </div>
    </Modal>
  )
}

export default function Users({ onChange }) {
  const [typed, setTyped] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [offset, setOffset] = useState(0)
  const { data, error, loading, reload } = useAdminData(`admin?${new URLSearchParams({ view: 'users', search, status, offset })}`)
  const { act, busy, message } = useAdminAction(() => Promise.all([reload(), onChange()]))
  const [activate, setActivate] = useState(null)
  const [revoke, setRevoke] = useState(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(typed.trim())
      setOffset(0)
    }, 400)
    return () => clearTimeout(timer)
  }, [typed])

  const grant = async (days, note) => {
    const user = activate
    setActivate(null)
    await act({ action: 'grant', userId: user.telegram_id, days, note }, `Activated ${days} days for ${personName(user, user.telegram_id)}.`)
  }

  return (
    <div className="space-y-3">
      <label className="relative block">
        <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
        <input className="field !pl-9" placeholder="Search name, username or Telegram ID" aria-label="Search users" value={typed} onChange={(e) => setTyped(e.target.value)} />
      </label>
      <Chips label="Filter users" options={FILTERS} value={status} onChange={(v) => { setStatus(v); setOffset(0) }} />
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      {error && <Notice tone="bad">{error}</Notice>}
      {loading && <p className="text-sm text-muted">Loading…</p>}
      {data?.users.length === 0 && <EmptyState title="No users found" text="Users appear after they send /start or open the app." />}
      {data?.users.map((u) => (
        <article key={u.telegram_id} className="card flex flex-wrap items-center justify-between gap-3 !p-4">
          <div className="min-w-0">
            <p className="font-semibold">{personName(u, u.telegram_id)} <Badge tone={STATUS[u.access.status].tone}>{STATUS[u.access.status].label}</Badge></p>
            <p className="text-sm text-muted">{u.access.status === 'new' ? 'Has not started the trial or paid' : <>{u.access.status === 'expired' ? 'Ended' : 'Until'} {date(u.access.until)}{u.access.status !== 'expired' && ` · ${u.access.daysLeft} days left`}</>}</p>
            <p className="text-xs text-muted">{u.username && `@${u.username} · `}ID {u.telegram_id} · Joined {date(u.created_at)} · Last seen {date(u.last_seen_at)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => setActivate(u)}><Plus size={14} /> Activate</button>
            {(u.access.status === 'trial' || u.access.status === 'active') && <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => setRevoke(u)}><Ban size={14} /> Deactivate</button>}
          </div>
        </article>
      ))}
      {(offset > 0 || data?.more) && (
        <div className="flex justify-between">
          <button type="button" className="btn btn-ghost btn-sm" disabled={offset === 0} onClick={() => setOffset(offset - PAGE)}><ChevronLeft size={14} /> Newer</button>
          <button type="button" className="btn btn-ghost btn-sm" disabled={!data?.more} onClick={() => setOffset(offset + PAGE)}>Older <ChevronRight size={14} /></button>
        </div>
      )}
      {activate && <Activate user={activate} busy={busy} onClose={() => setActivate(null)} onGrant={grant} />}
      {revoke && (
        <ConfirmDialog danger title="Deactivate this user?" message={`${personName(revoke, revoke.telegram_id)} loses access now, including any remaining trial or paid days. Their training data is kept.`}
          confirmLabel="Deactivate" onClose={() => setRevoke(null)} onConfirm={() => act({ action: 'revoke', userId: revoke.telegram_id }, 'User deactivated.')} />
      )}
    </div>
  )
}
