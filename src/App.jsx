import { lazy, Suspense } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { AccountGate } from './account/AccountGate'
import { Layout } from './components/Layout'
import { EmptyState } from './components/ui'
import Dashboard from './pages/Dashboard'
import ExercisePage from './pages/ExercisePage'
import Generator from './pages/Generator'
import Library from './pages/Library'
import PlanEditor from './pages/PlanEditor'
import Plans from './pages/Plans'
import Profile from './pages/Profile'
import SessionDetail from './pages/SessionDetail'
import Settings from './pages/Settings'
import Subscribe from './pages/Subscribe'
import Workout from './pages/Workout'

const Progress = lazy(() => import('./pages/Progress'))

const failure = (
  <div className="p-6">
    <EmptyState title="Something went wrong" text="Reload the page. Your saved data is not affected." action={<button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Reload</button>} />
  </div>
)

// Not hash routing: Telegram passes its launch data in the URL hash. vercel.json rewrites paths to index.html.
const router = createBrowserRouter([
  {
    element: <Layout />,
    errorElement: failure,
    children: [
      { path: '/', element: <Dashboard /> },
      { path: '/plan', element: <Plans /> },
      { path: '/plan/new', element: <Generator /> },
      { path: '/plan/:planId', element: <PlanEditor /> },
      { path: '/exercises', element: <Library /> },
      { path: '/exercises/:exerciseId', element: <ExercisePage /> },
      { path: '/workout', element: <Workout /> },
      { path: '/progress', element: <Suspense fallback={<p className="text-muted">Loading…</p>}><Progress /></Suspense> },
      { path: '/history/:sessionId', element: <SessionDetail /> },
      { path: '/profile', element: <Profile /> },
      { path: '/settings', element: <Settings /> },
      { path: '/subscribe', element: <Subscribe /> },
      { path: '*', element: <EmptyState title="Page not found" text="Use the navigation to continue." /> },
    ],
  },
])

export default function App() {
  return (
    <AccountGate>
      <RouterProvider router={router} />
    </AccountGate>
  )
}
