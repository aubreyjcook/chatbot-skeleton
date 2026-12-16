# Setup

Install dependencies, run the dev server, and build the production bundle. Commands assume the repository root, Node.js 22.12 or newer, and pnpm 11. Prerequisites and Corepack are in [Initialization](initialization.md).

## Install

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
pnpm install
```

The copy creates the env file Vite loads. `.env.example` is the tracked list of keys, and Vite does not read that filename. The `Test-Path` check leaves an existing `.env` in place. `pnpm install` reads `pnpm-lock.yaml` and installs `vite`, `typescript`, and `@types/node`.

## Scripts

| Script | Command | What it does |
| --- | --- | --- |
| `pnpm dev` | `vite` | Dev server with hot reload at http://localhost:5173 |
| `pnpm typecheck` | `tsc -b --pretty false` | Typecheck `src/` and `vite.config.ts`. Writes no JavaScript. |
| `pnpm build` | `tsc -b && vite build` | Typecheck, then write the production bundle to `dist/` |
| `pnpm preview` | `vite preview` | Serve the existing `dist/` so you can open the production build |

The dev server prints http://localhost:5173. That port is set in `vite.config.ts`. When it is already in use, Vite prints the port it bound instead. The page heading reads `Hello, TS Vite` when `VITE_APP_TITLE` is `TS Vite`.

Edit a file under `src/` and the browser updates. Edit `.env` or `vite.config.ts` and restart `pnpm dev`. Stop the server with Ctrl+C.

## Production build

```powershell
pnpm build
pnpm preview
```

`pnpm build` fails at `tsc -b` when a type error exists, and Vite does not run. A clean build writes `dist/` (gitignored): the HTML, the bundled JavaScript, and the CSS. `pnpm preview` serves that directory and prints its URL. The preview port defaults to `4173`. Preview does not rebuild; run `pnpm build` again after further edits.

Deploy the contents of `dist/`. The built files expect to be served from the site root (`base` is `'/'`). A host that serves the site from a subdirectory needs `base` in `vite.config.ts` before the build. See [Configuration](configuration.md).

## Typecheck on its own

`pnpm dev` transforms TypeScript and does not fail the server on a type error. The editor reports those, and `pnpm typecheck` or `pnpm build` fails the command. Run `pnpm typecheck` when you want the compiler's list without producing `dist/`.

## Editor

Cursor and VS Code ship a TypeScript version that can lag behind the one in this project (TypeScript 7). Open the command palette and run **TypeScript: Select TypeScript Version**, then choose **Use Workspace Version**. Completion and diagnostics then use `node_modules/typescript`.

`src/vite-env.d.ts` supplies completion for `import.meta.env.VITE_APP_TITLE`. After you add a key there, the editor picks it up with the workspace TypeScript version.

## Machine-local values

Put a value that belongs on one machine in `.env.local`. Vite loads it for every mode, and it overrides the same key in `.env`. `.gitignore` ignores `.env.*` and keeps `.env.example`, so `.env.local` stays untracked.

```
VITE_APP_TITLE=TS Vite (local)
```

A `VITE_` value is compiled into the page. Keep secrets out of `VITE_` variables. Restart the dev server after saving the file.
