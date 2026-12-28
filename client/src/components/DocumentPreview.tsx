import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { extensionOf } from '../lib/files'
import type { DocumentRecord } from '../lib/types'
import { Modal } from './Modal'

/** Only types that are safe and possible to show inside the page. */
const PREVIEW_TYPES: Record<string, string> = {
  pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
}

export function downloadDocument(doc: DocumentRecord) {
  const url = URL.createObjectURL(doc.file)
  const link = document.createElement('a')
  link.href = url
  link.download = doc.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function DocumentPreview({ doc, onClose }: { doc: DocumentRecord; onClose: () => void }) {
  const extension = extensionOf(doc.name)
  const type = PREVIEW_TYPES[extension]
  const [url, setUrl] = useState('')

  useEffect(() => {
    if (!type) return
    const created = URL.createObjectURL(new Blob([doc.file], { type }))
    setUrl(created)
    return () => URL.revokeObjectURL(created)
  }, [doc, type])

  return (
    <Modal title={doc.name} onClose={onClose} wide>
      <div className="preview">
        {!type && <p>{extension.toUpperCase()} files can’t be previewed here. Download it to open it.</p>}
        {url && (extension === 'pdf' ? <iframe src={url} title={doc.name} /> : <img src={url} alt={doc.name} />)}
      </div>
      <footer>
        <button className="button" onClick={() => downloadDocument(doc)}><Download size={14} /> Download</button>
      </footer>
    </Modal>
  )
}
