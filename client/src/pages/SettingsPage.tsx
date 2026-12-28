import { useRef, useState } from 'react'
import { Database, SlidersHorizontal, UserRound } from 'lucide-react'
import { Navigate, NavLink, useParams } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { ConfirmModal } from '../components/Modal'
import { formatSize } from '../lib/files'
import type { Preferences } from '../lib/types'
import { toAvatar } from '../lib/utils'
import { useApp } from '../state/AppState'

const SECTIONS = {
  profile: { label: 'Profile', icon: UserRound, view: ProfileSettings },
  preferences: { label: 'Preferences', icon: SlidersHorizontal, view: PreferenceSettings },
  data: { label: 'Your data', icon: Database, view: DataSettings },
}

export function SettingsPage() {
  const { section = '' } = useParams()
  if (!Object.hasOwn(SECTIONS, section)) return <Navigate to="/settings/profile" replace />
  const View = SECTIONS[section as keyof typeof SECTIONS].view

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <h1>Settings</h1>
          <p>Manage your profile, preferences and data.</p>
        </div>
      </div>
      <div className="settings">
        <nav aria-label="Settings">
          {Object.entries(SECTIONS).map(([key, { label, icon: Icon }]) => (
            <NavLink key={key} className="nav-item" to={`/settings/${key}`}><Icon size={16} /> {label}</NavLink>
          ))}
        </nav>
        <View />
      </div>
    </main>
  )
}

function ProfileSettings() {
  const { profile, setProfile } = useApp()
  const [draft, setDraft] = useState(profile)
  const [note, setNote] = useState<{ text: string; error?: boolean } | null>(null)
  const photo = useRef<HTMLInputElement>(null)
  const changed = JSON.stringify(draft) !== JSON.stringify(profile)

  const field = (key: 'name' | 'email' | 'jobTitle' | 'company') => ({
    className: 'input',
    value: draft[key],
    maxLength: 100,
    onChange: (e: { target: { value: string } }) => {
      setNote(null)
      setDraft({ ...draft, [key]: e.target.value })
    },
  })

  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault()
        const name = draft.name.trim()
        if (!name) return setNote({ text: 'Enter your name.', error: true })
        const saved = { ...draft, name }
        setDraft(saved)
        setProfile(saved)
        setNote({ text: 'Profile saved.' })
      }}
    >
      <h2>Profile</h2>
      <div className="photo-row">
        <Avatar profile={draft} large />
        <button type="button" className="button" onClick={() => photo.current?.click()}>Change photo</button>
        {draft.photo && (
          <button type="button" className="button" onClick={() => { setNote(null); setDraft({ ...draft, photo: '' }) }}>Remove</button>
        )}
        <input
          ref={photo}
          type="file"
          accept="image/*"
          hidden
          onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            try {
              const image = await toAvatar(file)
              setDraft((d) => ({ ...d, photo: image }))
              setNote(null)
            } catch {
              setNote({ text: 'That image could not be read. Try a PNG or JPG.', error: true })
            }
          }}
        />
      </div>
      <div className="field-grid">
        <label>Full name<input {...field('name')} autoComplete="name" required /></label>
        <label>Email<input {...field('email')} type="email" autoComplete="email" placeholder="you@example.com" /></label>
        <label>Job title<input {...field('jobTitle')} autoComplete="organization-title" /></label>
        <label>Company<input {...field('company')} autoComplete="organization" /></label>
      </div>
      <footer>
        {note && <span className={note.error ? 'form-note error' : 'form-note'} role="status">{note.text}</span>}
        <button type="button" className="button" disabled={!changed} onClick={() => { setDraft(profile); setNote(null) }}>Cancel</button>
        <button className="button primary" disabled={!changed}>Save changes</button>
      </footer>
    </form>
  )
}

function PreferenceSettings() {
  const { preferences, setPreferences } = useApp()
  const set = (change: Partial<Preferences>) => setPreferences((p) => ({ ...p, ...change }))

  return (
    <section className="panel">
      <h2>Preferences</h2>
      <div className="setting">
        <div>
          <h3 id="theme-label">Theme</h3>
          <p>System follows your device.</p>
        </div>
        <div className="segmented" role="radiogroup" aria-labelledby="theme-label">
          {(['light', 'dark', 'system'] as const).map((theme) => (
            <label key={theme}>
              <input type="radio" name="theme" checked={preferences.theme === theme} onChange={() => set({ theme })} />
              <span>{theme}</span>
            </label>
          ))}
        </div>
      </div>
      <label className="setting">
        <div>
          <h3>Press Enter to send</h3>
          <p>{preferences.enterToSend ? 'Shift+Enter adds a new line.' : 'Enter adds a new line. ⌘ or Ctrl+Enter sends.'}</p>
        </div>
        <input type="checkbox" role="switch" className="switch" checked={preferences.enterToSend} onChange={(e) => set({ enterToSend: e.target.checked })} />
      </label>
    </section>
  )
}

function DataSettings() {
  const { documents, uploads, conversations } = useApp()
  const [confirming, setConfirming] = useState<'documents' | 'conversations' | null>(null)
  const [failed, setFailed] = useState(false)
  const totalSize = documents.items.reduce((sum, d) => sum + d.size, 0)
  const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`

  async function clearDocuments() {
    try {
      await documents.clear()
      uploads.clearFinished()
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }

  return (
    <section className="panel">
      <h2>Your data</h2>
      <p className="panel-text">Your files, conversations and profile are stored only in this browser.</p>
      {failed && <p className="alert" role="alert">Your documents could not be deleted. Try again.</p>}
      <div className="setting">
        <div>
          <h3>Documents</h3>
          <p>{count(documents.items.length, 'document')}, {formatSize(totalSize)}</p>
        </div>
        <button className="button danger" disabled={!documents.items.length} onClick={() => setConfirming('documents')}>Delete all documents</button>
      </div>
      <div className="setting">
        <div>
          <h3>Conversations</h3>
          <p>{count(conversations.items.length, 'conversation')}</p>
        </div>
        <button className="button danger" disabled={!conversations.items.length} onClick={() => setConfirming('conversations')}>Delete all conversations</button>
      </div>
      {confirming && (
        <ConfirmModal
          title={`Delete all ${confirming}?`}
          text="This can’t be undone."
          action="Delete all"
          onConfirm={confirming === 'documents' ? () => void clearDocuments() : conversations.clear}
          onClose={() => setConfirming(null)}
        />
      )}
    </section>
  )
}
