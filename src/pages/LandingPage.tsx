import { motion } from 'framer-motion'
import {
  ArrowRight,
  Award,
  BookMarked,
  BrainCircuit,
  CalendarClock,
  CheckCircle2,
  FileText,
  GraduationCap,
  LineChart,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { GlassCard } from '../components/ui/GlassCard'
import { Logo } from '../components/ui/Logo'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'

const FEATURES = [
  {
    icon: MessageSquareText,
    title: 'AI Doubt Solver',
    description:
      'Ask any academic question and receive clear, step-by-step explanations tailored to your pace with persistent chat history.',
    accent: 'from-violet-500 to-indigo-500',
  },
  {
    icon: FileText,
    title: 'Smart PDF Notes',
    description:
      'Upload lecture slides or textbook PDFs to extract text, generate structured summaries, key definitions, and downloadable notes.',
    accent: 'from-sky-500 to-cyan-400',
  },
  {
    icon: BrainCircuit,
    title: 'AI Quiz Generator',
    description:
      'Turn any PDF or topic into timed MCQs across Easy, Medium, and Hard difficulty with instant grading and answer explanations.',
    accent: 'from-fuchsia-500 to-purple-500',
  },
  {
    icon: CalendarClock,
    title: 'Study Planner',
    description:
      'Organize subjects, chapters, daily schedules, and exam deadlines in one place while tracking completed study hours.',
    accent: 'from-emerald-500 to-teal-400',
  },
  {
    icon: BookMarked,
    title: 'Curated Question Bank',
    description:
      'Browse questions by subject, unit, and marks (2, 5, 10 marks), save high-yield problems, and review model solutions.',
    accent: 'from-amber-500 to-orange-400',
  },
  {
    icon: LineChart,
    title: 'Learning Analytics',
    description:
      'Visualize weekly study hours, quiz accuracy trends, chapter mastery, and milestone achievements in real time.',
    accent: 'from-pink-500 to-rose-400',
  },
]

const STEPS = [
  {
    step: '01',
    title: 'Upload Notes or Ask a Doubt',
    desc: 'Drop in your course PDFs, pick a subject, or type any tricky concept you are stuck on.',
  },
  {
    step: '02',
    title: 'Gemini AI Synthesizes Everything',
    desc: 'STUDYMATE AI extracts key definitions, step-by-step derivations, and custom difficulty MCQs in seconds.',
  },
  {
    step: '03',
    title: 'Practice, Schedule & Master',
    desc: 'Take timed quizzes, organize daily study blocks, bookmark exam questions, and watch your mastery climb.',
  },
]

const TESTIMONIALS = [
  {
    name: 'Riya Deshmukh',
    course: 'Computer Science Junior',
    quote:
      'Turning 40-page algorithm lecture PDFs into concise definitions and a 10-question practice quiz saved me hours every week.',
    rating: 5,
  },
  {
    name: 'Kabir Malhotra',
    course: 'Pre-Med & Biochemistry',
    quote:
      'The step-by-step AI Doubt Solver breaks down metabolic pathways so cleanly, and the Question Bank keeps my 5- and 10-mark answers sharp.',
    rating: 5,
  },
  {
    name: 'Sofia Chen',
    course: 'Electrical Engineering',
    quote:
      'Having my Study Planner, Pomodoro-style time slots, and quiz analytics all inside one dark glass interface keeps me consistent daily.',
    rating: 5,
  },
]

export function LandingPage() {
  const { user, signInDemo } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const handleDemoLaunch = async () => {
    try {
      await signInDemo('student')
      showToast('Signed in to Student Demo workspace!')
      navigate('/app/dashboard')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to launch demo.', 'error')
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden text-slate-100">
      {/* Animated futuristic background */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <motion.div
          animate={{ x: [0, 35, 0], y: [0, -25, 0], scale: [1, 1.08, 1] }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-32 -left-24 h-[460px] w-[460px] rounded-full bg-violet-600/20 blur-[120px]"
        />
        <motion.div
          animate={{ x: [0, -40, 0], y: [0, 30, 0], scale: [1, 1.1, 1] }}
          transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-1/4 -right-28 h-[500px] w-[500px] rounded-full bg-sky-500/15 blur-[130px]"
        />
        <motion.div
          animate={{ y: [0, -30, 0] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-32 left-1/3 h-[420px] w-[420px] rounded-full bg-fuchsia-600/15 blur-[130px]"
        />
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.12) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
      </div>

      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07091A]/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" aria-label="STUDYMATE AI Home">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-300 md:flex">
            <a href="#features" className="hover:text-white transition">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-white transition">
              How It Works
            </a>
            <a href="#testimonials" className="hover:text-white transition">
              Testimonials
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link
                to="/app/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-violet-600/30 hover:brightness-110 transition"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/auth?mode=login"
                  className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white transition"
                >
                  Log In
                </Link>
                <Link
                  to="/auth?mode=signup"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-sky-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-violet-600/30 hover:brightness-110 transition"
                >
                  Sign Up
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pt-16 pb-20 sm:px-6 lg:px-8 lg:pt-24">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-3.5 py-1.5 text-xs font-semibold text-violet-200">
              <Sparkles className="h-3.5 w-3.5 text-violet-300" />
              Powered by Gemini AI · Built for Modern Students
            </div>

            <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl leading-[1.08]">
              Meet <span className="gradient-text">STUDYMATE AI</span>
              <span className="block text-slate-100 mt-2 text-3xl sm:text-4xl lg:text-[2.75rem]">
                Your Personal AI-Powered Learning Companion.
              </span>
            </h1>

            <p className="max-w-2xl text-base text-slate-300 sm:text-lg leading-relaxed">
              Solve tough doubts step-by-step, transform dense PDFs into smart summaries and key definitions, generate adaptive timed quizzes, and orchestrate your entire semester schedule in one futuristic workspace.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to={user ? '/app/dashboard' : '/auth?mode=signup'}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-sky-500 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-violet-600/30 hover:brightness-110 transition"
              >
                {user ? 'Go to My Workspace' : 'Start Learning Free'}
                <ArrowRight className="h-4 w-4" />
              </Link>

              <button
                type="button"
                onClick={handleDemoLaunch}
                className="inline-flex items-center gap-2 rounded-xl border border-violet-400/30 bg-violet-500/10 px-5 py-3.5 text-sm font-semibold text-violet-100 hover:bg-violet-500/20 transition cursor-pointer"
              >
                <Zap className="h-4 w-4 text-amber-300" />
                Launch Instant Student Demo
              </button>

              {!user && (
                <Link
                  to="/auth?mode=login"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3.5 text-sm font-medium text-slate-200 hover:bg-white/10 transition"
                >
                  Log In
                </Link>
              )}
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/10 max-w-lg">
              <div>
                <p className="font-display text-2xl font-bold text-white">10+</p>
                <p className="text-xs text-slate-400">Integrated Study Modules</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-violet-300">PDF → Quiz</p>
                <p className="text-xs text-slate-400">Instant MCQ Synthesis</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-sky-300">24/7</p>
                <p className="text-xs text-slate-400">Step-by-Step AI Tutor</p>
              </div>
            </div>
          </motion.div>

          {/* Hero Futuristic Preview Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="lg:col-span-5"
          >
            <GlassCard className="p-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 h-40 w-40 rounded-full bg-violet-500/20 blur-3xl pointer-events-none" />
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-xl bg-violet-500/20 border border-violet-400/30 flex items-center justify-center">
                    <GraduationCap className="h-5 w-5 text-violet-300" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">Live Study Command</p>
                    <p className="text-xs text-slate-400">Smart Workspace Preview</p>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
                  AI Ready
                </span>
              </div>

              <div className="mt-5 space-y-3.5">
                <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5">
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                    <span>AI Doubt Solver · Physics</span>
                    <span className="text-violet-300">Step-by-Step</span>
                  </div>
                  <p className="text-sm font-medium text-slate-100">
                    “Derive Carnot engine efficiency and explain why 100% efficiency violates the 2nd Law.”
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-gradient-to-br from-violet-500/15 to-indigo-500/5 border border-violet-400/20 p-3.5">
                    <p className="text-xs text-slate-400">Weekly Study</p>
                    <p className="font-display text-2xl font-bold text-white mt-1">38.5 hrs</p>
                    <p className="text-[11px] text-emerald-300 mt-1">+18% vs last week</p>
                  </div>
                  <div className="rounded-xl bg-gradient-to-br from-sky-500/15 to-cyan-500/5 border border-sky-400/20 p-3.5">
                    <p className="text-xs text-slate-400">Quiz Accuracy</p>
                    <p className="font-display text-2xl font-bold text-white mt-1">90%</p>
                    <p className="text-[11px] text-sky-300 mt-1">9-day study streak</p>
                  </div>
                </div>

                <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200">Smart PDF Summary Extracted</span>
                    <span className="text-emerald-300 flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> 12 pages
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-violet-500 to-sky-400" />
                  </div>
                  <p className="text-[11px] text-slate-400">
                    6 key points · 5 definitions · 10-question timed quiz ready
                  </p>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-semibold uppercase tracking-widest text-violet-300">
            Complete Academic Toolkit
          </span>
          <h2 className="font-display text-3xl font-bold text-white sm:text-4xl mt-2">
            Everything You Need to Learn Faster & Score Higher
          </h2>
          <p className="mt-3 text-slate-400 text-sm sm:text-base">
            Every module works together—your uploaded PDFs feed your quizzes, your study tasks update your analytics, and your AI tutor is always one click away.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat, idx) => {
            const Icon = feat.icon
            return (
              <GlassCard key={feat.title} hover delay={idx * 0.05} className="p-6">
                <div
                  className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${feat.accent} shadow-lg`}
                >
                  <Icon className="h-5 w-5 text-white" />
                </div>
                <h3 className="font-display text-lg font-semibold text-white">
                  {feat.title}
                </h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  {feat.description}
                </p>
              </GlassCard>
            )
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <GlassCard className="p-8 sm:p-12">
          <div className="max-w-2xl mb-10">
            <span className="text-xs font-semibold uppercase tracking-widest text-sky-300">
              Workflow
            </span>
            <h2 className="font-display text-3xl font-bold text-white mt-2">
              How STUDYMATE AI Transforms Study Sessions
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 relative"
              >
                <span className="font-display text-3xl font-bold text-violet-400/40">
                  {item.step}
                </span>
                <h3 className="font-display text-lg font-semibold text-white mt-3">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </GlassCard>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center max-w-xl mx-auto mb-12">
          <span className="text-xs font-semibold uppercase tracking-widest text-violet-300">
            Loved by Learners
          </span>
          <h2 className="font-display text-3xl font-bold text-white mt-2">
            Built for Focused Exam Preparation
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t, idx) => (
            <GlassCard key={t.name} hover delay={idx * 0.06} className="p-6 flex flex-col justify-between">
              <div>
                <div className="flex gap-1 mb-4">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">“{t.quote}”</p>
              </div>
              <div className="mt-6 pt-4 border-t border-white/10 flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-gradient-to-br from-violet-500 to-sky-500 flex items-center justify-center text-xs font-bold text-white">
                  {t.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{t.name}</p>
                  <p className="text-xs text-slate-400">{t.course}</p>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto max-w-5xl px-4 pb-20 sm:px-6 lg:px-8">
        <GlassCard className="p-8 sm:p-12 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-violet-600/15 via-transparent to-sky-500/15 pointer-events-none" />
          <div className="relative space-y-4">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/20 border border-violet-400/30">
              <Award className="h-6 w-6 text-violet-300" />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Ready to Upgrade Your Study Routine?
            </h2>
            <p className="mx-auto max-w-xl text-sm sm:text-base text-slate-300">
              Create your free student account or launch the instant demo workspace to test PDF summarization, adaptive quizzes, and AI doubt solving right now.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                to="/auth?mode=signup"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/30 hover:brightness-110 transition"
              >
                Create Free Account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={handleDemoLaunch}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10 transition cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Try Student Demo
              </button>
            </div>
          </div>
        </GlassCard>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#050714]/80 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <Logo compact />
          <p className="text-xs text-slate-400 text-center">
            STUDYMATE AI — Your Personal AI-Powered Learning Companion.
          </p>
          <div className="flex items-center gap-5 text-xs text-slate-400">
            <Link to="/auth?mode=login" className="hover:text-white transition">
              Login
            </Link>
            <Link to="/auth?mode=signup" className="hover:text-white transition">
              Sign Up
            </Link>
            <a href="#features" className="hover:text-white transition">
              Features
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
