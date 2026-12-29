import { NavLink } from 'react-router-dom'
import './style/nav.css'

const navItems = [
  { to: '/', label: 'Home', end: true },
  { to: '/sql', label: 'SQL Search' },
  { to: '/sources', label: 'Sources' },
  { to: '/chat', label: 'Chat' },
  { to: '/about', label: 'About' },
]

export default function NavBar({ theme = 'light', onToggleTheme }) {
  const isDark = theme === 'dark'
  const nextTheme = isDark ? 'light' : 'dark'

  return (
    <nav className="nav-shell" aria-label="Main navigation">
      <div className="brand" aria-label="Cuìdmo">
        <span className="brand-mark" aria-hidden="true">C</span>
        <span>Cuìdmo</span>
      </div>

      <div className="nav-links">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            {item.label}
          </NavLink>
        ))}
      </div>

      <button
        type="button"
        role="switch"
        className={`theme-toggle${isDark ? ' is-dark' : ''}`}
        onClick={onToggleTheme}
        aria-checked={isDark}
        aria-label={`Switch to ${nextTheme} theme`}
        title={`Switch to ${nextTheme} theme`}
      >
        <span className="theme-knob" aria-hidden="true" />
        <span className="theme-icon theme-icon-sun" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" focusable="false">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.66 6.34l1.41-1.41" />
          </svg>
        </span>
        <span className="theme-icon theme-icon-moon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" focusable="false">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
          </svg>
        </span>
      </button>
    </nav>
  )
}
