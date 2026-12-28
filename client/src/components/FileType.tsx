import { extensionOf } from '../lib/files'

export function FileType({ name }: { name: string }) {
  return <span className="file-type">{extensionOf(name).slice(0, 4) || '?'}</span>
}
