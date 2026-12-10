import { useState } from 'react'
import { Save, Trash2, Upload } from 'lucide-react'
import { ConfirmDialog, Notice } from '../components/ui'
import { toJpegDataUrl } from '../lib/image'
import { dateTime } from './format'
import { useAdminAction, useAdminData } from './useAdmin'

/** The payment code users see on the subscription screen. */
export default function Khqr() {
  const { data, error, loading, reload } = useAdminData('admin?view=khqr')
  const { act, busy, message } = useAdminAction(reload)
  const [picked, setPicked] = useState(null)
  const [unreadable, setUnreadable] = useState(false)
  const [removing, setRemoving] = useState(false)

  const choose = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUnreadable(false)
    try {
      setPicked(await toJpegDataUrl(file))
    } catch {
      setUnreadable(true)
    }
  }
  const save = async () => {
    if (await act({ action: 'setKhqr', image: picked }, 'KHQR saved. Users see it now.')) setPicked(null)
  }
  const shown = picked ?? data?.image

  return (
    <div className="space-y-3">
      <section className="card space-y-4">
        <div>
          <h2 className="h2">KHQR payment code</h2>
          <p className="text-sm text-muted">Upload the QR image from your banking app. Check the account name on it before saving.</p>
        </div>
        {loading && <p className="text-sm text-muted">Loading…</p>}
        {shown ? <img src={shown} alt={picked ? 'New KHQR, not saved yet' : 'Current KHQR'} className="mx-auto w-full max-w-xs rounded-xl bg-white p-2" />
          : data && <p className="py-6 text-center text-sm text-muted">Nothing uploaded yet.</p>}
        {picked ? <p className="text-center text-xs text-amber-500">Not saved yet.</p>
          : data?.updatedAt && <p className="text-center text-xs text-muted">Uploaded {dateTime(data.updatedAt)}</p>}
        <label className="btn btn-ghost w-full cursor-pointer">
          <Upload size={16} /> {shown ? 'Choose another image' : 'Choose image'}
          <input type="file" accept="image/*" className="sr-only" onChange={choose} />
        </label>
        {picked && (
          <div className="flex gap-2">
            <button type="button" className="btn btn-ghost flex-1" onClick={() => setPicked(null)}>Cancel</button>
            <button type="button" className="btn btn-primary flex-1" disabled={busy} onClick={save}><Save size={16} /> Save KHQR</button>
          </div>
        )}
        {!picked && data?.image && <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => setRemoving(true)}><Trash2 size={14} /> Remove</button>}
      </section>
      {unreadable && <Notice tone="bad">That file could not be read as an image.</Notice>}
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      {error && <Notice tone="bad">{error}</Notice>}
      {removing && <ConfirmDialog danger title="Remove the KHQR?" message="Users will not have a payment code until you upload another." confirmLabel="Remove" onClose={() => setRemoving(false)} onConfirm={() => act({ action: 'removeKhqr' }, 'KHQR removed.')} />}
    </div>
  )
}
