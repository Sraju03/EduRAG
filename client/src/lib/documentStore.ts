import type { DocumentRecord } from './types'

/**
 * Keeps uploaded files in the browser (IndexedDB) so they survive a reload.
 * To use a backend, reimplement these four functions with API calls.
 */
const STORE = 'documents'
let connection: Promise<IDBDatabase> | undefined

function open() {
  connection ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('edurag', 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => {
      connection = undefined
      reject(request.error)
    }
  })
  return connection
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const tx = (await open()).transaction(STORE, mode)
  const request = action(tx.objectStore(STORE))
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(request.result)
    tx.onerror = tx.onabort = () => reject(tx.error)
  })
}

export const listDocuments = () => run<DocumentRecord[]>('readonly', (s) => s.getAll())
export const saveDocument = (doc: DocumentRecord) => run('readwrite', (s) => s.put(doc))
export const deleteDocument = (id: string) => run('readwrite', (s) => s.delete(id))
export const clearDocuments = () => run('readwrite', (s) => s.clear())
