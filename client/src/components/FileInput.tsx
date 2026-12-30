import type { Ref } from 'react'
import { ACCEPT_ATTRIBUTE } from '../lib/files'

/** Hidden file picker. Open it with `ref.current.click()`. */
export function FileInput({ ref, onFiles }: { ref: Ref<HTMLInputElement>; onFiles: (files: File[]) => void }) {
  return (
    <input
      ref={ref}
      type="file"
      multiple
      hidden
      accept={ACCEPT_ATTRIBUTE}
      onChange={(e) => {
        console.log(e.target.files,"files2");
        console.log(e.target.files[0],"files2");
        
        onFiles(Array.from(e.target.files ?? []))
        e.target.value = '' // lets the same file be picked again
      }}
    />
  )
}
