import { ChevronsRight, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApp } from '../state/AppState'
import { Avatar } from './Avatar'
import { CommandSearch } from './CommandSearch'
import { Notifications } from './Notifications'

export function TopBar() {
  const { profile } = useApp()
  return (
    <header className="topbar">
      <Link className="logo" to="/" aria-label="EduRAG home">
        <ChevronsRight size={28} strokeWidth={2.4} />
        <span className="logo-text">
          Edu<b>RAG</b>
        </span>
      </Link>
      <CommandSearch />
      <div className="topbar-right">
        <Notifications />
        <span className="plan">
          <Sparkles size={12} /> Gratuit
        </span>
        <Link to="/settings/profile" aria-label="Your profile" title={profile.name}>
          <Avatar profile={profile} />
        </Link>
      </div>
    </header>
  )
}
