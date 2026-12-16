# TS Vite

Starter for a TypeScript program that runs in the browser. The page is TypeScript and the DOM. [Vite](https://vite.dev/) serves it during development and writes the production bundle. The TypeScript compiler typechecks the program and leaves emit to Vite (`noEmit`).

Node.js 22.12 or newer and pnpm 11. The package manager is pinned in `package.json` (`packageManager`).

## Layout

```
index.html                 Browser entry. Loads /src/main.ts.
src/main.ts                Program entry. Mounts the page into #app.
src/greet.ts               Sample module, imported as @/greet.
src/style.css              Page styles, imported from main.ts.
src/vite-env.d.ts          Types for import.meta.env.
vite.config.ts             Vite: @ alias and the dev-server port.
tsconfig.json              Project references for the two configs below.
tsconfig.app.json          Typecheck src/ (browser, DOM).
tsconfig.node.json         Typecheck vite.config.ts (Node).
.env.example               Tracked list of VITE_ variables.
package.json               Scripts and devDependencies.
```

`node_modules/`, `dist/`, and `.env` are gitignored. Copy `.env.example` to `.env` before the first run.

## Quick start

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
pnpm install
pnpm dev
```

Open http://localhost:5173. The page heading is `Hello, TS Vite`: `greet` in `src/greet.ts` plus `VITE_APP_TITLE` from `.env`.

```powershell
pnpm typecheck   # tsc only
pnpm build       # typecheck, then write dist/
pnpm preview     # serve dist/
```

## Start a program from this repository

Copy the directory. Give the copy its own git history with `git init` after removing the old `.git` folder, if it has one. Then:

1. Change `name` in `package.json`.
2. Set `VITE_APP_TITLE` in `.env.example`, and copy that file to `.env`.
3. Replace `src/greet.ts` and the call in `src/main.ts` with the program. [Layouts and UIs](docs/ui.md) covers building the page from the DOM and CSS.

## Documentation

- [Initialization](docs/initialization.md) — prerequisites, copying this repo, and scaffolding with `pnpm create vite`.
- [Configuration](docs/configuration.md) — the TypeScript configs, Vite, the HTML entry, and env variables.
- [Setup](docs/setup.md) — install, scripts, the dev server, the production build, and the editor.
- [Layouts and UIs](docs/ui.md) — building the page from TypeScript and the DOM, laying it out with CSS, and when to reach for a framework.
