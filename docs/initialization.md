# Initialization

Two ways to start a TypeScript + Vite program: copy this repository, or scaffold the official `vanilla-ts` template and add the pieces this repo already includes.

## Prerequisites

- **Node.js 22.12 or newer.** `package.json` sets `"engines": { "node": ">=22.12" }`. Vite itself runs on Node 20.19+ or 22.12+. This template stays on the 22 line.
- **pnpm 11.22.0.** That version is the `packageManager` field. Corepack will use it when you run `pnpm` in this directory:

  ```powershell
  corepack enable
  corepack prepare pnpm@11.22.0 --activate
  ```

Check with `node -v` and `pnpm -v`.

## Copy this repository

1. Copy the folder, or clone it, to the new program's path.
2. Remove `.git` and run `git init` when the copy should have its own history.
3. Work through the [rename checklist](#rename-checklist).
4. Follow [Setup](setup.md): copy `.env.example` to `.env`, then `pnpm install` and `pnpm dev`.

What you get is a browser program. `index.html` is the page Vite loads. The module script points at `/src/main.ts`. Vite transforms TypeScript on request while you edit. `pnpm build` typechecks with `tsc -b`, then Vite writes `dist/`.

## Scaffold with create-vite

From an empty directory, the official starter is:

```powershell
pnpm create vite . --template vanilla-ts
pnpm install
pnpm dev
```

`vanilla-ts` is the framework-free TypeScript preset. The command writes:

- `package.json` with `"type": "module"` and scripts `dev`, `build` (`tsc && vite build`), and `preview`
- one `tsconfig.json` covering `src/`
- `index.html` whose `<script type="module">` points at `/src/main.ts`
- `src/main.ts`, a counter sample, and CSS
- `typescript` and `vite` as devDependencies

That is a complete program. This repository starts from the same shape and adds the configuration most programs grow into next:

- `tsconfig.json` is only a solution file. It references `tsconfig.app.json` (the page) and `tsconfig.node.json` (`vite.config.ts`). The build script is `tsc -b && vite build`, so both projects are checked.
- `vite.config.ts` sets the `@` alias to `src/` and the dev server port to `5173`.
- `tsconfig.app.json` maps `@/*` to `./src/*`, the same alias.
- `.env.example` and `src/vite-env.d.ts` declare `VITE_APP_TITLE`, and `index.html` uses it as the document title.
- a `typecheck` script runs `tsc -b` on its own.
- these docs.

`pnpm create vite` also accepts a directory name instead of `.` (`pnpm create vite my-app --template vanilla-ts`). Other official presets (`react-ts`, `vue-ts`, and the rest) are listed in the [Vite guide](https://vite.dev/guide/).

## Rename checklist

After copying this repository:

1. Set `name` in `package.json` to the program's package name. `private` stays `true` unless you publish it.
2. Set `VITE_APP_TITLE` in `.env.example`. That file is the tracked source of public env vars. Copy it to `.env` (gitignored) so Vite loads the value. The `<title>` in `index.html` is `%VITE_APP_TITLE%`, so the tab title follows the variable.
3. Replace `src/greet.ts` and the `greet(...)` call in `src/main.ts`. Those files exist so a fresh install renders a heading and proves the `@/` import.
