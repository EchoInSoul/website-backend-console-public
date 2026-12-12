import { createContext, useContext } from 'react'
import type { ReactNode } from 'react'

const PublicApiStatusContext = createContext(false)

type PublicApiStatusProviderProps = {
  unavailable: boolean
  children: ReactNode
}

export function PublicApiStatusProvider({
  unavailable,
  children,
}: PublicApiStatusProviderProps) {
  return (
    <PublicApiStatusContext.Provider value={unavailable}>
      {children}
    </PublicApiStatusContext.Provider>
  )
}

export function usePublicApiUnavailable(): boolean {
  return useContext(PublicApiStatusContext)
}
