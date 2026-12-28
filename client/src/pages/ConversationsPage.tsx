import { useState } from 'react'
import { MessageSquarePlus, Pencil, Trash2 } from 'lucide-react'
import { Link, Navigate, NavLink, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ChatThread } from '../components/ChatThread'
import { ConfirmModal, Modal } from '../components/Modal'
import type { Conversation } from '../lib/types'
import { formatDate } from '../lib/utils'
import { useApp } from '../state/AppState'

export function ConversationsPage() {
  const { conversations } = useApp()
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [renaming, setRenaming] = useState<Conversation | null>(null)
  const [deleting, setDeleting] = useState<Conversation | null>(null)

  const current = conversations.items.find((c) => c.id === id)
  if (id && id !== 'new' && !current) return <Navigate to="/conversations" replace />
  const sorted = [...conversations.items].sort((a, b) => b.updatedAt - a.updatedAt)

  return (
    // On phones, /conversations shows the list and any deeper path shows the chat.
    <main className={id ? 'chat-page showing-thread' : 'chat-page'}>
      <section className="chat-list" aria-label="Your conversations">
        <header>
          <h1>Conversations</h1>
          <Link className="icon-button" to="/conversations/new" aria-label="New conversation" title="New conversation">
            <MessageSquarePlus size={17} />
          </Link>
        </header>
        {sorted.length === 0 && <p className="chat-list-empty">Your conversations will be listed here.</p>}
        <ul>
          {sorted.map((c) => (
            <li key={c.id}>
              <NavLink to={`/conversations/${c.id}`}>
                <span className="truncate">{c.title}</span>
                <small>{formatDate(c.updatedAt)}</small>
              </NavLink>
              <div className="chat-list-actions">
                <button className="icon-button" onClick={() => setRenaming(c)} aria-label={`Rename ${c.title}`} title="Rename"><Pencil size={13} /></button>
                <button className="icon-button" onClick={() => setDeleting(c)} aria-label={`Delete ${c.title}`} title="Delete"><Trash2 size={13} /></button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <ChatThread key={current?.id ?? location.key} conversation={current} initialDocumentId={location.state?.documentId} />

      {renaming && (
        <Modal title="Rename conversation" onClose={() => setRenaming(null)}>
          <form
            action={(data) => {
              const title = String(data.get('title')).trim()
              if (title) conversations.rename(renaming.id, title)
              setRenaming(null)
            }}
          >
            <input className="input" name="title" aria-label="Title" defaultValue={renaming.title} maxLength={80} required autoFocus />
            <footer>
              <button type="button" className="button" onClick={() => setRenaming(null)}>Cancel</button>
              <button className="button primary">Rename</button>
            </footer>
          </form>
        </Modal>
      )}
      {deleting && (
        <ConfirmModal
          title="Delete conversation?"
          text={`“${deleting.title}” will be permanently deleted. Your documents stay.`}
          action="Delete"
          onConfirm={() => {
            conversations.remove(deleting.id)
            if (deleting.id === id) navigate('/conversations', { replace: true })
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </main>
  )
}
