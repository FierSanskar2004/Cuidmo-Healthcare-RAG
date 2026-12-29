import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Apply the saved theme before first paint to avoid a light/dark flash.
try {
  const savedTheme = window.localStorage.getItem('cuidmo-theme')
  document.documentElement.dataset.theme = savedTheme === 'dark' ? 'dark' : 'light'
} catch {
  document.documentElement.dataset.theme = 'light'
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
