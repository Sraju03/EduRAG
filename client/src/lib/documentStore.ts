
import type { DocumentRecord } from './types'

const API_URL = 'http://localhost:8000/api/documents'

export async function listDocuments(): Promise<DocumentRecord[]> {
  const response = await fetch(API_URL)

  if (!response.ok) {
    throw new Error('Failed to fetch documents')
  }

  const data = await response.json()

  return data.documents
}

export async function saveDocument(
  doc: DocumentRecord
): Promise<void> {

  const formData = new FormData()

  formData.append(
    'file',
    doc.file,
    doc.name
  )

  const response = await fetch(
    `${API_URL}/upload`,
    {
      method: 'POST',
      body: formData,
    }
  )

  if (!response.ok) {
    const error = await response.json()

    throw new Error(
      error.detail || 'Failed to save document'
    )
  }
}

export async function deleteDocument(
  id: string
): Promise<void> {

  const response = await fetch(
    `${API_URL}/${id}`,
    {
      method: 'DELETE',
    }
  )

  if (!response.ok) {
    throw new Error('Failed to delete document')
  }
}

export async function clearDocuments(): Promise<void> {

  const response = await fetch(API_URL, {
    method: 'DELETE',
  })

  if (!response.ok) {
    throw new Error('Failed to clear documents')
  }
}
