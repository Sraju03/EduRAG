import { useEffect, useRef, useState } from 'react'
import { Bell, CircleAlert, CircleCheck } from 'lucide-react'
import { useApp } from '../state/AppState'

/** Lists uploads that finished or failed since the page was opened. */
export function Notifications() {
  const { uploads } = useApp()
  const [open, setOpen] = useState(false)
  const [seen, setSeen] = useState<Set<string>>(new Set())
  const root = useRef<HTMLDivElement>(null)
  const finished = uploads.items.filter((i) => i.status !== 'uploading')
  const unread = !open && finished.some((i) => !seen.has(i.id + i.status))

  useEffect(() => {
    if (!open) return
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !root.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', close)
      // Whatever was listed while the panel was open now counts as read.
      setSeen(new Set(uploads.items.map((i) => i.id + i.status)))
    }
  }, [open, uploads.items])

  return (
    <div className="popover-root" ref={root}>
      <button
        className="icon-button"
        aria-label={unread ? 'Notifications, new' : 'Notifications'}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Bell size={16} />
        {unread && <span className="unread" />}
      </button>
      {open && (
        <div className="popover notifications">
          <h2>Notifications</h2>
          {finished.length === 0 && <p className="popover-empty">Nothing new. Finished uploads show up here.</p>}
          {finished.slice(0, 8).map((i) => (
            <div key={i.id} className={`notification ${i.status}`}>
              {i.status === 'done' ? <CircleCheck size={16} /> : <CircleAlert size={16} />}
              <span><b>{i.file.name}</b> {i.status === 'done' ? 'was uploaded' : `· ${i.error}`}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
