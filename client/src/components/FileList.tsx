import { CircleCheck, MessageSquare, RotateCw, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { UploadItem, Uploads } from '../hooks/useUploads'
import { formatSize } from '../lib/files'
import { FileType } from './FileType'

export function FileList({ items, uploads }: { items: UploadItem[]; uploads: Uploads }) {
  if (items.length === 0) return null

  return (
    <ul className="files" aria-label="Uploads">
      {items.map((item) => (
        <li key={item.id} className={`file ${item.status}`}>
          <FileType name={item.file.name} />
          <div className="file-info">
            <span className="file-name" title={item.file.name}>{item.file.name}</span>
            <span className="file-meta" role={item.status === 'error' ? 'alert' : undefined}>
              {describe(item)}
            </span>
            {item.status === 'uploading' && (
              <progress max={100} value={item.progress} aria-label={`Uploading ${item.file.name}`} />
            )}
          </div>
          {item.status === 'done' && (
            <>
              <Link className="button small" to="/conversations/new" state={{ documentId: item.id }}>
                <MessageSquare size={13} /> Ask AI
              </Link>
              <CircleCheck className="file-done" size={18} aria-label="Uploaded" />
            </>
          )}
          {item.retryable && item.status === 'error' && (
            <button className="icon-button" onClick={() => uploads.retry(item)} aria-label={`Retry ${item.file.name}`}>
              <RotateCw size={16} />
            </button>
          )}
          <button
            className="icon-button"
            onClick={() => uploads.remove(item.id)}
            title={item.status === 'uploading' ? 'Cancel upload' : 'Hide from this list'}
            aria-label={`${item.status === 'uploading' ? 'Cancel' : 'Hide'} ${item.file.name}`}
          >
            <X size={16} />
          </button>
        </li>
      ))}
    </ul>
  )
}

function describe({ file, status, progress, error }: UploadItem) {
  const size = formatSize(file.size)
  if (status === 'error') return `${error} · ${size}`
  if (status === 'done') return `Uploaded · ${size}`
  return `${progress}% of ${size}`
}
