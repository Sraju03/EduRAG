import { useEffect, useRef, useState } from 'react'
import { FileText, House, MessageSquare, MessageSquarePlus, Search, Settings, type LucideIcon } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../state/AppState'

interface Result {
  icon: LucideIcon
  label: string
  kind: string
  to: string
}

const COMMANDS: Result[] = [
  { icon: MessageSquarePlus, label: 'New conversation', kind: 'Command', to: '/conversations/new' },
  { icon: House, label: 'Upload documents', kind: 'Page', to: '/' },
  { icon: FileText, label: 'Documents', kind: 'Page', to: '/documents' },
  { icon: MessageSquare, label: 'Conversations', kind: 'Page', to: '/conversations' },
  { icon: Settings, label: 'Profile settings', kind: 'Page', to: '/settings/profile' },
  { icon: Settings, label: 'Preferences', kind: 'Page', to: '/settings/preferences' },
]

export function CommandSearch() {
  const { documents, conversations } = useApp()
  const navigate = useNavigate()
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        input.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const words = query.trim().toLowerCase()
  const matches = (text: string) => text.toLowerCase().includes(words)
  const results: Result[] = [
    ...COMMANDS.filter((c) => matches(c.label)),
    ...(words
      ? [
          ...documents.items
            .filter((d) => matches(d.name))
            .map((d) => ({ icon: FileText, label: d.name, kind: 'Document', to: `/documents?open=${d.id}` })),
          ...conversations.items
            .filter((c) => matches(c.title))
            .map((c) => ({ icon: MessageSquare, label: c.title, kind: 'Conversation', to: `/conversations/${c.id}` })),
        ]
      : []),
  ].slice(0, 9)

  function go(result: Result | undefined) {
    if (!result) return
    navigate(result.to)
    setQuery('')
    input.current?.blur()
  }

  return (
    <div className="popover-root search-root">
      <label className="search">
        <Search size={14} />
        <input
          ref={input}
          type="search"
          role="combobox"
          placeholder="Search or run a command…"
          aria-label="Search or run a command"
          aria-expanded={open}
          aria-controls="search-results"
          aria-activedescendant={open && results[active] ? `search-${active}` : undefined}
          autoComplete="off"
          value={query}
          onFocus={() => {
            setActive(0)
            setOpen(true)
          }}
          onBlur={() => setOpen(false)}
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              const step = e.key === 'ArrowDown' ? 1 : -1
              if (results.length) setActive((a) => (a + step + results.length) % results.length)
            } else if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              go(results[active])
            } else if (e.key === 'Escape') {
              input.current?.blur()
            }
          }}
        />
        <kbd>⌘K</kbd>
      </label>
      {open && (
        // Keeps focus in the input so a click isn't lost to the blur handler.
        <div className="popover" id="search-results" role="listbox" onMouseDown={(e) => e.preventDefault()}>
          {results.length === 0 && <p className="popover-empty">No results for “{query.trim()}”</p>}
          {results.map((r, i) => (
            <div
              key={r.to + r.label}
              id={`search-${i}`}
              role="option"
              aria-selected={i === active}
              className="search-result"
              onMouseMove={() => setActive(i)}
              onClick={() => go(r)}
            >
              <r.icon size={15} />
              <span className="truncate">{r.label}</span>
              <small>{r.kind}</small>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
