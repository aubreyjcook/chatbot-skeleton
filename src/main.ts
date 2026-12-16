import { mountChat } from '@/chat/app'
import './style.css'

const app = document.querySelector<HTMLDivElement>('#app')
if (!app) {
  throw new Error('Missing #app')
}

mountChat(app)
