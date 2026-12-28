import { useCallback, useEffect, useRef } from 'react'
import { askAI } from '../lib/askAI'
import type { Conversation, DocumentRecord, DocumentRef, Message } from '../lib/types'
import { newId } from '../lib/utils'
import { useStoredState } from './useStoredState'

/** A reply that was still arriving when the page closed can't be resumed. */
const markInterrupted = (saved: Conversation[]) =>
  saved.map((c) => ({
    ...c,
    messages: c.messages.map((m) => (m.status === 'streaming' ? { ...m, status: 'stopped' as const } : m)),
  }))

export function useConversations(documents: DocumentRecord[]) {
  const [items, setItems] = useStoredState<Conversation[]>('EduRAG.conversations', [], markInterrupted)
  const controllers = useRef(new Map<string, AbortController>())

  const update = useCallback(
    (id: string, change: (c: Conversation) => Conversation) =>
      setItems((all) => all.map((c) => (c.id === id ? change(c) : c))),
    [setItems],
  )

  /** Asks the AI for a reply to `history` and streams it into the conversation. */
  async function reply(id: string, history: Message[]) {
    const answer: Message = { id: newId(), role: 'assistant', text: '', status: 'streaming' }
    const patch = (change: (m: Message) => Message) =>
      update(id, (c) => ({ ...c, messages: c.messages.map((m) => (m.id === answer.id ? change(m) : m)) }))
    const controller = new AbortController()
    controllers.current.set(id, controller)
    update(id, (c) => ({ ...c, updatedAt: Date.now(), messages: [...history, answer] }))

    const attached = new Set(history.flatMap((m) => m.documents?.map((d) => d.id) ?? []))
    try {
      await askAI({
        messages: history,
        documents: documents.filter((d) => attached.has(d.id)),
        signal: controller.signal,
        onText: (chunk) => patch((m) => ({ ...m, text: m.text + chunk })),
      })
      patch((m) => ({ ...m, status: 'done' }))
    } catch {
      patch((m) => ({ ...m, status: controller.signal.aborted ? 'stopped' : 'error' }))
    } finally {
      controllers.current.delete(id)
    }
  }

  /** Sends a message, starting a new conversation when no id is given. Returns the id. */
  function send(id: string | undefined, text: string, refs: DocumentRef[]) {
    const message: Message = { id: newId(), role: 'user', text, documents: refs }
    const existing = items.find((c) => c.id === id)
    if (existing) {
      void reply(existing.id, [...existing.messages, message])
      return existing.id
    }
    const title = text.replace(/\s+/g, ' ').slice(0, 60)
    const created: Conversation = { id: newId(), title, updatedAt: Date.now(), messages: [message] }
    setItems((all) => [created, ...all])
    void reply(created.id, created.messages)
    return created.id
  }

  /** Replaces the last reply with a new one. */
  function regenerate(id: string) {
    const conversation = items.find((c) => c.id === id)
    if (!conversation) return
    const lastQuestion = conversation.messages.findLastIndex((m) => m.role === 'user')
    void reply(id, conversation.messages.slice(0, lastQuestion + 1))
  }

  const stop = (id: string) => controllers.current.get(id)?.abort()

  const rename = (id: string, title: string) => update(id, (c) => ({ ...c, title }))

  function remove(id: string) {
    stop(id)
    setItems((all) => all.filter((c) => c.id !== id))
  }

  function clear() {
    controllers.current.forEach((c) => c.abort())
    setItems([])
  }

  useEffect(() => {
    const active = controllers.current
    return () => active.forEach((c) => c.abort())
  }, [])

  return { items, send, regenerate, stop, rename, remove, clear }
}
