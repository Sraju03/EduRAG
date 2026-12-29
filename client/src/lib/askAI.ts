import type { DocumentRecord, Message } from './types'

export interface AskOptions {
  /** The whole conversation, ending with the user's new message. */
  messages: Message[]
  /** Every document attached so far, including the file contents. */
  documents: DocumentRecord[]
  /** Call with each new piece of text as it arrives. */
  onText: (chunk: string) => void
  signal: AbortSignal
}

/**
 * SIMULATED: no AI is called. This streams a fixed demo reply.
 *
 * To connect a real one, send `messages` and `documents` to YOUR server and
 * pass the streamed text to `onText`. Keep the AI provider's API key on the
 * server: anything in this frontend is visible to every visitor.
 * Throw on failure, and stop when `signal` aborts. No other file has to change.
 */
export async function askAI({ messages, documents, onText, signal }: AskOptions): Promise<void> {
  const question = messages[messages.length - 1].text
  const files = documents.map((d) => `• ${d.name}`).join('\n')
  const reply =
    `This is a demo reply. No AI is connected yet, so nothing has been read or analysed.\n\n` +
    `You asked: “${question.length > 140 ? `${question.slice(0, 140)}…` : question}”\n\n` +
    (files
      ? `These documents would be used to answer:\n${files}`
      : `No documents are attached. Use the paperclip to add some.`)

  await wait(500, signal)
  for (const word of reply.match(/\s*\S+/g) ?? []) {
    await wait(28, signal)
    onText(word)
  }
}

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer)
      reject(new DOMException('Stopped', 'AbortError'))
    }
    if (signal.aborted) return reject(new DOMException('Stopped', 'AbortError'))
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop)
      resolve()
    }, ms)
    signal.addEventListener('abort', stop, { once: true })
  })
}
