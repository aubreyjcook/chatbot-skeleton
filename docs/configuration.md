# Configuration

Vite serves and bundles the program. TypeScript checks it. Both app configs set `noEmit`, so `tsc` writes no JavaScript. `pnpm build` runs `tsc -b` first and stops on a type error, then `vite build` writes `dist/`.

## tsconfig.json

A solution file. `files` is empty so this config compiles nothing itself. `references` lists `tsconfig.app.json` and `tsconfig.node.json`. `tsc -b` (the `-b` is `--build`) checks each referenced project and stores incremental info under `node_modules/.tmp/`, which is gitignored with `node_modules/`.

The page and `vite.config.ts` are separate projects because they run in different places. The page has the DOM. The Vite config runs in Node and has no DOM.

## tsconfig.app.json

Typechecks `src/`. Options you will actually change, and the ones that explain the file:

| Option | Role |
| --- | --- |
| `target` / `lib` | `es2023`, plus `DOM` so `document` and element types exist. Add `DOM.Iterable` if you iterate a `NodeList` with `for...of` and TypeScript asks for it. |
| `module` / `moduleResolution` | `esnext` and `bundler`. Vite resolves the import specifiers. |
| `types` | `vite/client` only, so `import.meta.env` and asset imports are typed, and `@types/node` stays out of browser code. |
| `noEmit` | Check only. Vite strips the types. |
| `strict` | `strictNullChecks`, `strictFunctionTypes`, and the rest of the strict family. |
| `noUnusedLocals` / `noUnusedParameters` | Unused names fail the check. |
| `erasableSyntaxOnly` | Rejects TypeScript syntax that needs a runtime emit, such as `enum` and `namespace`. Types stay erasable so Vite can strip them. |
| `noFallthroughCasesInSwitch` | A non-empty `case` must end with `break`, `return`, or `throw`. |
| `paths` | `"@/*": ["./src/*"]`. Targets are relative to this file. TypeScript 7 removed `baseUrl`, so the target starts with `./`. |

These stay aligned with the current Vite TypeScript app template:

- `allowImportingTsExtensions` — an import may end in `.ts` while `noEmit` is on.
- `verbatimModuleSyntax` — a type-only import is written `import type`, so the emitted import list matches the source.
- `moduleDetection` `force` — every file is a module, even with no import or export.
- `allowArbitraryExtensions` — imports of non-TypeScript assets (CSS, SVG) typecheck.
- `skipLibCheck` — skip typechecking `.d.ts` files from dependencies.

`include` is `src`. A file outside `src/` is invisible to this project.

## tsconfig.node.json

Typechecks `vite.config.ts` only. `lib` is `ES2023` with no DOM. `types` is `node`, which is why `@types/node` is a devDependency. `module` is `nodenext` because the config is a Node module and `package.json` has `"type": "module"`. The lint flags match the app config, including `strict`.

## vite.config.ts

`defineConfig` gives the config object typechecking and editor completion.

`resolve.alias` maps `@` to the absolute path of `src/`, computed from `import.meta.url`. The same prefix is `paths` in `tsconfig.app.json`. Vite rewrites the import when the browser loads the module. TypeScript uses `paths` so the editor and `tsc` accept it. Adding another alias means editing both files. A path that matches in only one of them typechecks and then fails in the browser, or the other way around.

`server.port` is `5173`, Vite's default, written out so the port is visible. Change it here when another program already has 5173.

Keys you set in this file when the program needs them:

- `base` — public path of the built site. The default `'/'` is correct at the root of a host. A project served from a subdirectory sets `base` to that path, and `import.meta.env.BASE_URL` follows it.
- `build.outDir` — production output directory. The default is `dist`, and `.gitignore` ignores `dist`.
- `envDir` — directory Vite reads `.env` files from. The default is the project root, next to `vite.config.ts`.

## index.html

Vite's entry is this HTML file, not a JavaScript file. The module script loads the program:

```html
<script type="module" src="/src/main.ts"></script>
```

The root-absolute `/src/main.ts` is resolved from the project root. During `pnpm dev`, Vite serves that file as native ESM and transforms TypeScript on the way out. During `pnpm build`, that script tag is the graph Vite bundles into `dist/`.

`%VITE_APP_TITLE%` in `<title>` is replaced from `import.meta.env` during dev and build. A `%NAME%` that is not on `import.meta.env` is left as written. Restart `pnpm dev` after changing an env file; Vite reads env files at startup.

## Environment variables

Vite loads these files from `envDir` (the project root):

```
.env                # every mode
.env.local          # every mode, gitignored
.env.[mode]         # that mode only
.env.[mode].local   # that mode only, gitignored
```

`pnpm dev` uses mode `development`. `pnpm build` uses mode `production`. A mode-specific file overrides the same key in `.env`. A variable already set in the process environment wins over the files, for example `VITE_APP_TITLE=Other pnpm dev`.

Client code sees variables whose names start with `VITE_`, as strings on `import.meta.env`. `DB_PASSWORD=secret` in `.env` is available to Node tooling and is `undefined` in the page. Anything under `VITE_` is inlined into the bundle, so it is public. API keys belong on a server.

`.env.example` is the tracked list of variables. `.gitignore` ignores `.env` and `.env.*`, then un-ignores `.env.example`. Vite does not load `.env.example`.

`src/vite-env.d.ts` types the public variables:

```ts
interface ViteTypeOptions {
  strictImportMetaEnv: unknown
}

interface ImportMetaEnv {
  readonly VITE_APP_TITLE: string
}
```

`strictImportMetaEnv` makes an unknown `import.meta.env` key a type error. The file has a `/// <reference types="vite/client" />` directive and no `import`. An `import` in this file drops the interface merge, and the extra fields disappear from the type.

To add a public variable: put `VITE_SOME_KEY=...` in `.env.example` (and in `.env`), and add `readonly VITE_SOME_KEY: string` to `ImportMetaEnv`.

Built-ins that exist without an env file: `import.meta.env.MODE`, `BASE_URL`, `DEV`, `PROD`, and `SSR`.

## Adding a source file

Create the module under `src/` and import it from `src/main.ts` or from another module in `src/`. The alias and a relative path from inside `src/` resolve to the same file:

```ts
import { mountChat } from '@/chat/app'
```

```ts
import { mountChat } from './chat/app'
```

The relative import does not need a `paths` entry.
