import { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { signOut } from 'firebase/auth'
import { auth } from '../firebase'
import { useAuth } from '../context/AuthContext'
import logo from '../assets/logo.png'
import './Sidebar.css'

const NAV_ITEMS = [
  {
    to: '/',
    label: 'Home',
    end: true,
    icon: (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M3 9.3L10 3.5l7 5.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M4.6 8.2V16a.8.8 0 00.8.8h9.2a.8.8 0 00.8-.8V8.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M8 16.8v-4.6h4v4.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  // Table orders
  {
    to: '/tables',
    label: 'Tables',
    icon: (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M2.5 7h15M4.5 7v9M15.5 7v9M5 4.5h10" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    to: '/dashboard',
    label: 'Dashboard',
    icon: (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
        <rect x="2.5" y="2.5" width="6.5" height="6.5" rx="1.2" />
        <rect x="11" y="2.5" width="6.5" height="6.5" rx="1.2" />
        <rect x="2.5" y="11" width="6.5" height="6.5" rx="1.2" />
        <rect x="11" y="11" width="6.5" height="6.5" rx="1.2" />
      </svg>
    ),
  },
  {
    to: '/products',
    label: 'All Products',
    icon: (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M10 2.8l6.7 3.6v7.2L10 17.2l-6.7-3.6V6.4L10 2.8z" strokeLinejoin="round" />
        <path d="M3.3 6.4L10 10l6.7-3.6M10 10v7.2" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    to: '/add-items',
    label: 'Add Items',
    icon: (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="10" cy="10" r="7.3" />
        <path d="M10 6.8v6.4M6.8 10h6.4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    to: '/add-category',
    label: 'Add Category',
    icon: (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M2.8 3.5h6l7.4 7.4a1.4 1.4 0 010 2l-4 4a1.4 1.4 0 01-2 0L2.8 9.5v-6z" strokeLinejoin="round" />
        <circle cx="6.6" cy="7.3" r="1.1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
]

export default function Sidebar({ collapsed, onToggleCollapse }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const navigate = useNavigate()
  const { user } = useAuth()

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 900) setMobileOpen(false)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const handleLogout = async () => {
    setLoggingOut(true)
    try {
      await signOut(auth)
      navigate('/login', { replace: true })
    } catch (err) {
      console.error(err)
      setLoggingOut(false)
    }
  }

  const displayName = user?.displayName || user?.email?.split('@')[0] || 'Account'
  const initials = displayName.slice(0, 2).toUpperCase()

  return (
    <>
      <button
        className="sidebar-mobile-toggle"
        onClick={() => setMobileOpen(true)}
        aria-label="Open navigation"
        aria-expanded={mobileOpen}
      >
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M2.5 5.5h15M2.5 10h15M2.5 14.5h15" strokeLinecap="round" />
        </svg>
      </button>

      {mobileOpen && (
        <div className="sidebar-overlay" onClick={() => setMobileOpen(false)} />
      )}

      <aside
        className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''} ${
          mobileOpen ? 'sidebar--open' : ''
        }`}
      >
        <div className="sidebar-header">
          <NavLink to="/" className="sidebar-brand" aria-label="Go to home">
            <span className="sidebar-brand-mark">
              <img src={logo} alt="" />
            </span>
            <span className="sidebar-brand-name">Laasa Cafe</span>
          </NavLink>
          <button
            className="sidebar-collapse-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path
                d={collapsed ? 'M7.5 4.5l5.5 5.5-5.5 5.5' : 'M12.5 4.5L7 10l5.5 5.5'}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            className="sidebar-close-btn"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <nav className="sidebar-nav">
          <ul>
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? 'sidebar-link--active' : ''}`
                  }
                  onClick={() => setMobileOpen(false)}
                  title={collapsed ? item.label : undefined}
                >
                  <span className="sidebar-link-icon">{item.icon}</span>
                  <span className="sidebar-link-label">{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">{initials}</div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{displayName}</span>
              <span className="sidebar-user-role">{user?.email}</span>
            </div>
          </div>

          <button
            className="sidebar-logout-btn"
            onClick={handleLogout}
            disabled={loggingOut}
            aria-label="Log out"
            title={collapsed ? 'Log out' : undefined}
          >
            <span className="sidebar-link-icon">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M7.5 17.5H4.8a1.3 1.3 0 01-1.3-1.3V3.8a1.3 1.3 0 011.3-1.3h2.7" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M13 14l4-4-4-4" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M17 10H7.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="sidebar-link-label">
              {loggingOut ? 'Signing out…' : 'Log out'}
            </span>
          </button>
        </div>
      </aside>
    </>
  )
}