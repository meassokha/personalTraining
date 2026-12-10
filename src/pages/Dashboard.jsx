import { Link, useNavigate } from 'react-router-dom'
import { useAccount } from '../account/account'
import { CalendarClock, CheckCircle2, ChevronRight, Dumbbell, Flame, Moon, Play, Sparkles, Trophy, Weight } from 'lucide-react'
import { MuscleBanner } from '../components/MuscleBanner'
import { Recommendations } from '../components/Recommendations'
import { Badge, EmptyState, Notice, PageHeader, ProgressBar, Stat } from '../components/ui'
import { getExercise } from '../data/exercises'
import { muscleShort } from '../data/muscles'
import { personalRecords, sessionSets, sessionVolume, weekStreak, weeklyBuckets } from '../engine/analytics'
import { estimateMinutes } from '../engine/duration'
import { useT } from '../i18n/i18n'
import { DISCLAIMER } from '../engine/health'
import { deloadCopy, trainingInsights } from '../engine/insights'
import { dayMuscles } from '../engine/planGenerator'
import { activePlan, nextSession, todayInfo, weekOverview } from '../engine/schedule'
import { cx, formatDate, WEEKDAYS } from '../lib/utils'
import { completeSetup, savePlan, startWorkout } from '../store/actions'
import { useStore } from '../store/store'

