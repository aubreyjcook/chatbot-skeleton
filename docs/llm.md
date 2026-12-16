# Wiring in an LLM

The chat UI talks to a model only through the `ChatBackend` interface in `src/chat/backend.ts`. Everything model-specific lives behind that one seam, so wiring a real LLM means either pointing the included HTTP backend at your own server, or writing a new backend. `src/chat/app.ts` never knows which one it is using.

## The seam

```ts
export interface ChatBackend {
  stream(request: ChatRequest): AsyncIterable<string>
}
```

`stream` receives the conversation (`request.messages`, oldest first) and an `AbortSignal`, and yields reply text chunks in order. The UI concatenates the chunks, appends them to the streaming bubble, and stops when the stream ends or the signal aborts.

`createBackend()` picks the implementation:

```ts
export function createBackend(): ChatBackend {
  const endpoint = import.meta.env.VITE_CHAT_ENDPOINT?.trim()
  const model = import.meta.env.VITE_CHAT_MODEL?.trim()
  if (endpoint) return httpBackend(endpoint, model)
  return stubBackend
}
```

No endpoint configured → `stubBackend`, so the skeleton runs standalone.

## Option A: point the HTTP backend at your server

The included `httpBackend` POSTs the conversation as JSON to `VITE_CHAT_ENDPOINT` and streams the reply back. Set the variables in `.env` (and restart `pnpm dev`):

```
VITE_CHAT_ENDPOINT=https://chat.example.com/completions
VITE_CHAT_MODEL=your-model-name
```

Request body:

```json
{ "model": "your-model-name", "messages": [{ "role": "user", "content": "hi" }] }
```

`model` is omitted when `VITE_CHAT_MODEL` is empty.

The response body is a stream of newline-delimited records. Each line is one of:

- `{"delta": "text"}` — a reply chunk (the protocol this skeleton defines).
- `{"error": "message"}` — aborts the stream and marks the reply failed.
- `[DONE]` or a blank line — end markers, ignored.

An SSE body is also accepted: lines beginning `data:` are stripped. The parser additionally understands the OpenAI-compatible streaming shape, `choices[0].delta.content`, so a thin proxy to an OpenAI-compatible API needs no reshaping.

You run this server. It holds the API key and calls your model provider. A minimal Node proxy that forwards an OpenAI-compatible stream unchanged:

```js
// server.mjs
import { createServer } from 'node:http'

const LLM_URL = process.env.LLM_URL // e.g. https://api.openai.com/v1/chat/completions
const LLM_KEY = process.env.LLM_KEY

createServer(async (req, res) => {
  if (req.method !== 'POST') {
    res.writeHead(405).end()
    return
  }
  const body = JSON.parse(await readBody(req))
  res.writeHead(200, { 'content-type': 'text/event-stream' })

  const upstream = await fetch(LLM_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${LLM_KEY}` },
    body: JSON.stringify({ model: body.model, messages: body.messages, stream: true }),
  })

  for await (const chunk of upstream.body) res.write(chunk) // the client parses the OpenAI SSE
  res.end()
}).listen(8787)

async function readBody(req) {
  const parts = []
  for await (const part of req) parts.push(part)
  return Buffer.concat(parts).toString('utf8')
}
```

## Option B: write your own backend

Create a module, implement `ChatBackend`, and return it from `createBackend`:

```ts
// src/chat/my-backend.ts
import type { ChatBackend } from '@/chat/backend'

export const myBackend: ChatBackend = {
  async *stream(request) {
    const reply = await callSomeModel(request.messages)
    yield reply
  },
}
```

Then in `createBackend`, `return myBackend`.

> **Browser note.** Code under `src/` runs in the browser, and every `VITE_` variable is inlined into the bundle — public. Never put an API key in `VITE_` or call a provider directly from the browser in production. Keep the key on a server (Option A) or behind your own API.

## System prompt

Add a system message to the conversation before sending it. In `src/chat/app.ts`, prepend it in `startReply`:

```ts
const request = {
  messages: [
    { role: 'system', content: 'You are a helpful assistant.' },
    ...state.messages.filter((message) => message.status === 'complete')
      .map((message) => ({ role: message.role, content: message.content })),
  ],
  signal: controller.signal,
}
```

## Streaming and stopping

The UI keeps one in-flight request and turns the send button into a Stop button while it runs. Stopping aborts the `AbortSignal`; `fetch` and the stub both reject with an `AbortError`, the UI keeps any partial text, and the conversation is ready for the next message.

## Deploying

`VITE_CHAT_ENDPOINT` is read at build time. Run `pnpm build`, deploy `dist/` to any static host, and serve your backend over HTTPS. See [Setup](setup.md).
