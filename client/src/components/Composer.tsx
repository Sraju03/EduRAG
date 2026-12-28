import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowUp, FileText, LoaderCircle, Paperclip, Square, Upload, X } from 'lucide-react'
import type { DocumentRef } from '../lib/types'
import { useApp } from '../state/AppState'
import { FileInput } from './FileInput'
import { FileType } from './FileType'
import { Modal } from './Modal'

interface Props {
  text: string
  onText: (text: string) => void
  /** Ids of documents, or of uploads that will become documents. */
  attached: string[]
  onAttached: (update: (ids: string[]) => string[]) => void
  onFiles: (files: File[]) => void
  streaming: boolean
  onStop: () => void
  onSend: (text: string, documents: DocumentRef[]) => void
}

export function Composer({ text, onText, attached, onAttached, onFiles, streaming, onStop, onSend }: Props) {
  const { documents, uploads, preferences } = useApp()
  const [choosing, setChoosing] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  const area = useRef<HTMLTextAreaElement>(null)

  const chips = attached.flatMap((id) => {
    const doc = documents.items.find((d) => d.id === id)
    if (doc) return [{ id, name: doc.name, status: 'done' as const, error: undefined }]
    const upload = uploads.items.find((u) => u.id === id)
    return upload ? [{ id, name: upload.file.name, status: upload.status, error: upload.error }] : []
  })
  const uploading = chips.some((c) => c.status === 'uploading')
  const canSend = text.trim() !== '' && !uploading && !streaming

  // Grow with the text, up to the max height set in CSS.
  useEffect(() => {
    const el = area.current!
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
    if (text) el.focus()
  }, [text])

  function submit(e?: FormEvent) {
    e?.preventDefault()
    if (!canSend) return
    onSend(text.trim(), chips.filter((c) => c.status === 'done').map(({ id, name }) => ({ id, name })))
  }

  return (
    <form className="composer" onSubmit={submit}>
      {chips.length > 0 && (
        <div className="attachments">
          {chips.map((c) => (
            <span key={c.id} className={`attachment ${c.status}`}>
              {c.status === 'uploading' ? <LoaderCircle className="spin" size={13} /> : <FileText size={13} />}
              <span className="truncate">{c.name}{c.error && ` · ${c.error}`}</span>
              <button
                type="button"
                aria-label={`Remove ${c.name}`}
                onClick={() => {
                  onAttached((ids) => ids.filter((i) => i !== c.id))
                  if (c.status !== 'done') uploads.remove(c.id)
                }}
              >
                <X size={13} />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="composer-row">
        <button type="button" className="icon-button" onClick={() => setChoosing(true)} aria-label="Attach documents" title="Attach documents">
          <Paperclip size={17} />
        </button>
        <textarea
          ref={area}
          rows={1}
          placeholder="Ask a question…"
          aria-label="Message"
          value={text}
          onChange={(e) => onText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
            const send = preferences.enterToSend ? !e.shiftKey : e.metaKey || e.ctrlKey
            if (send) {
              e.preventDefault()
              submit()
            }
          }}
        />
        {streaming ? (
          <button type="button" className="send" onClick={onStop} aria-label="Stop reply" title="Stop"><Square size={13} fill="currentColor" /></button>
        ) : (
          <button className="send" disabled={!canSend} aria-label="Send" title={uploading ? 'Waiting for the upload to finish' : 'Send'}><ArrowUp size={17} /></button>
        )}
      </div>
      <FileInput ref={picker} onFiles={onFiles} />

      {choosing && (
        <Modal title="Attach documents" onClose={() => setChoosing(false)}>
          {documents.items.length === 0 ? (
            <p className="modal-text">You have no documents yet. Upload one to ask about it.</p>
          ) : (
            <ul className="picker">
              {documents.items.map((d) => (
                <li key={d.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={attached.includes(d.id)}
                      onChange={(e) => {
                        const { checked } = e.target
                        onAttached((ids) => (checked ? [...ids, d.id] : ids.filter((i) => i !== d.id)))
                      }}
                    />
                    <FileType name={d.name} />
                    <span className="truncate">{d.name}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          <footer>
            <button
              type="button"
              className="button"
              onClick={() => {
                setChoosing(false)
                picker.current?.click()
              }}
            >
              <Upload size={14} /> Upload new
            </button>
            <button type="button" className="button primary" onClick={() => setChoosing(false)}>Done</button>
          </footer>
        </Modal>
      )}
    </form>
  )
}
