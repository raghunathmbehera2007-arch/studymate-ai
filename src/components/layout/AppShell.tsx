import { AnimatePresence, motion } from 'framer-motion'
import {
  BookMarked,
  BrainCircuit,
  CalendarClock,
  Cpu,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  ShieldCheck,
  UserCircle2,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { fetchApiHealth, type HealthResponse } from '../../lib/api'
import { Logo } from '../ui/Logo'

const NAV_ITEMS = [
  { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/doubt-solver', label: 'AI Doubt Solver', icon: MessageSquareText },
  { to: '/app/smart-notes', label: 'Smart Notes', icon: FileText },
  { to: '/app/quiz', label: 'AI Quiz Generator', icon: BrainCircuit },
  { to: '/app/planner', label: 'Study Planner', icon: CalendarClock },
  { to: '/app/question-bank', label: 'Question Bank', icon: BookMarked },
  { to: '/app/profile', label: 'Student Profile', icon: UserCircle2 },
]

export function AppShell() {
  const { user, signOut, isFirebaseMode } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [health, setHealth] = useState<HealthResponse | null>(null)

  useEffect(() => {
    fetchApiHealth().then(setHealth)
  }, [])

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  const handleSignOut = async () => {
    await signOut()
    showToast('Signed out successfully.', 'info')
    navigate('/')
  }

  const allItems =
    user?.role === 'admin'
      ? [...NAV_ITEMS, { to: '/app/admin', label: 'Admin Dashboard', icon: ShieldCheck }]
      : NAV_ITEMS

  const currentItem =
    allItems.find((item) => location.pathname.startsWith(item.to)) || NAV_ITEMS[0]

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-1">
          <NavLink to="/">
            <Logo />
          </NavLink>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1.5">
          {allItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-violet-600/35 to-sky-500/20 text-white border border-violet-400/30 shadow-lg shadow-violet-900/20'
                      : 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-100 border border-transparent'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-white/10 pt-4">
        {/* AI & Storage status card */}
        <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
            <Cpu className="h-3.5 w-3.5 text-violet-300" />
            <span>
              {health?.geminiConfigured
                ? 'Gemini 4 Hydrogen Live'
                : 'Preview AI Mode'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            Storage: {isFirebaseMode ? 'Firebase Cloud' : 'Local Persistence'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-300 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/25 transition cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-white/10 bg-[#070A1D]/80 backdrop-blur-xl sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="fixed inset-y-0 left-0 z-50 w-72 border-r border-white/10 bg-[#090D24] lg:hidden"
            >
              {sidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-white/10 bg-[#07091A]/75 backdrop-blur-xl px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 hover:text-white cursor-pointer"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                  {currentItem.label}
                </h1>
                <p className="text-xs text-slate-400 hidden sm:block">
                  STUDYMATE AI · Your Personal AI-Powered Learning Companion
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span
                className={`hidden md:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium border ${
                  health?.geminiConfigured
                    ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300'
                    : 'bg-amber-500/10 border-amber-400/30 text-amber-200'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    health?.geminiConfigured ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                {health?.geminiConfigured ? 'Gemini API Live' : 'AI Preview Mode'}
              </span>

              <NavLink
                to="/app/profile"
                className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 hover:bg-white/[0.08] transition"
              >
                <div className="h-7 w-7 rounded-full bg-gradient-to-br from-violet-500 to-sky-500 flex items-center justify-center text-xs font-bold text-white">
                  {(user?.name || 'S')
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <p className="text-xs font-semibold text-white">{user?.name}</p>
                  <p className="text-[10px] text-violet-300 capitalize">{user?.role}</p>
                </div>
              </NavLink>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
