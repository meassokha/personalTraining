import { createContext, useContext, useSyncExternalStore } from 'react'

/** Null in a normal browser, where data stays on the device and nobody is signed in. */
export const AccountContext = createContext(null)

export const useAccount = () => useContext(AccountContext)

const idle = () => () => {}
const saved = () => 'saved'

export function useSyncStatus() {
  const account = useAccount()
  return useSyncExternalStore(account?.storage.subscribe ?? idle, account?.storage.getStatus ?? saved)
}