const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export default function Dashboard() {
  const { state, run } = useStore()
  const t = useT()
  const navigate = useNavigate()
  const { plans, sessions, profile, activeSession } = state
  const account = useAccount()
  const name = profile.name.trim() || account?.user.firstName
  const plan = activePlan(plans)
  const today = todayInfo(plan, sessions)
  const next = nextSession(plan, sessions)
  const week = weekOverview(plan, sessions)
  const thisWeek = weeklyBuckets(sessions, 1)[0]
  const target = plan?.days.length ?? profile.daysPerWeek
  const streak = weekStreak(sessions, Math.max(1, target - 1))
  const totalVolume = sessions.reduce((t, s) => t + sessionVolume(s), 0)
  const insights = trainingInsights({ plan, sessions, profile })
  const recent = [...sessions].reverse().slice(0, 4)
  const featured = today.day && !today.done ? { day: today.day, label: t("Today's workout") } : next ? { day: next.day, label: next.offset === 0 ? t("Today's workout") : `${t('Next')}: ${t(WEEKDAYS[next.day.weekday])}`, date: next.date } : null

  const begin = (day) => {
    if (!activeSession) run(startWorkout, plan.id, day.id)
    navigate('/workout')
  }

  return (
    <div className="space-y-5">
      <PageHeader eyebrow={formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })} title={name ? `${t(greeting())}, ${name}` : t(greeting())} subtitle={t('Steady, progressive training for muscle and metabolic health.')} />

      {!state.setupDone && (
        <Notice
          tone="accent"
          title={t('Check your equipment first')}
          action={
            <div className="flex gap-2">
              <Link to="/profile#equipment" className="btn btn-primary btn-sm" onClick={() => run(completeSetup)}>{t('Review')}</Link>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => run(completeSetup)}>{t('Looks right')}</button>
            </div>
          }
        >
          {t('I have assumed dumbbells, plates, an adjustable bench, bands and a mat at home.')}
        </Notice>
      )}

      {!plan ? (
        <EmptyState
          icon={Sparkles}
          title={t(plans.length ? 'No active plan' : 'Build your first training plan')}
          text={t(plans.length ? 'Activate one of your saved plans, or generate a new one.' : 'Generate a weekly schedule matched to your goal, time and equipment.')}
          action={
            <div className="flex gap-2">
              <Link to="/plan/new" className="btn btn-primary">{t('Generate a plan')}</Link>
              {plans.length > 0 && <Link to="/plan" className="btn btn-ghost">{t('My plans')}</Link>}
            </div>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <section className="card relative overflow-hidden !border-accent/30">
            <div className="pointer-events-none absolute -top-20 -right-16 size-56 rounded-full bg-accent/10 blur-3xl" />
            {today.done ? (
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-emerald-500"><CheckCircle2 size={18} /> {t("Today's training is logged. Nice work.")}</p>
            ) : today.isRest ? (
              <p className="mb-3 flex items-center gap-2 text-sm text-muted"><Moon size={17} /> {t('Today is a rest day. A gentle walk is a good idea.')}</p>
            ) : null}
            {featured ? (
              <>
                <MuscleBanner day={featured.day} eyebrow={featured.label} title={t(featured.day.name)}
                  subtitle={`${t('{n} exercises · about {m} min', { n: featured.day.items.length, m: estimateMinutes(featured.day.items, plan.config.duration) })} · ${profile.preferredTime}`} />
                <div className="mt-3 flex flex-wrap gap-1.5">{dayMuscles(featured.day.items).slice(0, 6).map((m) => <Badge key={m}>{t(muscleShort(m))}</Badge>)}</div>
                <ol className="mt-3 space-y-1 text-sm">
                  {featured.day.items.slice(0, 4).map((i) => <li key={i.uid} className="flex justify-between gap-3"><span className="truncate">{t(getExercise(i.exerciseId).name)}</span><span className="shrink-0 text-muted">{i.sets} × {i.repMin}–{i.repMax}</span></li>)}
                  {featured.day.items.length > 4 && <li className="text-muted">{t('+ {n} more', { n: featured.day.items.length - 4 })}</li>}
                </ol>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" className="btn btn-primary" disabled={!featured.day.items.length} onClick={() => begin(featured.day)}><Play size={16} /> {activeSession ? t('Resume workout') : t('Start workout')}</button>
                  <Link to={`/plan/${plan.id}`} className="btn btn-ghost">{t('View plan')}</Link>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted">{t('This plan has no training days.')} <Link className="text-accent-text underline" to={`/plan/${plan.id}`}>{t('Add one')}</Link>.</p>
            )}
          </section>

          <section className="card">
            <h2 className="h2 mb-1">{t('This week')}</h2>
            <p className="mb-3 text-sm text-muted">{t('{a} of {b} sessions', { a: thisWeek.workouts, b: target })}</p>
            <ProgressBar ratio={thisWeek.workouts / (target || 1)} label={t('Weekly training progress')} />
            <ol className="mt-4 grid grid-cols-7 gap-1 text-center">
              {week.map((d) => (
                <li key={d.weekday} title={d.day ? t(d.day.name) : t('Rest')}>
                  <p className="text-[11px] text-muted">{t(WEEKDAYS[d.weekday].slice(0, 3))}</p>
                  <div className={cx('mt-1 grid aspect-square place-items-center rounded-lg text-xs font-semibold', d.done ? 'bg-accent text-accent-ink' : d.day ? 'border border-accent/50' : 'bg-raised text-muted', d.isToday && 'ring-2 ring-ink/60')}>
                    {d.done ? <CheckCircle2 size={15} /> : d.day ? <Dumbbell size={14} /> : '·'}
                  </div>
                </li>
              ))}
            </ol>
            {next && (
              <p className="mt-4 flex items-center gap-2 text-sm"><CalendarClock size={16} className="text-accent-text" />
                <span><span className="text-muted">{t('Next session')}:</span> {next.offset === 0 ? t('Today') : next.offset === 1 ? t('Tomorrow') : formatDate(next.date)} · {t(next.day.name)}</span>
              </p>
            )}
          </section>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('Training streak')} value={`${streak} ${t('wk')}`} hint={t('weeks with {n}+ sessions', { n: Math.max(1, target - 1) })} icon={Flame} />
        <Stat label={t('Workouts')} value={sessions.length} hint={t('all time')} icon={Dumbbell} />
        <Stat label={t('Total volume')} value={totalVolume >= 10000 ? `${(totalVolume / 1000).toFixed(1)} t` : `${totalVolume.toLocaleString()} kg`} hint={t('load × reps')} icon={Weight} />
        <Stat label={t('Exercises with records')} value={personalRecords(sessions).length} hint={t('see Progress')} icon={Trophy} />
      </div>

      <Recommendations />

      {insights.map((i) => (
        <Notice
          key={i.id}
          tone={i.kind === 'warning' ? 'warn' : 'info'}
          title={t(i.title)}
          action={
            i.action.type === 'deload' ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => { const copy = deloadCopy(plan); run(savePlan, copy); navigate(`/plan/${copy.id}`) }}>{t(i.action.label)}</button>
            ) : (
              <Link to={i.action.to} className="btn btn-ghost btn-sm">{t(i.action.label)}</Link>
            )
          }
        >
          {t(i.text)}
        </Notice>
      ))}

      <section className="card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="h2">{t('Recent workouts')}</h2>
          <Link to="/progress" className="text-sm font-medium text-accent-text">{t('All progress')}</Link>
        </div>
        {recent.length ? (
          <ul className="divide-y divide-line">
            {recent.map((s) => (
              <li key={s.id}>
                <Link to={`/history/${s.id}`} className="flex items-center justify-between gap-3 py-3">
                  <span>
                    <span className="block text-sm font-semibold">{t(s.name)}</span>
                    <span className="text-xs text-muted">{formatDate(s.startedAt)} · {Math.round(s.durationSec / 60)} {t('min')} · {sessionSets(s)} {t('sets')} · {sessionVolume(s).toLocaleString()} kg</span>
                  </span>
                  <ChevronRight size={17} className="text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-4 text-sm text-muted">{t('No workouts yet. Your history appears here after your first session.')}</p>
        )}
      </section>

      <p className="text-xs text-muted">{t(DISCLAIMER)}</p>
    </div>
  )
}
