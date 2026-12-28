import { useRef, useState } from 'react'
import { Download, FileText, MessageSquare, Search, Trash2, Upload } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { DocumentPreview, downloadDocument } from '../components/DocumentPreview'
import { FileInput } from '../components/FileInput'
import { FileList } from '../components/FileList'
import { FileType } from '../components/FileType'
import { ConfirmModal } from '../components/Modal'
import { useFileDrop } from '../hooks/useFileDrop'
import { extensionOf, formatSize } from '../lib/files'
import type { DocumentRecord } from '../lib/types'
import { formatDate } from '../lib/utils'
import { useApp } from '../state/AppState'

const SORTS: Record<string, { label: string; compare: (a: DocumentRecord, b: DocumentRecord) => number }> = {
  newest: { label: 'Newest first', compare: (a, b) => b.uploadedAt - a.uploadedAt },
  oldest: { label: 'Oldest first', compare: (a, b) => a.uploadedAt - b.uploadedAt },
  name: { label: 'Name', compare: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }) },
  size: { label: 'Largest first', compare: (a, b) => b.size - a.size },
}

export function DocumentsPage() {
  const { documents, uploads } = useApp()
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [type, setType] = useState('')
  const [sort, setSort] = useState('newest')
  const [deleting, setDeleting] = useState<DocumentRecord | null>(null)
  const [failure, setFailure] = useState('')
  const picker = useRef<HTMLInputElement>(null)
  const dragging = useFileDrop(uploads.add)

  const types = [...new Set(documents.items.map((d) => extensionOf(d.name)))].sort()
  const visible = documents.items
    .filter((d) => d.name.toLowerCase().includes(query.trim().toLowerCase()))
    .filter((d) => !types.includes(type) || extensionOf(d.name) === type)
    .sort(SORTS[sort].compare)
  const opened = documents.items.find((d) => d.id === params.get('open'))

  async function remove(doc: DocumentRecord) {
    try {
      await documents.remove(doc.id)
      uploads.remove(doc.id)
      setFailure('')
    } catch {
      setFailure(`${doc.name} could not be deleted. Try again.`)
    }
  }

  return (
    <main className={dragging ? 'page drop-target' : 'page'}>
      <div className="page-header">
        <div>
          <h1>Documents</h1>
          <p>Everything you have uploaded, ready to open or ask about.</p>
        </div>
        <button className="button primary" onClick={() => picker.current?.click()}><Upload size={14} /> Upload</button>
        <FileInput ref={picker} onFiles={uploads.add} />
      </div>

      {(documents.error || failure) && <p className="alert" role="alert">{documents.error || failure}</p>}

      <FileList items={uploads.items.filter((i) => i.status !== 'done')} uploads={uploads} />

      {documents.items.length === 0 ? (
        !documents.loading && (
          <div className="empty">
            <span className="empty-icon"><FileText size={24} /></span>
            <h2>No documents yet</h2>
            <p>Drop files anywhere on this page, or choose them from your computer.</p>
            <button className="button primary" onClick={() => picker.current?.click()}>Choose files</button>
          </div>
        )
      ) : (
        <>
          <div className="toolbar">
            <label className="field-search">
              <Search size={14} />
              <input type="search" placeholder="Filter by name" aria-label="Filter by name" value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
            <select aria-label="File type" value={types.includes(type) ? type : ''} onChange={(e) => setType(e.target.value)}>
              <option value="">All types</option>
              {types.map((t) => <option key={t} value={t}>{t.toUpperCase()}</option>)}
            </select>
            <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
              {Object.entries(SORTS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
            </select>
          </div>

          {visible.length === 0 ? (
            <div className="empty">
              <h2>No matching documents</h2>
              <button className="button" onClick={() => { setQuery(''); setType('') }}>Clear filters</button>
            </div>
          ) : (
            <table className="documents">
              <thead>
                <tr><th>Name</th><th>Size</th><th>Uploaded</th><th><span className="sr-only">Actions</span></th></tr>
              </thead>
              <tbody>
                {visible.map((doc) => (
                  <tr key={doc.id}>
                    <td>
                      <button className="document-name" onClick={() => setParams({ open: doc.id })} title={doc.name}>
                        <FileType name={doc.name} />
                        <span className="truncate">{doc.name}</span>
                      </button>
                    </td>
                    <td>{formatSize(doc.size)}</td>
                    <td>{formatDate(doc.uploadedAt)}</td>
                    <td>
                      <div className="row-actions">
                        <Link className="button small" to="/conversations/new" state={{ documentId: doc.id }} aria-label={`Ask AI about ${doc.name}`}>
                          <MessageSquare size={13} /> <span>Ask AI</span>
                        </Link>
                        <button className="icon-button" onClick={() => downloadDocument(doc)} aria-label={`Download ${doc.name}`} title="Download"><Download size={15} /></button>
                        <button className="icon-button" onClick={() => setDeleting(doc)} aria-label={`Delete ${doc.name}`} title="Delete"><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}

      {opened && <DocumentPreview key={opened.id} doc={opened} onClose={() => setParams({})} />}
      {deleting && (
        <ConfirmModal
          title="Delete document?"
          text={`${deleting.name} will be permanently deleted. Conversations about it stay.`}
          action="Delete"
          onConfirm={() => void remove(deleting)}
          onClose={() => setDeleting(null)}
        />
      )}
    </main>
  )
}
