import { useCallback, useEffect, useRef, useState } from 'react'
import { validateFile } from '../lib/files'
import type { DocumentRecord } from '../lib/types'
import { uploadFile } from '../lib/uploadFile'
import { newId } from '../lib/utils'

export interface UploadItem {
  /** Also the id of the document once the upload is done. */
  id: string
  file: File
  status: 'uploading' | 'done' | 'error'
  progress: number
  error?: string
  /** False when the file itself is invalid, so trying again can't help. */
  retryable?: boolean
}

export function useUploads(saveDocument: (doc: DocumentRecord) => Promise<void>) {
  const [items, setItems] = useState<UploadItem[]>([])
  const controllers = useRef(new Map<string, AbortController>())

  const patch = useCallback((id: string, change: Partial<UploadItem>) => {
    setItems((all) => all.map((i) => (i.id === id ? { ...i, ...change } : i)))
  }, [])

  const start = useCallback(
    async (id: string, file: File) => {
      const controller = new AbortController()
      controllers.current.set(id, controller)
      try {
        await uploadFile(file, {
          signal: controller.signal,
          onProgress: (progress) => patch(id, { progress }),
        })
        if (controller.signal.aborted) return
        console.log({id, name: file.name, size: file.size, uploadedAt: Date.now(), file }, "savdoc");
        
        await saveDocument({ id, name: file.name, size: file.size, uploadedAt: Date.now(), file })
        patch(id, { status: 'done', progress: 100 })
      } catch {
        if (!controller.signal.aborted) {
          patch(id, { status: 'error', error: 'Upload failed', retryable: true })
        }
      } finally {
        controllers.current.delete(id)
      }
    },
    [patch, saveDocument],
  )

  /** Starts uploading and returns the new ids, in order. */
  const add = useCallback(
    (files: File[]): string[] => {
      console.log(files, "files3");      
      const added = files.map((file): UploadItem => {
        const error = validateFile(file)
        const base = { id: newId(), file, progress: 0 }
        return error ? { ...base, status: 'error', error } : { ...base, status: 'uploading' }
      })
      setItems((all) => [...added, ...all])
      added.filter((i) => i.status === 'uploading').forEach((i) => void start(i.id, i.file))
      console.log(added,"added");
      
      return added.map((i) => i.id)
    },
    [start],
  )

  const retry = useCallback(
    (item: UploadItem) => {
      patch(item.id, { status: 'uploading', progress: 0, error: undefined })
      void start(item.id, item.file)
    },
    [patch, start],
  )

  /** Removes a row from the list (the saved document stays), cancelling it if it is still uploading. */
  const remove = useCallback((id: string) => {
    controllers.current.get(id)?.abort()
    setItems((all) => all.filter((i) => i.id !== id))
  }, [])

  useEffect(() => {
    const active = controllers.current
    return () => active.forEach((c) => c.abort())
  }, [])

  /** Drops finished rows. Files still uploading stay. */
  const clearFinished = useCallback(() => setItems((all) => all.filter((i) => i.status === 'uploading')), [])

  return { items, add, retry, remove, clearFinished }
}

export type Uploads = ReturnType<typeof useUploads>
