import { Link, useNavigate } from 'react-router-dom'
import { CalendarClock, CheckCircle2, ChevronRight, Dumbbell, Flame, Moon, Play, Sparkles, Trophy, Weight } from 'lucide-react'
import { Recommendations } from '../components/Recommendations'
import { Badge, EmptyState, Notice, PageHeader, ProgressBar, Stat } from '../components/ui'
import { getExercise } from '../data/exercises'
import { muscleShort } from '../data/muscles'
import { personalRecords, sessionSets, sessionVolume, weekStreak, weeklyBuckets } from '../engine/analytics'
import { estimateMinutes } from '../engine/duration'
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
  const navigate = useNavigate()
  const { plans, sessions, profile, activeSession } = state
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
  const featured = today.day && !today.done ? { day: today.day, label: "Today's workout" } : next ? { day: next.day, label: next.offset === 0 ? "Today's workout" : `Next: ${WEEKDAYS[next.day.weekday]}`, date: next.date } : null

  const begin = (day) => {
    if (!activeSession) run(startWorkout, plan.id, day.id)
    navigate('/workout')
  }

  return (
    <div className="space-y-5">
      <PageHeader eyebrow={formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })} title={greeting()} subtitle="Steady, progressive training for muscle and metabolic health." />

      {!state.setupDone && (
        <Notice
          tone="accent"
          title="Check your equipment first"
          action={
            <div className="flex gap-2">
              <Link to="/profile#equipment" className="btn btn-primary btn-sm" onClick={() => run(completeSetup)}>Review</Link>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => run(completeSetup)}>Looks right</button>
            </div>
          }
        >
          I have assumed dumbbells, plates, an adjustable bench, bands and a mat at home.
        </Notice>
      )}

      {!plan ? (
        <EmptyState
          icon={Sparkles}
          title={plans.length ? 'No active plan' : 'Build your first training plan'}
          text={plans.length ? 'Activate one of your saved plans, or generate a new one.' : 'Generate a weekly schedule matched to your goal, time and equipment.'}
          action={
            <div className="flex gap-2">
              <Link to="/plan/new" className="btn btn-primary">Generate a plan</Link>
              {plans.length > 0 && <Link to="/plan" className="btn btn-ghost">My plans</Link>}
            </div>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <section className="card relative overflow-hidden !border-accent/30">
            <div className="pointer-events-none absolute -top-20 -right-16 size-56 rounded-full bg-accent/10 blur-3xl" />
            {today.done ? (
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-emerald-500"><CheckCircle2 size={18} /> Today's training is logged. Nice work.</p>
            ) : today.isRest ? (
              <p className="mb-3 flex items-center gap-2 text-sm text-muted"><Moon size={17} /> Today is a rest day. A gentle walk is a good idea.</p>
            ) : null}
            {featured ? (
              <>
                <p className="eyebrow">{featured.label}</p>
                <h2 className="mt-1 text-2xl font-bold">{featured.day.name}</h2>
                <p className="mt-1 text-sm text-muted">
                  {featured.day.items.length} exercises · about {estimateMinutes(featured.day.items, plan.config.duration)} min · {profile.preferredTime}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">{dayMuscles(featured.day.items).slice(0, 6).map((m) => <Badge key={m}>{muscleShort(m)}</Badge>)}</div>
                <ol className="mt-3 space-y-1 text-sm">
                  {featured.day.items.slice(0, 4).map((i) => <li key={i.uid} className="flex justify-between gap-3"><span className="truncate">{getExercise(i.exerciseId).name}</span><span className="shrink-0 text-muted">{i.sets} × {i.repMin}–{i.repMax}</span></li>)}
                  {featured.day.items.length > 4 && <li className="text-muted">+ {featured.day.items.length - 4} more</li>}
                </ol>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" className="btn btn-primary" disabled={!featured.day.items.length} onClick={() => begin(featured.day)}><Play size={16} /> {activeSession ? 'Resume workout' : 'Start workout'}</button>
                  <Link to={`/plan/${plan.id}`} className="btn btn-ghost">View plan</Link>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted">This plan has no training days. <Link className="text-accent-text underline" to={`/plan/${plan.id}`}>Add one</Link>.</p>
            )}
          </section>

          <section className="card">
            <h2 className="h2 mb-1">This week</h2>
            <p className="mb-3 text-sm text-muted">{thisWeek.workouts} of {target} sessions</p>
            <ProgressBar ratio={thisWeek.workouts / (target || 1)} label="Weekly training progress" />
            <ol className="mt-4 grid grid-cols-7 gap-1 text-center">
              {week.map((d) => (
                <li key={d.weekday} title={d.day?.name ?? 'Rest'}>
                  <p className="text-[11px] text-muted">{WEEKDAYS[d.weekday].slice(0, 2)}</p>
                  <div className={cx('mt-1 grid aspect-square place-items-center rounded-lg text-xs font-semibold', d.done ? 'bg-accent text-accent-ink' : d.day ? 'border border-accent/50' : 'bg-raised text-muted', d.isToday && 'ring-2 ring-ink/60')}>
                    {d.done ? <CheckCircle2 size={15} /> : d.day ? <Dumbbell size={14} /> : '·'}
                  </div>
                </li>
              ))}
            </ol>
            {next && (
              <p className="mt-4 flex items-center gap-2 text-sm"><CalendarClock size={16} className="text-accent-text" />
                <span><span className="text-muted">Next session:</span> {next.offset === 0 ? 'Today' : next.offset === 1 ? 'Tomorrow' : formatDate(next.date)} · {next.day.name}</span>
              </p>
            )}
          </section>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Training streak" value={`${streak} wk`} hint={`weeks with ${Math.max(1, target - 1)}+ sessions`} icon={Flame} />
        <Stat label="Workouts" value={sessions.length} hint="all time" icon={Dumbbell} />
        <Stat label="Total volume" value={totalVolume >= 10000 ? `${(totalVolume / 1000).toFixed(1)} t` : `${totalVolume.toLocaleString()} kg`} hint="load × reps" icon={Weight} />
        <Stat label="Exercises with records" value={personalRecords(sessions).length} hint="see Progress" icon={Trophy} />
      </div>

      <Recommendations />

      {insights.map((i) => (
        <Notice
          key={i.id}
          tone={i.kind === 'warning' ? 'warn' : 'info'}
          title={i.title}
          action={
            i.action.type === 'deload' ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => { const copy = deloadCopy(plan); run(savePlan, copy); navigate(`/plan/${copy.id}`) }}>{i.action.label}</button>
            ) : (
              <Link to={i.action.to} className="btn btn-ghost btn-sm">{i.action.label}</Link>
            )
          }
        >
          {i.text}
        </Notice>
      ))}

      <section className="card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="h2">Recent workouts</h2>
          <Link to="/progress" className="text-sm font-medium text-accent-text">All progress</Link>
        </div>
        {recent.length ? (
          <ul className="divide-y divide-line">
            {recent.map((s) => (
              <li key={s.id}>
                <Link to={`/history/${s.id}`} className="flex items-center justify-between gap-3 py-3">
                  <span>
                    <span className="block text-sm font-semibold">{s.name}</span>
                    <span className="text-xs text-muted">{formatDate(s.startedAt)} · {Math.round(s.durationSec / 60)} min · {sessionSets(s)} sets · {sessionVolume(s).toLocaleString()} kg</span>
                  </span>
                  <ChevronRight size={17} className="text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-4 text-sm text-muted">No workouts yet. Your history appears here after your first session.</p>
        )}
      </section>

      <p className="text-xs text-muted">{DISCLAIMER}</p>
    </div>
  )
}
