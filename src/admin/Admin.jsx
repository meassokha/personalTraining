import { useEffect, useState } from 'react'
import { ArrowLeft, BadgeCheck, Clock, Hourglass, Receipt, UserX, Users as UsersIcon } from 'lucide-react'
import { Chips, Notice, PageHeader, Stat } from '../components/ui'
import { webApp } from '../lib/telegram'
import Khqr from './Khqr'
import Payments from './Payments'
import Promos from './Promos'
import { useAdminData } from './useAdmin'
import Users from './Users'

// A full page load, so the app is rebuilt with the latest account details.
const toApp = () => window.location.assign('/')

export default function Admin() {
  const [tab, setTab] = useState('payments')
  const { data, error, reload } = useAdminData('admin?view=overview')
  const stats = data?.stats
  const show = (key) => stats?.[key] ?? '–'

  useEffect(() => {
    if (!webApp?.isVersionAtLeast('6.1')) return undefined
    webApp.BackButton.onClick(toApp)
    webApp.BackButton.show()
    return () => webApp.BackButton.offClick(toApp)
  }, [])

  const tabs = [
    { id: 'payments', name: stats?.pending ? `Payments (${stats.pending})` : 'Payments' },
    { id: 'users', name: 'Users' },
    { id: 'promos', name: 'Promo codes' },
    { id: 'khqr', name: 'KHQR' },
  ]

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-5 sm:px-6">
      <PageHeader eyebrow="Admin" title="Subscriptions" actions={<button type="button" className="btn btn-ghost btn-sm" onClick={toApp}><ArrowLeft size={14} /> Back to app</button>} />
      {error && <Notice tone="bad">{error}</Notice>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Waiting" value={show('pending')} icon={Hourglass} />
        <Stat label="Subscribed" value={show('active')} icon={BadgeCheck} />
        <Stat label="On trial" value={show('trial')} icon={Clock} />
        <Stat label="Expired" value={show('expired')} icon={UserX} />
        <Stat label="All users" value={show('users')} icon={UsersIcon} />
        <Stat label="Paid, 30 days" value={show('approved30')} icon={Receipt} />
      </div>
      <Chips label="Section" options={tabs} value={tab} onChange={setTab} />
      {tab === 'payments' && <Payments onChange={reload} />}
      {tab === 'users' && <Users onChange={reload} />}
      {tab === 'promos' && <Promos />}
      {tab === 'khqr' && <Khqr />}
    </div>
  )
}
