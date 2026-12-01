import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { loadPrefs } from '@/ui/hooks/usePrefs'
import { applyPrefsToDocument } from '@/ui/lib/prefs'

// Apply theme/motion/transparency before first render (no inline script: the CSP blocks it).
applyPrefsToDocument(loadPrefs())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
