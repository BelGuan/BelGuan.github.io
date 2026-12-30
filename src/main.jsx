import { createRoot } from 'react-dom/client'
import '@fontsource/jersey-15/400.css'
import '@fontsource/atkinson-hyperlegible/400.css'
import '@fontsource/atkinson-hyperlegible/700.css'
import '@fontsource/jetbrains-mono/400.css'
import './style.css'
import './desk.css'
import App from './App.jsx'
import { startMusic } from './radio.js'

createRoot(document.getElementById('root')).render(<App />)
startMusic()
