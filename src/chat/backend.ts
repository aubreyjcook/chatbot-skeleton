import type { ChatRequest } from '@/chat/types'

/**
 * A source of model replies. The skeleton ships two implementations:
 * - `stubBackend`, used when no endpoint is configured, so the UI runs standalone.
 * - `httpBackend`, which streams replies from a server you point at an LLM.
 * Wire in another model by implementing this interface and returning it from
 * `createBackend`, or by pointing `VITE_CHAT_ENDPOINT` at your own server.
 */
export interface ChatBackend {
  /** Yields reply text chunks in order. Rejects on failure or when `signal` aborts. */
  stream(request: ChatRequest): AsyncIterable<string>
}

function abortError(signal: AbortSignal): DOMException {
  return signal.reason instanceof DOMException
    ? signal.reason
    : new DOMException('The operation was aborted.', 'AbortError')
}

function delay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(abortError(signal))
      return
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    function onAbort(): void {
      clearTimeout(timer)
      reject(abortError(signal))
    }
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

/** Fake backend that streams an echo of the last user message, word by word. */
export const stubBackend: ChatBackend = {
  async *stream(request) {
    const lastUser = [...request.messages].reverse().find((message) => message.role === 'user')
    const reply = lastUser
      ? `You said: “${lastUser.content}”. This is the stub backend — wire in an LLM to get real replies.`
      : 'This is the stub backend. Wire in an LLM to get real replies.'
    for (const word of reply.split(/(\s+)/)) {
      await delay(30, request.signal)
      yield word
    }
  },
}

/** Streams replies over HTTP. See docs/llm.md for the wire protocol. */
export function httpBackend(endpoint: string, model?: string): ChatBackend {
  return {
    async *stream(request) {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ model, messages: request.messages }),
        signal: request.signal,
      })
      if (!response.ok) {
        throw new Error(`Backend responded ${response.status}${await errorDetail(response)}`)
      }
      if (!response.body) {
        throw new Error('Backend response has no body')
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          let index = buffer.indexOf('\n')
          while (index >= 0) {
            const line = buffer.slice(0, index).trim()
            buffer = buffer.slice(index + 1)
            index = buffer.indexOf('\n')
            if (!line) continue
            for (const chunk of parseLine(line)) yield chunk
          }
        }
        const tail = buffer.trim()
        if (tail) for (const chunk of parseLine(tail)) yield chunk
      } finally {
        reader.releaseLock()
      }
    },
  }
}

/**
 * Turns one response line into zero or more text chunks.
 *
 * Accepts this skeleton's NDJSON protocol (`{"delta":"..."}`, `{"error":"..."}`),
 * an SSE `data:` prefix, `[DONE]`, and the OpenAI-compatible
 * `choices[0].delta.content` shape. A non-JSON line is emitted as plain text.
 */
function parseLine(line: string): string[] {
  let payload = line
  if (payload.startsWith('data:')) payload = payload.slice(5).trimStart()
  if (!payload || payload === '[DONE]') return []

  let parsed: unknown
  try {
    parsed = JSON.parse(payload)
  } catch {
    return [payload]
  }

  if (parsed === null || typeof parsed !== 'object') return []
  const object = parsed as Record<string, unknown>
  if (typeof object.error === 'string') throw new Error(object.error)
  if (typeof object.delta === 'string') return [object.delta]

  const choices = object.choices
  if (Array.isArray(choices) && choices.length > 0) {
    const first = choices[0]
    if (first !== null && typeof first === 'object') {
      const delta = (first as Record<string, unknown>).delta
      if (delta !== null && typeof delta === 'object') {
        const content = (delta as Record<string, unknown>).content
        if (typeof content === 'string') return [content]
      }
    }
  }
  return []
}

async function errorDetail(response: Response): Promise<string> {
  try {
    const text = (await response.text()).trim()
    return text ? `: ${text.slice(0, 200)}` : ''
  } catch {
    return ''
  }
}

export function createBackend(): ChatBackend {
  const endpoint = import.meta.env.VITE_CHAT_ENDPOINT?.trim()
  const model = import.meta.env.VITE_CHAT_MODEL?.trim()
  if (endpoint) return httpBackend(endpoint, model)
  return stubBackend
}
