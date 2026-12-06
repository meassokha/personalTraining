import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowDownRight, ArrowLeft, ArrowUpRight, Trash2 } from 'lucide-react'
import { Recommendations } from '../components/Recommendations'
import { Badge, ConfirmDialog, EmptyState, PageHeader, Stat } from '../components/ui'
import { getExercise } from '../data/exercises'
import { entryVolume, previousComparable, sessionSets, sessionVolume } from '../engine/analytics'
import { doneSets } from '../engine/progression'
import { useT } from '../i18n/i18n'
import { formatDate } from '../lib/utils'
import { deleteSession } from '../store/actions'
import { useStore } from '../store/store'

const setsText = (entry, none) => doneSets(entry).map((s) => `${s.weight ? `${s.weight}kg × ` : ''}${s.reps}`).join(', ') || none

function Delta({ now, before, unit = '' }) {
  const t = useT()
  const d = Math.round(now - before)
  if (!before || !d) return before ? <Badge>{t('Same as before')}</Badge> : null
  const Icon = d > 0 ? ArrowUpRight : ArrowDownRight
  return <Badge tone={d > 0 ? 'good' : 'warn'}><Icon size={12} />{d > 0 ? '+' : ''}{d.toLocaleString()}{unit}</Badge>
}

export default function SessionDetail() {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const { state, run } = useStore()
  const t = useT()
  const [confirm, setConfirm] = useState(false)
  const session = state.sessions.find((s) => s.id === sessionId)
  if (!session) return <EmptyState title={t('Workout not found')} text={t('It may have been deleted.')} action={<Link to="/progress" className="btn btn-primary">{t('Progress')}</Link>} />
  const previous = previousComparable(state.sessions, session)

  return (
    <div className="space-y-4">
      <Link to="/progress" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft size={15} /> {t('Progress')}</Link>
      <PageHeader eyebrow={formatDate(session.startedAt, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} title={t(session.name)} subtitle={previous ? t('Compared with {date}', { date: formatDate(previous.startedAt) }) : t('First recorded session of this workout.')}
        actions={<button type="button" className="btn btn-danger" onClick={() => setConfirm(true)}><Trash2 size={15} /> {t('Delete')}</button>} />
      <div className="grid grid-cols-3 gap-3">
        <Stat label={t('Duration')} value={`${Math.round(session.durationSec / 60)} ${t('min')}`} />
        <Stat label={t('Sets')} value={sessionSets(session)} hint={previous && <Delta now={sessionSets(session)} before={sessionSets(previous)} />} />
        <Stat label={t('Volume')} value={`${sessionVolume(session).toLocaleString()} kg`} hint={previous && <Delta now={sessionVolume(session)} before={sessionVolume(previous)} unit=" kg" />} />
      </div>
      <Recommendations filter={(r) => r.sessionId === session.id} title={t('Suggested for next time')} />
      <ul className="space-y-3">
        {session.exercises.map((e) => {
          const before = previous?.exercises.find((p) => p.exerciseId === e.exerciseId && doneSets(p).length)
          return (
            <li key={e.key} className="card !p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link to={`/exercises/${e.exerciseId}`} className="font-semibold">{t(getExercise(e.exerciseId).name)}</Link>
                <div className="flex gap-1.5">
                  {e.skipped && <Badge tone="warn">{t('Skipped')}</Badge>}
                  {!e.skipped && e.goodForm === false && <Badge tone="warn">{t('Form broke down')}</Badge>}
                  {before && !e.skipped && <Delta now={entryVolume(e)} before={entryVolume(before)} unit=" kg" />}
                </div>
              </div>
              <p className="mt-1 text-sm">{setsText(e, t('No sets'))}</p>
              {before && <p className="text-xs text-muted">{t('Previous')}: {setsText(before, t('No sets'))}</p>}
            </li>
          )
        })}
      </ul>
      {session.notes && <div className="card"><p className="label">{t('Notes')}</p><p className="text-sm">{session.notes}</p></div>}
      {confirm && (
        <ConfirmDialog danger title={t('Delete this workout?')} message={t('It will be removed from your history and charts.')} confirmLabel={t('Delete')} onClose={() => setConfirm(false)}
          onConfirm={() => { run(deleteSession, session.id); navigate('/progress') }} />
      )}
    </div>
  )
}
