import { useRef } from 'react'
import { Upload } from 'lucide-react'
import { useFileDrop } from '../hooks/useFileDrop'
import { FileInput } from './FileInput'

export function DropZone({ onFiles }: { onFiles: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const dragging = useFileDrop(onFiles)

  return (
    <>
      <button className={dragging ? 'dropzone dragging' : 'dropzone'} onClick={() => input.current?.click()}>
        <span className="drop-icon"><Upload size={25} /></span>
        <span className="drop-title">{dragging ? 'Release to upload' : 'Drop files here'}</span>
        <span className="drop-text">Get summaries, extracted data, and ask questions with exact citations.</span>
        <span className="drop-hint">Or click to select</span>
      </button>
      <FileInput ref={input} onFiles={onFiles} />
    </>
  )
}
