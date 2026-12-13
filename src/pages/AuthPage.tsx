import { motion } from 'framer-motion'
import {
  ArrowLeft,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Loader2,
  Mail,
  Shield,
  Sparkles,
  User,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { GlassCard } from '../components/ui/GlassCard'
import { Logo } from '../components/ui/Logo'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'

type AuthMode = 'login' | 'signup' | 'forgot'

export function AuthPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialMode = (searchParams.get('mode') as AuthMode) || 'login'
  const [mode, setMode] = useState<AuthMode>(
    ['login', 'signup', 'forgot'].includes(initialMode) ? initialMode : 'login'
  )

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [targetCourse, setTargetCourse] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [infoMessage, setInfoMessage] = useState<string | null>(null)

  const { user, signIn, signUp, signInWithGoogle, signInDemo, requestPasswordReset, isFirebaseMode } =
    useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  useEffect(() => {
    const paramMode = searchParams.get('mode') as AuthMode | null
    if (paramMode && ['login', 'signup', 'forgot'].includes(paramMode)) {
      setMode(paramMode)
    }
  }, [searchParams])

  useEffect(() => {
    if (user) {
      navigate(user.role === 'admin' ? '/app/admin' : '/app/dashboard', { replace: true })
    }
  }, [user, navigate])

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode)
    setSearchParams({ mode: nextMode })
    setError(null)
    setInfoMessage(null)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setInfoMessage(null)
    setSubmitting(true)

    try {
      if (mode === 'login') {
        await signIn(email, password)
        showToast('Welcome back to STUDYMATE AI!')
      } else if (mode === 'signup') {
        await signUp({
          name,
          email,
          password,
          targetCourse,
          role: 'student',
        })
        showToast('Account created! Welcome to STUDYMATE AI.')
      } else {
        const msg = await requestPasswordReset(email)
        setInfoMessage(msg)
        showToast('Password reset processed.', 'info')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleGoogleSignIn = async () => {
    setError(null)
    setSubmitting(true)
    try {
      await signInWithGoogle()
      showToast('Signed in with Google!')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDemo = async (role: 'student' | 'admin') => {
    setError(null)
    setSubmitting(true)
    try {
      await signInDemo(role)
      showToast(`Signed in as Demo ${role === 'admin' ? 'Admin' : 'Student'}`)
      navigate(role === 'admin' ? '/app/admin' : '/app/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative min-h-screen flex flex-col justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/">
            <Logo />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
        </div>

        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
          <GlassCard className="p-6 sm:p-8">
            {/* Mode Tabs */}
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-white/[0.04] p-1 border border-white/10 mb-6">
              {(
                [
                  { id: 'login', label: 'Log In' },
                  { id: 'signup', label: 'Sign Up' },
                  { id: 'forgot', label: 'Reset' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => switchMode(tab.id)}
                  className={`rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                    mode === tab.id
                      ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="mb-6">
              <h1 className="font-display text-2xl font-bold text-white">
                {mode === 'login'
                  ? 'Welcome back, Scholar'
                  : mode === 'signup'
                    ? 'Create your Student Account'
                    : 'Reset your password'}
              </h1>
              <p className="mt-1 text-xs text-slate-400">
                {mode === 'login'
                  ? 'Sign in to access your AI tutor, notes, quizzes, and planner.'
                  : mode === 'signup'
                    ? 'Start tracking study hours, PDF summaries, and quiz scores.'
                    : 'Enter your email address to receive password reset instructions.'}
              </p>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
                {error}
              </div>
            )}

            {infoMessage && (
              <div className="mb-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
                {infoMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Aarav Sharma"
                        className="w-full rounded-xl border border-white/10 bg-white/[0.04] pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Course / Target Exam
                    </label>
                    <div className="relative">
                      <GraduationCap className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        value={targetCourse}
                        onChange={(e) => setTargetCourse(e.target.value)}
                        placeholder="B.Tech CS, NEET, JEE, SAT, etc."
                        className="w-full rounded-xl border border-white/10 bg-white/[0.04] pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
                  />
                </div>
              </div>

              {mode !== 'forgot' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-medium text-slate-300">
                      Password
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        className="text-xs text-violet-300 hover:text-violet-200 cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <KeyRound className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full rounded-xl border border-white/10 bg-white/[0.04] pl-10 pr-10 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-white cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-sky-500 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/30 hover:brightness-110 disabled:opacity-60 transition cursor-pointer"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === 'login'
                  ? 'Sign In'
                  : mode === 'signup'
                    ? 'Create Account'
                    : 'Send Reset Link'}
              </button>
            </form>

            {isFirebaseMode && mode !== 'forgot' && (
              <div className="mt-4">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleGoogleSignIn}
                  className="w-full rounded-xl border border-white/15 bg-white/5 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10 transition cursor-pointer"
                >
                  Continue with Google
                </button>
              </div>
            )}

            {/* Instant Demo Accounts */}
            <div className="mt-6 pt-5 border-t border-white/10">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Instant Preview Access
                </span>
                <span className="text-[11px] text-violet-300">
                  {isFirebaseMode ? 'Firebase Auth Active' : 'Local Persistence Mode'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemo('student')}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-violet-400/25 bg-violet-500/10 py-2.5 px-3 text-xs font-semibold text-violet-200 hover:bg-violet-500/20 transition cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Demo Student
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemo('admin')}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-sky-400/25 bg-sky-500/10 py-2.5 px-3 text-xs font-semibold text-sky-200 hover:bg-sky-500/20 transition cursor-pointer"
                >
                  <Shield className="h-3.5 w-3.5" />
                  Demo Admin
                </button>
              </div>
              {!isFirebaseMode && (
                <p className="mt-2.5 text-[11px] text-slate-500 text-center">
                  Demo credentials: <code className="text-slate-300">student@studymate.ai</code> /{' '}
                  <code className="text-slate-300">Student123!</code>
                </p>
              )}
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </div>
  )
}
