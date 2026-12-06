import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarCheck, ChevronRight, Dumbbell, Flame, LineChart as LineIcon, Trophy, Weight } from 'lucide-react'
import { Bars, Lines } from '../components/charts'
import { Recommendations } from '../components/Recommendations'
import { Chips, EmptyState, PageHeader, Stat } from '../components/ui'
import { getExercise } from '../data/exercises'
import { exerciseSeries, monthlyBuckets, muscleFrequency, performedExerciseIds, personalRecords, sessionSets, sessionVolume, weeklyBuckets, weekStreak } from '../engine/analytics'
import { activePlan } from '../engine/schedule'
import { useT } from '../i18n/i18n'
import { addDays, cx, dateKey, formatDate, startOfWeek } from '../lib/utils'
import { useStore } from '../store/store'

const Panel = ({ title, hint, children }) => (
  <section className="card min-w-0">
    <h2 className="h2">{title}</h2>
    {hint && <p className="mb-2 text-xs text-muted">{hint}</p>}
    <div className="mt-3">{children}</div>
  </section>
)

function Consistency({ sessions }) {
  const t = useT()
  const trained = new Set(sessions.map((s) => dateKey(s.startedAt)))
  const start = addDays(startOfWeek(new Date()), -7 * 11)
  const today = new Date()
  return (
    <div className="grid grid-flow-col grid-rows-7 gap-1" role="img" aria-label={t('Training calendar for the last 12 weeks, {n} training days in total', { n: trained.size })}>
      {Array.from({ length: 84 }, (_, i) => {
        const d = addDays(start, i)
        return <div key={i} title={`${formatDate(d)}${trained.has(dateKey(d)) ? `: ${t('trained')}` : ''}`} className={cx('h-4 rounded-[4px]', trained.has(dateKey(d)) ? 'bg-accent' : d > today ? 'bg-raised/30' : 'bg-raised', dateKey(d) === dateKey(today) && 'ring-1 ring-ink')} />
      })}
    </div>
  )
}

function Strength({ sessions }) {
  const t = useT()
  const ids = performedExerciseIds(sessions).sort((a, b) => getExercise(a).name.localeCompare(getExercise(b).name))
  const [chosen, setChosen] = useState(() => [...ids].sort((a, b) => exerciseSeries(sessions, b).length - exerciseSeries(sessions, a).length)[0])
  const id = ids.includes(chosen) ? chosen : ids[0]
  const ex = getExercise(id)
  const data = exerciseSeries(sessions, id)
  const weighted = data.some((d) => d.weight > 0)
  const first = data[0]
  const latest = data.at(-1)
  const unit = ex.unit === 'sec' ? t('sec') : t('reps')
  return (
    <Panel title={t('Strength progression')}>
      <select className="field mb-3" aria-label={t('Exercise to chart')} value={id} onChange={(e) => setChosen(e.target.value)}>
        {ids.map((i) => <option key={i} value={i}>{t(getExercise(i).name)}</option>)}
      </select>
      <p className="mb-2 text-sm font-semibold">{weighted ? `${first.weight} kg → ${latest.weight} kg` : `${first.reps} → ${latest.reps} ${unit}`}<span className="ml-2 font-normal text-muted">{t(data.length > 1 ? 'over {n} sessions' : 'over 1 session', { n: data.length })}</span></p>
      <Lines data={data} series={weighted ? [{ key: 'weight', name: t('Top weight (kg)'), color: 'var(--accent-text)' }, { key: 'e1rm', name: t('Estimated 1RM (kg)'), color: '#2fb8f5', dash: '5 4' }] : [{ key: 'reps', name: `${t('Best')} ${unit}`, color: 'var(--accent-text)' }]} />
      {weighted && <p className="mt-2 text-xs text-muted">{t('Solid: top weight. Dashed: estimated one-rep max (Epley), a trend indicator rather than something to test.')}</p>}
    </Panel>
  )
}

