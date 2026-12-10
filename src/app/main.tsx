import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Home } from '../pages/Home'
import '../styles/index.css'

const container = document.getElementById('root')

if (!container) {
  throw new Error('#root no existe en index.html')
}

createRoot(container).render(
  <StrictMode>
    <Home />
  </StrictMode>,
)
