import { useCallback, useEffect, useState } from 'react'
import * as store from '../lib/documentStore'
import type { DocumentRecord } from '../lib/types'
import { LetterG } from 'lucide-react'

export function useDocuments() {
  const [items, setItems] = useState<DocumentRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    store
      .listDocuments()
      // Keep anything saved while the list was still loading.
      .then((saved) => setItems((now) => [...now, ...saved.filter((s) => !now.some((n) => n.id === s.id))]))
      .catch(() => setError('Your saved documents could not be loaded from this browser.'))
      .finally(() => setLoading(false))
  }, [])

  const save = useCallback(async (doc: DocumentRecord) => {
    console.log(doc,"doc test punda varuviyaa?");
    
    await store.saveDocument(doc)
    console.log(items,"doc items");
    
    setItems((all) => [doc, ...all])
  }, [])

  const remove = useCallback(async (id: string) => {
    await store.deleteDocument(id)
    setItems((all) => all.filter((d) => d.id !== id))
  }, [])

  const clear = useCallback(async () => {
    await store.clearDocuments()
    setItems([])
  }, [])

  return { items, loading, error, save, remove, clear }
}
