# Chatbot Skeleton

A framework-free TypeScript + Vite chatbot that ships with a working chat UI and a clean seam for wiring in an LLM. It runs out of the box against a stub backend, then deploys as a static site once a real model is connected.

- **Streaming replies** with a stop button and error states.
- **`ChatBackend` interface** isolates the model from the UI, so a real LLM is one small change away.
- **Stub and HTTP backends included**; the stub keeps the app runnable with no server.
- **No framework.** The page is TypeScript and the DOM, styled with CSS, using the same toolchain as the Vite starter.

Node.js 22.12 or newer and pnpm 11. The package manager is pinned in `package.json` (`packageManager`).

## Quick start

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
pnpm install
pnpm dev
```

Open http://localhost:5173. Type a message; the stub backend streams an echo. The header subtitle says "Stub backend" until an endpoint is configured.

## Wire in an LLM

Set `VITE_CHAT_ENDPOINT` (and optionally `VITE_CHAT_MODEL`) in `.env` to point at your own server, or implement `ChatBackend` in `src/chat/backend.ts` to call a model directly. The full protocol and a proxy example are in [Wiring in an LLM](docs/llm.md). Keep API keys on a server — anything in a `VITE_` variable is compiled into the public bundle.

## Layout

```
index.html                 Browser entry. Loads /src/main.ts.
src/main.ts                Mounts the chat into #app.
src/chat/app.ts            The chat UI: state, rendering, send/stop flow.
src/chat/backend.ts        ChatBackend interface plus stub and HTTP backends.
src/chat/types.ts          Message and request types.
src/el.ts                  Small element-building helper.
src/style.css              Chat styles.
src/vite-env.d.ts          Types for import.meta.env.
vite.config.ts             Vite: @ alias and the dev-server port.
tsconfig.json              Project references for the two configs below.
tsconfig.app.json          Typecheck src/ (browser, DOM).
tsconfig.node.json         Typecheck vite.config.ts (Node).
.env.example               Tracked list of VITE_ variables.
package.json               Scripts and devDependencies.
```

`node_modules/`, `dist/`, and `.env` are gitignored. Copy `.env.example` to `.env` before the first run.

## Deploy

```powershell
pnpm typecheck   # tsc only
pnpm build       # typecheck, then write dist/
pnpm preview     # serve dist/
```

`pnpm build` writes `dist/`, which any static host can serve. The LLM endpoint is read at build time, so rebuild after changing `.env`.

## Documentation

- [Wiring in an LLM](docs/llm.md) — the `ChatBackend` seam, the streaming protocol, and a proxy example.
- [Setup](docs/setup.md) — install, scripts, the dev server, the production build, and the editor.
- [Configuration](docs/configuration.md) — the TypeScript configs, Vite, the HTML entry, and env variables.
- [Layouts and UIs](docs/ui.md) — building the page from TypeScript and the DOM, laying it out with CSS, and when to reach for a framework.
- [Initialization](docs/initialization.md) — prerequisites, copying this repo, and scaffolding with `pnpm create vite`.
