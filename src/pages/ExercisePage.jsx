import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { ExerciseDetail } from '../components/ExerciseDetail'
import { EmptyState, PageHeader } from '../components/ui'
import { getExercise } from '../data/exercises'
import { exerciseSeries } from '../engine/analytics'
import { useT } from '../i18n/i18n'
import { formatDate } from '../lib/utils'
import { useStore } from '../store/store'

export default function ExercisePage() {
  const { exerciseId } = useParams()
  const navigate = useNavigate()
  const { state } = useStore()
  const t = useT()
  const exercise = getExercise(exerciseId)
  if (!exercise) return <EmptyState title={t('Exercise not found')} text={t('It is not in the library.')} action={<Link to="/exercises" className="btn btn-primary">{t('Library')}</Link>} />
  const history = exerciseSeries(state.sessions, exercise.id).slice(-5).reverse()
  return (
    <div className="space-y-4">
      <button type="button" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink" onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/exercises'))}>
        <ArrowLeft size={15} /> {t('Go back')}
      </button>
      <PageHeader eyebrow={t(exercise.category)} title={t(exercise.name)} />
      <ExerciseDetail key={exercise.id} exercise={exercise} />
      {history.length > 0 && (
        <section className="card">
          <h3 className="h2 mb-2">{t('Your recent performance')}</h3>
          <ul className="divide-y divide-line text-sm">
            {history.map((h) => (
              <li key={h.date} className="flex justify-between py-2"><span className="text-muted">{formatDate(h.date)}</span><span>{h.weight ? `${h.weight} kg × ` : ''}{h.reps} {exercise.unit === 'sec' ? t('sec') : t('reps')}</span></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
