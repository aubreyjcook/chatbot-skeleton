# Layouts and UIs

The page in this starter is TypeScript and the DOM. No framework, no component system, no HTML templates under `src/`: `index.html` holds the static shell and the `<div id="app">` mount point, TypeScript builds the nodes inside it, and CSS lays them out and styles them. This page covers building that UI and laying it out, and names the point where a framework becomes worth adopting.

## Where each part lives

| File | Role |
| --- | --- |
| `index.html` | Static page chrome and the `<div id="app">` mount point. Markup that never changes can stay here. |
| `src/main.ts` | Finds `#app` and replaces its children with the program's UI. |
| `src/style.css` | Page styles. Imported from `main.ts`, so Vite bundles it. |
| `src/` modules | UI-building code, imported with `@/`. |

Rule of thumb: keep constant markup in `index.html`, build everything that changes from TypeScript. A program with no dynamic UI can be mostly HTML plus a little CSS; one with interactions builds the whole tree from TypeScript, as the starter does.

## Building nodes

`document.createElement` makes the node, properties set it, and `append` puts it in the tree:

```ts
const button = document.createElement('button')
button.type = 'button'
button.textContent = 'Save'
button.addEventListener('click', () => save())
app.append(button)
```

- `textContent` sets text. Use it for any string that came from data or input; it escapes markup and cannot inject HTML.
- `innerHTML` parses markup. Reserve it for constant markup you wrote yourself. Never build it from user input.
- `append(...)` accepts strings as well as nodes, and turns the strings into text nodes.
- `replaceChildren(...)` empties a node and fills it with the new children — the re-render primitive.
- `classList.add/remove/toggle` manages classes; keep styling in CSS, not in the `style` property.

The element type comes from `createElement`'s overloads: `createElement('input')` is `HTMLInputElement`, so its properties typecheck without a cast. `querySelector` needs the type argument, as in `document.querySelector<HTMLDivElement>('#app')`.

## A small element helper

Boilerplate thins out with a helper most programs write in the first hour. It keeps the same types as `createElement`:

```ts
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  options: { class?: string; text?: string } = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (options.class) node.className = options.class
  if (options.text !== undefined) node.textContent = options.text
  node.append(...children)
  return node
}
```

Put the helper in a module such as `src/el.ts` and import it where the UI is built. The rest of this page uses `el`.

## Components are functions

A component in this program is a plain function that returns an element:

```ts
import { el } from '@/el'

function card(title: string, body: string): HTMLElement {
  return el(
    'article',
    { class: 'card' },
    el('h2', { class: 'card__title', text: title }),
    el('p', { class: 'card__body', text: body }),
  )
}
```

Compose and mount:

```ts
app.replaceChildren(
  el('h1', { text: 'Dashboard' }),
  card('First', '...'),
  card('Second', '...'),
)
```

Functions keep the same powers as any other code: parameters, loops for lists, early returns for conditional sections:

```ts
function list(items: readonly string[]): HTMLElement {
  return el('ul', { class: 'list' }, ...items.map((item) => el('li', { text: item })))
}
```

## State and re-rendering

Model the UI as a function of state. Events update the state and re-render the region:

```ts
const app = document.querySelector<HTMLDivElement>('#app')
if (!app) throw new Error('Missing #app')

type State = { count: number }
const state: State = { count: 0 }

function render(): void {
  const increment = el('button', { class: 'counter__button', text: 'Increment' })
  increment.addEventListener('click', () => {
    state.count += 1
    render()
  })

  app.replaceChildren(
    el('main', { class: 'counter' },
      el('p', { class: 'counter__count', text: String(state.count) }),
      increment,
    ),
  )
}

render()
```

