export type Role = 'system' | 'user' | 'assistant'

export type MessageStatus = 'complete' | 'streaming' | 'error'

export interface ChatMessage {
  id: string
  role: Role
  content: string
  status: MessageStatus
}

export interface ChatRequest {
  /** Messages in conversation order, oldest first. */
  messages: readonly { role: Role; content: string }[]
  signal: AbortSignal
}
