import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, Copy, FileText, RotateCw, Sparkles } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useFileDrop } from '../hooks/useFileDrop'
import type { Conversation, Message } from '../lib/types'
import { useApp } from '../state/AppState'
import { Avatar } from './Avatar'
import { Composer } from './Composer'

const SUGGESTIONS = [
  'Summarize the key points',
  'List the important dates and deadlines',
  'What are the main risks?',
  'Extract all names and amounts',
]

interface Props {
  conversation?: Conversation
  /** A document to attach when a new chat is opened from "Ask AI". */
  initialDocumentId?: string
}

export function ChatThread({ conversation, initialDocumentId }: Props) {
  const { conversations, uploads } = useApp()
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const [attached, setAttached] = useState<string[]>(initialDocumentId && !conversation ? [initialDocumentId] : [])
  const scroller = useRef<HTMLDivElement>(null)
  const pinned = useRef(true)
  const messages = conversation?.messages ?? []
  const streaming = messages.at(-1)?.status === 'streaming'

  const addFiles = useCallback(
    (files: File[]) => {
      const ids = uploads.add(files)
      setAttached((all) => [...all, ...ids])
    },
    [uploads.add],
  )
  const dragging = useFileDrop(addFiles)

  // Follow the reply as it arrives, unless the reader has scrolled up.
  useEffect(() => {
    if (pinned.current) scroller.current?.scrollTo({ top: scroller.current.scrollHeight })
  }, [messages])

  return (
    <section className={dragging ? 'thread drop-target' : 'thread'} aria-label={conversation?.title ?? 'New conversation'}>
      <header className="thread-header">
        <Link className="icon-button thread-back" to="/conversations" aria-label="All conversations"><ArrowLeft size={16} /></Link>
        <h2 className="truncate">{conversation?.title ?? 'New conversation'}</h2>
      </header>

      <div
        className="messages"
        ref={scroller}
        onScroll={(e) => {
          const el = e.currentTarget
          pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60
        }}
      >
        {messages.length === 0 ? (
          <div className="empty">
            <span className="drop-icon"><Sparkles size={24} /></span>
            <h2>Ask about your documents</h2>
            <p>Attach files with the paperclip or drop them here, then ask a question.</p>
            <div className="suggestions">
              {SUGGESTIONS.map((s) => <button key={s} className="button" onClick={() => setText(s)}>{s}</button>)}
            </div>
          </div>
        ) : (
          <div className="message-list">
            {messages.map((m, i) => (
              <MessageRow
                key={m.id}
                message={m}
                onRegenerate={
                  i === messages.length - 1 && !streaming ? () => conversations.regenerate(conversation!.id) : undefined
                }
              />
            ))}
          </div>
        )}
      </div>

      <Composer
        text={text}
        onText={setText}
        attached={attached}
        onAttached={setAttached}
        onFiles={addFiles}
        streaming={streaming}
        onStop={() => conversation && conversations.stop(conversation.id)}
        onSend={(message, documents) => {
          pinned.current = true
          const id = conversations.send(conversation?.id, message, documents)
          setText('')
          setAttached([])
          if (!conversation) navigate(`/conversations/${id}`, { replace: true })
        }}
      />
    </section>
  )
}

function MessageRow({ message, onRegenerate }: { message: Message; onRegenerate?: () => void }) {
  const { profile, documents } = useApp()
  const [copied, setCopied] = useState(false)
  const { role, text, status } = message

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard access was refused; the text can still be selected by hand.
    }
  }

  return (
    <article className={`message ${role}`} aria-label={role === 'user' ? 'You' : 'AI assistant'}>
      {role === 'user' ? <Avatar profile={profile} /> : <span className="ai-avatar"><Sparkles size={15} /></span>}
      <div className="message-content">
        {message.documents && message.documents.length > 0 && (
          <div className="attachments">
            {message.documents.map((d) =>
              documents.items.some((x) => x.id === d.id) ? (
                <Link key={d.id} className="attachment" to={`/documents?open=${d.id}`}><FileText size={13} /><span className="truncate">{d.name}</span></Link>
              ) : (
                <span key={d.id} className="attachment deleted" title="This document was deleted"><FileText size={13} /><span className="truncate">{d.name}</span></span>
              ),
            )}
          </div>
        )}
        {(text || status === 'streaming') && (
          <div className="bubble" aria-busy={status === 'streaming'}>
            {text || <span className="typing" role="status" aria-label="Thinking"><i /><i /><i /></span>}
          </div>
        )}
        {status === 'error' && <p className="message-note error" role="alert">The reply failed. Try again.</p>}
        {status === 'stopped' && <p className="message-note">Reply stopped.</p>}
        {role === 'assistant' && status !== 'streaming' && (
          <div className="message-actions">
            {text && (
              <button className="icon-button" onClick={copy} aria-label={copied ? 'Copied' : 'Copy reply'} title="Copy">
                {copied ? <Check size={14} /> : <Copy size={14} />}
              </button>
            )}
            {onRegenerate && (
              <button className="icon-button" onClick={onRegenerate} aria-label="Regenerate reply" title="Regenerate"><RotateCw size={14} /></button>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
