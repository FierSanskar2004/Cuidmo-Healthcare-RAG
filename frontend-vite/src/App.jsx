import { useEffect, useState } from 'react'
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
} from 'react-router-dom'
import './App.css'
import NavBar from '../components/NavBar'
import Footer from '../components/Footer'
import Home from '../components/Home'
import SqlExplorerForm from '../components/SQLFinder'
import Sources from '../components/Sources'
import Info from '../components/Info'
import Chat from '../components/Chat'

const THEME_STORAGE_KEY = 'cuidmo-theme'

function getInitialTheme() {
  if (typeof document === 'undefined') return 'light'
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

function AppShell({ theme, onToggleTheme }) {
  const location = useLocation()
  const isChat = location.pathname === '/chat'

  return (
    <div className={`app-container${isChat ? ' app-container-chat' : ''}`} data-theme-version={theme}>
      <NavBar theme={theme} onToggleTheme={onToggleTheme} />
      <main className={`main-content${isChat ? ' main-content-chat' : ''}`}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/sql" element={<SqlExplorerForm />} />
          <Route path="/sources" element={<Sources />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/about" element={<Info />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

function App() {
  const [theme, setTheme] = useState(getInitialTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // Storage can be unavailable in private browsing; the theme still applies.
    }
  }, [theme])

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }

  return (
    <Router basename={import.meta.env.BASE_URL}>
      <AppShell theme={theme} onToggleTheme={toggleTheme} />
    </Router>
  )
}

export default App
