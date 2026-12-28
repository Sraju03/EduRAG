import { createContext, use, useLayoutEffect, type ReactNode } from 'react'
import { useConversations } from '../hooks/useConversations'
import { useDocuments } from '../hooks/useDocuments'
import { useStoredState } from '../hooks/useStoredState'
import { useUploads } from '../hooks/useUploads'
import type { Preferences, Profile } from '../lib/types'

const DEFAULT_PROFILE: Profile = { name: 'App User', email: '', jobTitle: '', company: '', photo: '' }
const DEFAULT_PREFERENCES: Preferences = { theme: 'light', enterToSend: true }

function useAppState() {
  const documents = useDocuments()
  const uploads = useUploads(documents.save)
  const conversations = useConversations(documents.items)
  const [profile, setProfile] = useStoredState('EduRAG.profile', DEFAULT_PROFILE)
  const [preferences, setPreferences] = useStoredState('EduRAG.preferences', DEFAULT_PREFERENCES)

  useLayoutEffect(() => {
    const system = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = preferences.theme === 'dark' || (preferences.theme === 'system' && system.matches)
      document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    }
    apply()
    system.addEventListener('change', apply)
    return () => system.removeEventListener('change', apply)
  }, [preferences.theme])

  return { documents, uploads, conversations, profile, setProfile, preferences, setPreferences }
}

const AppContext = createContext<ReturnType<typeof useAppState> | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  return <AppContext value={useAppState()}>{children}</AppContext>
}

export function useApp() {
  const state = use(AppContext)
  if (!state) throw new Error('useApp must be used inside AppProvider')
  return state
}
