import { useState } from 'react'
import { Check, Image as ImageIcon, RefreshCw, X } from 'lucide-react'
import { Badge, Chips, ConfirmDialog, EmptyState, Modal, Notice } from '../components/ui'
import { apiBlob } from '../lib/api'
import { useAdminAction, useAdminData } from './useAdmin'
import { dateTime, personName } from './format'

const TONES = { pending: 'warn', approved: 'good', rejected: 'bad' }

export default function Payments({ onChange }) {
  const [status, setStatus] = useState('pending')
  const { data, error, loading, reload } = useAdminData(`admin?view=payments&status=${status}`)
  const { act, busy, message } = useAdminAction(() => Promise.all([reload(), onChange()]))
  const [shot, setShot] = useState(null)
  const [confirm, setConfirm] = useState(null)

  const view = async (payment) => {
    setShot({ payment })
    try {
      const url = URL.createObjectURL(await apiBlob(`admin?view=screenshot&id=${payment.id}`))
      setShot({ payment, url })
    } catch {
      setShot({ payment, failed: true })
    }
  }
  const close = () => {
    if (shot?.url) URL.revokeObjectURL(shot.url)
    setShot(null)
  }
  const ask = (payment, approve) => {
    close()
    setConfirm({ payment, approve })
  }
  const review = ({ payment, approve }) =>
    act({ action: 'review', paymentId: payment.id, approve }, approve ? `Activated ${payment.days} days for ${personName(payment.users, payment.telegram_id)}.` : 'Payment rejected.')

  const buttons = (payment) => (
    <>
      <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => ask(payment, true)}><Check size={14} /> Approve &amp; activate</button>
      <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => ask(payment, false)}><X size={14} /> Reject</button>
    </>
  )

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Chips label="Payment status" options={[{ id: 'pending', name: 'Waiting for review' }, { id: 'reviewed', name: 'History' }]} value={status} onChange={setStatus} />
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => { reload(); onChange() }}><RefreshCw size={14} /> Refresh</button>
      </div>
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      {error && <Notice tone="bad">{error}</Notice>}
      {loading && <p className="text-sm text-muted">Loading…</p>}
      {data?.payments.length === 0 && <EmptyState title={status === 'pending' ? 'Nothing to review' : 'No history yet'} text="Payment screenshots uploaded by users appear here." />}
      {data?.payments.map((p) => (
        <article key={p.id} className="card flex flex-wrap items-center justify-between gap-3 !p-4">
          <div className="min-w-0">
            <p className="font-semibold">{personName(p.users, p.telegram_id)} <Badge tone={TONES[p.status]}>{p.status}</Badge></p>
            <p className="text-sm text-muted">{p.amount_label} · {p.days} days{p.promo_code && ` · code ${p.promo_code}`}</p>
            <p className="text-xs text-muted">ID {p.telegram_id} · Ref {p.id.slice(0, 8)} · Sent {dateTime(p.created_at)}{p.reviewed_at && ` · Reviewed ${dateTime(p.reviewed_at)}`}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => view(p)}><ImageIcon size={14} /> Screenshot</button>
            {p.status === 'pending' && buttons(p)}
          </div>
        </article>
      ))}

      {shot && (
        <Modal title={`${shot.payment.amount_label} · ${personName(shot.payment.users, shot.payment.telegram_id)}`} onClose={close} footer={shot.payment.status === 'pending' ? buttons(shot.payment) : null}>
          {shot.url ? <img src={shot.url} alt="Payment screenshot" className="mx-auto max-w-full rounded-xl" />
            : <p className="py-10 text-center text-sm text-muted">{shot.failed ? 'The screenshot could not be loaded. It is also in your bot chat.' : 'Loading…'}</p>}
        </Modal>
      )}
      {confirm && (
        <ConfirmDialog danger={!confirm.approve} title={confirm.approve ? 'Activate subscription?' : 'Reject payment?'}
          message={confirm.approve
            ? `Have you seen ${confirm.payment.amount_label} arrive in your bank account? A screenshot alone can be faked. ${personName(confirm.payment.users, confirm.payment.telegram_id)} gets ${confirm.payment.days} days.`
            : 'The user is told the payment could not be confirmed and can upload again.'}
          confirmLabel={confirm.approve ? 'Money received, activate' : 'Reject'} onClose={() => setConfirm(null)} onConfirm={() => review(confirm)} />
      )}
    </div>
  )
}
