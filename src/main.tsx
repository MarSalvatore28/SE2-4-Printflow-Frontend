import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Inter dentro del paquete: sin depender de Google Fonts
import '@fontsource-variable/inter'
import '@styles/index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
