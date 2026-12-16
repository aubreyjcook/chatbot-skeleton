import { greet } from '@/greet'
import './style.css'

const app = document.querySelector<HTMLDivElement>('#app')
if (!app) {
  throw new Error('Missing #app')
}

const heading = document.createElement('h1')
heading.textContent = greet(import.meta.env.VITE_APP_TITLE)
app.replaceChildren(heading)
