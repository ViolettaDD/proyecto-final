import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/base.css'
import './i18n'
import { App } from './app/App'

const raiz = document.getElementById('root')
if (!raiz) throw new Error('No existe #root en index.html')

createRoot(raiz).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
