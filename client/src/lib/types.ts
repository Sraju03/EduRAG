export interface DocumentRecord {
  id: string
  name: string
  size: number
  uploadedAt: number
  file: Blob
}

/** The name is stored too, so old messages still read well after a deletion. */
export interface DocumentRef {
  id: string
  name: string
}

export interface Message {
  id: string
  role: 'user' | 'assistant'
  text: string
  documents?: DocumentRef[]
  status?: 'streaming' | 'done' | 'stopped' | 'error'
}

export interface Conversation {
  id: string
  title: string
  updatedAt: number
  messages: Message[]
}

export interface Profile {
  name: string
  email: string
  jobTitle: string
  company: string
  /** Data URL, or an empty string to show initials. */
  photo: string
}

export interface Preferences {
  theme: 'system' | 'light' | 'dark'
  enterToSend: boolean
}