export default function Progress() {
  const { state } = useStore()
  const t = useT()
  const { sessions } = state
  const [tab, setTab] = useState('overview')
  const plan = activePlan(state.plans)
  const target = plan?.days.length ?? state.profile.daysPerWeek

  if (!sessions.length) {
    return (
      <>
        <PageHeader eyebrow={t('Tracking')} title={t('Progress')} />
        <EmptyState icon={LineIcon} title={t('No data yet')} text={t('Complete a workout to see volume, strength and consistency charts.')} action={<Link to="/workout" className="btn btn-primary">{t('Start a workout')}</Link>} />
      </>
    )
  }

  const weeks = weeklyBuckets(sessions, 8)
  const records = personalRecords(sessions)
  const muscles = muscleFrequency(sessions)
  const volume = sessions.reduce((t, s) => t + sessionVolume(s), 0)
  const lastFour = weeks.slice(-4).reduce((t, w) => t + w.workouts, 0)

  return (
    <div className="space-y-4">
      <PageHeader eyebrow={t('Tracking')} title={t('Progress')} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('Total workouts')} value={sessions.length} icon={Dumbbell} />
        <Stat label={t('Weekly frequency')} value={(lastFour / 4).toFixed(1)} hint={t('average, last 4 weeks')} icon={CalendarCheck} />
        <Stat label={t('Total volume')} value={`${Math.round(volume).toLocaleString()} kg`} icon={Weight} />
        <Stat label={t('Streak')} value={`${weekStreak(sessions, Math.max(1, target - 1))} ${t('wk')}`} icon={Flame} />
      </div>
      <Recommendations />
      <Chips label={t('Progress view')} options={[{ id: 'overview', name: t('Overview') }, { id: 'strength', name: t('Strength & records') }, { id: 'history', name: t('History') }]} value={tab} onChange={setTab} />

      {tab === 'overview' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title={t('Weekly training volume')} hint={t('Load × reps, last 8 weeks')}><Bars data={weeks} y="volume" name={t('Volume')} unit=" kg" /></Panel>
          <Panel title={t('Workouts per week')} hint={`${t('Plan target')}: ${target}`}><Bars data={weeks} y="workouts" name={t('Workouts')} /></Panel>
          <Panel title={t('Muscle group frequency')} hint={t('Completed sets, last 28 days')}><Bars data={muscles.map((m) => ({ ...m, group: t(m.group) }))} x="group" y="sets" name={t('Sets')} layout="vertical" />
            <p className="mt-2 text-xs text-muted">{muscles.filter((m) => m.sessions).map((m) => `${t(m.group)}: ${m.sessions}×`).join(' · ') || t('No sets in this period.')}</p>
          </Panel>
          <Panel title={t('Monthly consistency')} hint={t('Workouts per month')}><Bars data={monthlyBuckets(sessions)} y="workouts" name={t('Workouts')} /></Panel>
          <Panel title={t('Training calendar')} hint={t('Last 12 weeks, Monday at the top')}><Consistency sessions={sessions} /></Panel>
        </div>
      )}

      {tab === 'strength' && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Strength sessions={sessions} />
          <Panel title={t('Personal records')}>
            <ul className="divide-y divide-line">
              {records.map((r) => (
                <li key={r.exerciseId} className="flex items-center gap-3 py-2.5">
                  <Trophy size={16} className="shrink-0 text-amber-500" />
                  <Link to={`/exercises/${r.exerciseId}`} className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{t(r.name)}</span>
                    <span className="text-xs text-muted">{formatDate(r.best.date)}{r.weighted && r.e1rm ? ` · ${t('est. 1RM')} ${r.e1rm} kg` : ''}</span>
                  </Link>
                  <span className="text-sm font-bold whitespace-nowrap">{r.weighted ? `${r.best.weight} kg × ${r.best.reps}` : `${r.best.reps} ${r.unit === 'sec' ? t('sec') : t('reps')}`}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}

      {tab === 'history' && (
        <section className="card">
          <ul className="divide-y divide-line">
            {[...sessions].reverse().map((s) => (
              <li key={s.id}>
                <Link to={`/history/${s.id}`} className="flex items-center justify-between gap-3 py-3">
                  <span>
                    <span className="block text-sm font-semibold">{t(s.name)}</span>
                    <span className="text-xs text-muted">{formatDate(s.startedAt, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · {Math.round(s.durationSec / 60)} {t('min')} · {sessionSets(s)} {t('sets')} · {sessionVolume(s).toLocaleString()} kg</span>
                  </span>
                  <ChevronRight size={17} className="text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
