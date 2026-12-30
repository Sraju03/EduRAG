
import type { DocumentRecord } from './types'

const API_URL = 'http://localhost:8000/api/documents'

export async function listDocuments(): Promise<DocumentRecord[]> {
  const response = await fetch(API_URL)

  if (!response.ok) {
    throw new Error('Failed to fetch documents')
  }

  return response.json()
}

export async function saveDocument(
  doc: DocumentRecord
): Promise<void> {

  // Create multipart form data
  const formData = new FormData()

  // Append actual file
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
