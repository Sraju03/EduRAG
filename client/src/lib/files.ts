export const MAX_FILE_SIZE = 50 * 1024 * 1024

/** Shown as chips at the bottom of the page. */
export const PRIMARY_FORMATS = ['pdf', 'docx', 'xlsx', 'pptx', 'xml', 'png', 'jpg']
/** Revealed by the "+" button. */
export const MORE_FORMATS = ['doc', 'xls', 'ppt', 'jpeg']

const ACCEPTED = [...PRIMARY_FORMATS, ...MORE_FORMATS]
export const ACCEPT_ATTRIBUTE = ACCEPTED.map((f) => `.${f}`).join(',')

export function extensionOf(name: string) {
  const dot = name.lastIndexOf('.')
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : ''
}

/** Returns a message when the file can't be uploaded, otherwise null. */
export function validateFile(file: File): string | null {
  if (!ACCEPTED.includes(extensionOf(file.name))) return 'Unsupported format'
  if (file.size === 0) return 'File is empty'
  if (file.size > MAX_FILE_SIZE) return `Larger than ${formatSize(MAX_FILE_SIZE)}`
  return null
}

export function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 ** 2) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 ** 2).toFixed(1).replace(/\.0$/, '')} MB`
}
