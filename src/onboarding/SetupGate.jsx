import { useAccount } from '../account/account'
import { isOnboarded } from '../store/actions'
import { useStore } from '../store/store'
import ChoosePlan from './ChoosePlan'
import Onboarding from './Onboarding'

/** First visit: personal details, then (with an account) the free trial or a subscription. */
export function SetupGate({ children }) {
  const { state } = useStore()
  const account = useAccount()
  if (!isOnboarded(state)) return <Onboarding />
  if (account?.access.status === 'new') return <ChoosePlan />
  return children
}
