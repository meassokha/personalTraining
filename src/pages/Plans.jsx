import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Archive, ArchiveRestore, CalendarDays, Copy, Pause, Play, Plus, Trash2 } from 'lucide-react'
import { MuscleBanner } from '../components/MuscleBanner'
import { Badge, ConfirmDialog, EmptyState, PageHeader } from '../components/ui'
import { nextSession } from '../engine/schedule'
import { useT } from '../i18n/i18n'
import { formatDate, WEEKDAYS } from '../lib/utils'
import { deletePlan, duplicatePlan, savePlan, setPlanStatus } from '../store/actions'
import { useStore } from '../store/store'
import { uid } from '../lib/utils'

const STATUS = { active: ['good', 'Active'], paused: ['neutral', 'Paused'], archived: ['warn', 'Archived'] }

export default function Plans() {
  const { state, run } = useStore()
  const t = useT()
  const navigate = useNavigate()
  const [removing, setRemoving] = useState(null)
  const [showArchived, setShowArchived] = useState(false)
  const order = { active: 0, paused: 1, archived: 2 }
  const archived = state.plans.filter((p) => p.status === 'archived').length
  const list = state.plans.filter((p) => showArchived || p.status !== 'archived').sort((a, b) => order[a.status] - order[b.status])

  // The active plan shows its next session; others show their first day that has exercises.
  const showDay = (p) => (p.status === 'active' && nextSession(p, state.sessions)?.day) || p.days.find((d) => d.items.length)

  const createBlank = () => {
    const now = new Date().toISOString()
    const { goal, duration, equipment, experience } = state.profile
    const plan = {
      id: uid(), name: t('My custom plan'), status: 'paused', createdAt: now, updatedAt: now, notes: [],
      config: { goal, duration, equipment: [...equipment], experience, split: 'custom', days: 1, targets: [] },
      days: [{ id: uid(), weekday: 0, template: 'custom', name: t('Workout A'), items: [], finisher: null }],
    }
    run(savePlan, plan)
    navigate(`/plan/${plan.id}`)
  }

  return (
    <div>
      <PageHeader
        eyebrow={t('Programming')}
        title={t('My Training Plan')}
        subtitle={t('Save several plans. One is active and drives your dashboard.')}
        actions={
          <>
            <button type="button" className="btn btn-ghost" onClick={createBlank}><Plus size={16} /> {t('Blank plan')}</button>
            <Link to="/plan/new" className="btn btn-primary"><CalendarDays size={16} /> {t('Generate plan')}</Link>
          </>
        }
      />
      {!list.length ? (
        <EmptyState icon={CalendarDays} title={t('No plans to show')} text={t('Generate a weekly schedule from your profile, or build one by hand.')} action={<Link to="/plan/new" className="btn btn-primary">{t('Generate a plan')}</Link>} />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {list.map((p) => (
            <li key={p.id} className={`card flex flex-col gap-3 ${p.status === 'active' ? '!border-accent/50' : ''}`}>
              <Link to={`/plan/${p.id}`} className="block">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-semibold">{t(p.name)}</h2>
                  <Badge tone={STATUS[p.status][0]}>{t(STATUS[p.status][1])}</Badge>
                </div>
                <p className="mt-1 text-xs text-muted">{t('Updated')} {formatDate(p.updatedAt)} · {p.days.length} {t('days')} · {p.config.duration} {t('min')}</p>
                <p className="mt-2 text-sm text-muted">{p.days.map((d) => `${t(WEEKDAYS[d.weekday].slice(0, 3))} ${t(d.name)}`).join(' · ') || t('No days yet')}</p>
              </Link>
              {showDay(p) && <MuscleBanner day={showDay(p)} eyebrow={t(WEEKDAYS[showDay(p).weekday])} title={t(showDay(p).name)} />}
              <div className="mt-auto flex flex-wrap gap-2">
                <Link to={`/plan/${p.id}`} className="btn btn-primary btn-sm">{t('Open')}</Link>
                {p.status === 'active' ? (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => run(setPlanStatus, p.id, 'paused')}><Pause size={14} /> {t('Pause')}</button>
                ) : p.status === 'paused' ? (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => run(setPlanStatus, p.id, 'active')}><Play size={14} /> {t('Activate')}</button>
                ) : null}
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => run(duplicatePlan, p.id)}><Copy size={14} /> {t('Duplicate')}</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => run(setPlanStatus, p.id, p.status === 'archived' ? 'paused' : 'archived')}>
                  {p.status === 'archived' ? <><ArchiveRestore size={14} /> {t('Restore')}</> : <><Archive size={14} /> {t('Archive')}</>}
                </button>
                <button type="button" className="btn btn-danger btn-sm ml-auto" onClick={() => setRemoving(p)} aria-label={`${t('Delete')} ${p.name}`}><Trash2 size={14} /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {archived > 0 && (
        <button type="button" className="mt-4 text-sm text-muted underline" onClick={() => setShowArchived((v) => !v)}>
          {showArchived ? t('Hide archived') : t('Show archived')} ({archived})
        </button>
      )}
      {removing && (
        <ConfirmDialog danger title={t('Delete plan?')} message={t('"{name}" will be removed permanently. Your workout history is kept.', { name: removing.name })} confirmLabel={t('Delete plan')} onConfirm={() => run(deletePlan, removing.id)} onClose={() => setRemoving(null)} />
      )}
    </div>
  )
}
