import {
  FileText, House, MessageSquare, PanelLeftClose, PanelLeftOpen, Settings, type LucideIcon,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useApp } from '../state/AppState'

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { documents, conversations } = useApp()
  const Toggle = collapsed ? PanelLeftOpen : PanelLeftClose
  return (
    <aside className={collapsed ? 'sidebar collapsed' : 'sidebar'}>
      <button
        className="icon-button sidebar-toggle"
        onClick={onToggle}
        aria-expanded={!collapsed}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        <Toggle size={16} />
      </button>
      <nav aria-label="Main">
        <NavItem to="/" icon={House} label="Home" />
        <h2>Library</h2>
        <NavItem to="/documents" icon={FileText} label="Documents" count={documents.items.length} />
        <h2>AI Assistant</h2>
        <NavItem to="/conversations" icon={MessageSquare} label="Conversations" count={conversations.items.length} />
        <div className="nav-spacer" />
        <NavItem to="/settings" icon={Settings} label="Settings" />
      </nav>
    </aside>
  )
}

function NavItem({ to, icon: Icon, label, count }: { to: string; icon: LucideIcon; label: string; count?: number }) {
  return (
    <NavLink className="nav-item" to={to} end={to === '/'} title={label}>
      <Icon size={17} />
      <span className="nav-label">{label}</span>
      {count !== undefined && <span className="badge">{count}</span>}
    </NavLink>
  )
}
