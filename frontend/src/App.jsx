import { useState, useEffect } from 'react'
import { Routes, Route, NavLink } from 'react-router-dom'
import { Search, BarChart2, List, Upload, Sun, Moon } from 'lucide-react'
import UploadPage from './pages/Upload'
import MeetingList from './pages/MeetingList'
import MeetingDetail from './pages/MeetingDetail'
import SearchPage from './pages/SearchPage'
import Analytics from './pages/Analytics'

const nav = [
  { to: '/',          label: 'Meetings',  Icon: List      },
  { to: '/upload',    label: 'Upload',    Icon: Upload    },
  { to: '/search',    label: 'Search',    Icon: Search    },
  { to: '/analytics', label: 'Analytics', Icon: BarChart2 },
]

export default function App() {
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem('theme')
    return saved ? saved === 'dark' : true   // default: dark
  })

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  }, [dark])

  return (
    <div className="flex h-screen bg-stone-100 dark:bg-zinc-900">
      {/* Sidebar */}
      <aside className="w-56 bg-white dark:bg-zinc-900 border-r border-stone-200 dark:border-zinc-800 flex flex-col py-6 px-4 shrink-0">
        <h1 className="text-xl font-bold text-orange-600 dark:text-amber-400 mb-6 px-2 tracking-tight">
          MeetMind
        </h1>

        <nav className="flex flex-col gap-1 flex-1">
          {nav.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors
                 ${isActive
                   ? 'bg-orange-50 text-orange-700 dark:bg-amber-400/10 dark:text-amber-400'
                   : 'text-stone-500 hover:bg-stone-100 hover:text-stone-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100'}`
              }
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Theme toggle */}
        <button
          onClick={() => setDark(d => !d)}
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-stone-400 hover:text-stone-700 hover:bg-stone-100 dark:text-zinc-500 dark:hover:text-zinc-200 dark:hover:bg-zinc-800 transition-colors"
        >
          {dark ? <Sun size={15} /> : <Moon size={15} />}
          {dark ? 'Light mode' : 'Dark mode'}
        </button>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto p-8">
        <Routes>
          <Route path="/"             element={<MeetingList />} />
          <Route path="/upload"       element={<UploadPage />} />
          <Route path="/meeting/:id"  element={<MeetingDetail />} />
          <Route path="/search"       element={<SearchPage />} />
          <Route path="/analytics"    element={<Analytics />} />
        </Routes>
      </main>
    </div>
  )
}