`render` rebuilds the whole region each time, and `replaceChildren` drops the old nodes — their listeners go with them, so there is nothing to detach. Keep the state outside `render`; local variables would reset on every call. Split it into the smallest `State` object the render function reads. Whole-region re-renders are cheap until the page grows; [when to reach for a framework](#when-to-reach-for-a-framework) covers what changes then.

Asynchronous data keeps the same shape: fetch or compute, then call `render` with the result.

## Laying the page out

Layout is CSS's job, in `src/style.css` or another CSS file imported from TypeScript. Three primitives cover almost everything:

- **Normal flow.** Blocks stack top to bottom. A page of headings and paragraphs needs no layout CSS at all.
- **Flexbox** (`display: flex`). One row or one column; distribute and center with `gap`, `justify-content`, and `align-items`.
- **Grid** (`display: grid`). Two dimensions: the page shell, galleries, dashboards.

The classic application shell is a named-area grid. The CSS:

```css
.shell {
  display: grid;
  grid-template-areas:
    'header header'
    'sidebar main'
    'footer footer';
  grid-template-columns: 12rem 1fr;
  grid-template-rows: auto 1fr auto;
  min-height: 100vh;
}

.shell__header { grid-area: header; }
.shell__sidebar { grid-area: sidebar; }
.shell__main { grid-area: main; }
.shell__footer { grid-area: footer; }
```

The matching TypeScript:

```ts
app.replaceChildren(
  el('div', { class: 'shell' },
    el('header', { class: 'shell__header' }),
    el('aside', { class: 'shell__sidebar' }),
    el('main', { class: 'shell__main' }),
    el('footer', { class: 'shell__footer' }),
  ),
)
```

A centered reading column — what the starter's `#app` rule already does — is a max width plus auto margins:

```css
.article {
  max-width: 40rem;
  margin-inline: auto;
  padding-inline: 1.5rem;
}
```

Narrow windows move the shell to one column:

```css
@media (max-width: 40rem) {
  .shell {
    grid-template-areas: 'header' 'main' 'sidebar' 'footer';
    grid-template-columns: 1fr;
  }
}
```

Fluid sizes shrink without a media query: `padding: clamp(1rem, 3vw, 2rem)` and `width: min(100%, 40rem)`.

## Styling rules

- **Classes for styling, ids for mounting.** `#app` exists so `main.ts` can find it; style with classes.
- **CSS is global.** Every imported stylesheet lands in one global scope once Vite bundles it. Prefix class names per feature (`.card__title`, `.shell__header`) instead of reaching for scoping tools.
- **No inline `style`.** Layout stays in the stylesheet, next to the rest of the rules.
- **Theme variables at the root.** `:root` already sets `color-scheme` and the font. Add a palette there and consume it with `var(--...)`:

  ```css
  :root {
    --accent: oklch(0.6 0.2 250);
  }

  .card__title { color: var(--accent); }
  ```

- **More files are fine.** Create `src/forms.css` and `import './forms.css'` from the module that owns the forms. Vite bundles every imported sheet; on a specificity tie, the later import wins.

## Forms

Forms are normal elements with a `submit` event. `preventDefault` stops the page reload, then read the values:

```ts
function searchForm(onSubmit: (query: string) => void): HTMLFormElement {
  const input = el('input', { class: 'search__input' })
  input.type = 'search'
  input.name = 'q'

  const form = el('form', { class: 'search' },
    input,
    el('button', { text: 'Search' }),
  )
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    onSubmit(input.value)
  })
  return form
}
```

A `button` inside a form defaults to `type="submit"`, so Enter in the field submits. With many fields, `new FormData(form)` inside the handler collects the named controls (`name="..."`) into key-value pairs.

## Overlays

`<dialog>` gives modals with focus trapping and Escape for free:

```ts
const dialog = el('dialog', { class: 'modal' })
const close = el('button', { text: 'Close' })
close.addEventListener('click', () => dialog.close())
dialog.append(el('p', { text: 'Saved.' }), close)
document.body.append(dialog)
dialog.showModal()
```

`showModal()` opens it on the top layer; `close()` hides it, and a `close` event fires so `render` can pick up any state the dialog changed.

## Accessibility

The DOM and CSS give this cheaply:

- One `h1` per page, headings in order; section headings are `h2`.
- Every input gets a `label` (`label.htmlFor = input.id`, or nest the input inside the label).
- Clickable things are `button` or `a`. A `div` with a click listener is invisible to keyboards and screen readers.
- Keep the focus outline; do not set `outline: none` without a replacement.
- `color-scheme: light dark` follows the OS theme; check both.

## When to reach for a framework

Hand-written DOM remains pleasant while: a handful of screens; state that fits in one object; whole-region re-renders are fast enough. It gets tiring when the program needs fine-grained updates (a typing editor), routing, deep forms, or state shared across many components.

Then adopt a framework rather than growing one by hand. Vite presets keep this repo's toolchain: `pnpm create vite . --template react-ts` (also `vue-ts`, `svelte-ts`, `solid-ts`). The framework replaces the `createElement` part of this page — components become JSX or SFCs — while the rest of the repository (configs, env files, scripts, these docs) stays the same shape. Port the UI module by module: `el` calls map onto JSX elements almost one to one.

## Where the pieces go

- UI-building functions: new modules under `src/`, imported with `@/`. See [Configuration](configuration.md).
- Styles: `src/style.css`, or per-feature CSS files imported from their module.
- Images and other assets: put them under `src/` and `import iconUrl from '@/icon.svg'`; Vite serves and hashes them, and `vite/client` types the import.
