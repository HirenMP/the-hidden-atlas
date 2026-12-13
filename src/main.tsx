import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import SaveSessionGate from './components/SaveSessionGate.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SaveSessionGate />
  </StrictMode>,
)
