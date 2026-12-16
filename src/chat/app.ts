import { el } from '@/el'
import { createBackend } from '@/chat/backend'
import type { ChatBackend } from '@/chat/backend'
import type { ChatMessage } from '@/chat/types'

interface ChatState {
  messages: ChatMessage[]
  busy: boolean
  controller: AbortController | null
}

let idFallback = 0
function nextId(): string {
  return typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `message-${++idFallback}`
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

export function mountChat(root: HTMLElement): void {
  const backend: ChatBackend = createBackend()
  const title = import.meta.env.VITE_APP_TITLE
  const endpoint = import.meta.env.VITE_CHAT_ENDPOINT?.trim()

  const state: ChatState = { messages: [], busy: false, controller: null }

  // Maps a message id to its text element, so streaming updates the bubble in place.
  const messageEls = new Map<string, HTMLParagraphElement>()

  const header = el(
    'header',
    { class: 'chat__header' },
    el('h1', { class: 'chat__title', text: title }),
    el(
      'p',
      {
        class: 'chat__subtitle',
        text: endpoint
          ? `Connected to ${endpoint}`
          : 'Stub backend — see docs/llm.md to wire in an LLM',
      },
    ),
  )

  const messages = el('ol', { class: 'chat__messages' })

  const input = el('textarea', {
    class: 'chat__input',
    attrs: { rows: '1', placeholder: 'Type a message…' },
  })
  const sendButton = el('button', { class: 'chat__send', text: 'Send' })
  sendButton.type = 'submit'

  const composer = el('form', { class: 'chat__composer' }, input, sendButton)
  composer.addEventListener('submit', (event) => {
    event.preventDefault()
    if (state.busy) stop()
    else send()
  })
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      if (state.busy) stop()
      else send()
    }
  })

  function renderMessages(): void {
    messageEls.clear()
    if (state.messages.length === 0) {
      messages.replaceChildren(emptyState())
    } else {
      messages.replaceChildren(...state.messages.map((message) => messageBubble(message)))
    }
    scrollToBottom()
  }

  function emptyState(): HTMLLIElement {
    return el(
      'li',
      { class: 'chat__empty' },
      el('p', { text: 'No messages yet.' }),
      el('p', { text: 'Send a message to start the conversation.' }),
    )
  }

  function messageBubble(message: ChatMessage): HTMLLIElement {
    const textEl = el('p', { class: 'chat__bubble-text', text: message.content })
    messageEls.set(message.id, textEl)
    const bubble = el('div', { class: 'chat__bubble' }, textEl)

    const classes = ['chat__message', `chat__message--${message.role}`]
    if (message.status === 'error') {
      classes.push('chat__message--error')
      bubble.append(el('p', { class: 'chat__error-note', text: 'The reply failed.' }))
    } else if (message.status === 'streaming') {
      textEl.classList.add('chat__bubble-text--streaming')
    }

    return el('li', { class: classes.join(' ') }, bubble)
  }

  function scrollToBottom(): void {
    messages.scrollTop = messages.scrollHeight
  }

  function setBusy(busy: boolean): void {
    state.busy = busy
    input.disabled = busy
    sendButton.textContent = busy ? 'Stop' : 'Send'
    sendButton.classList.toggle('chat__send--stop', busy)
  }

  function send(): void {
    const content = input.value.trim()
    if (!content || state.busy) return
    state.messages.push({ id: nextId(), role: 'user', content, status: 'complete' })
    input.value = ''
    renderMessages()
    startReply()
  }

  function stop(): void {
    state.controller?.abort()
  }

  function startReply(): void {
    const controller = new AbortController()
    state.controller = controller
    setBusy(true)

    const assistant: ChatMessage = { id: nextId(), role: 'assistant', content: '', status: 'streaming' }
    state.messages.push(assistant)
    renderMessages()

    const request = {
      messages: state.messages
        .filter((message) => message.status === 'complete')
        .map((message) => ({ role: message.role, content: message.content })),
      signal: controller.signal,
    }

    void (async () => {
      try {
        for await (const chunk of backend.stream(request)) {
          assistant.content += chunk
          const textEl = messageEls.get(assistant.id)
          if (textEl) textEl.textContent = assistant.content
          scrollToBottom()
        }
        assistant.status = 'complete'
      } catch (error) {
        if (isAbortError(error)) {
          if (assistant.content === '') state.messages.pop()
          else assistant.status = 'complete'
        } else {
          assistant.status = 'error'
          console.error('Chat backend failed', error)
        }
      } finally {
        state.controller = null
        setBusy(false)
        renderMessages()
      }
    })()
  }

  root.replaceChildren(header, messages, composer)
  renderMessages()
  input.focus()
}
