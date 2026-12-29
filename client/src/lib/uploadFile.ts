export interface UploadOptions {
  onProgress: (percent: number) => void
  signal: AbortSignal
}

/**
 * SIMULATED: nothing leaves the browser. This only animates progress.
 *
 * To connect a backend, replace the body with a real request (XMLHttpRequest
 * exposes upload progress). Resolve on success, throw on failure, and stop
 * when `signal` aborts. No other file has to change.
 */
export function uploadFile(_file: File, { onProgress, signal }: UploadOptions): Promise<void> {
  return new Promise((resolve, reject) => {
    let percent = 0
    const timer = setInterval(() => {
      percent = Math.min(100, percent + 4 + Math.random() * 10)
      onProgress(Math.round(percent))
      if (percent === 100) {
        clearInterval(timer)
        resolve()
      }
    }, 120)
    signal.addEventListener('abort', () => {
      clearInterval(timer)
      reject(new DOMException('Upload cancelled', 'AbortError'))
    })
  })
}
