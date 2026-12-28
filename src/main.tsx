import '@fontsource/encode-sans-expanded/latin-600.css'
import '@fontsource/encode-sans-expanded/latin-800.css'
import '@fontsource-variable/encode-sans'
import '@fontsource-variable/afacad-flux'
import '@fontsource-variable/gabarito'
import './estilo/estilo.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'

createRoot(document.getElementById('raiz')!).render(<StrictMode><App /></StrictMode>)
