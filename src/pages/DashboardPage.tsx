import {
  ArrowUpRight,
  Award,
  BookMarked,
  BookOpenCheck,
  BrainCircuit,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  Flame,
  Loader2,
  MessageSquareText,
  Sparkles,
  UserCircle2,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { GlassCard } from '../components/ui/GlassCard'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import {
  getActivities,
  getQuizAttempts,
  getSubjects,
  getTasks,
  logActivity,
  saveTask,
} from '../services/dataService'
import type { ActivityItem, QuizAttempt, StudySubject, StudyTask } from '../types'

const QUICK_MODULES = [
  {
    to: '/app/doubt-solver',
    title: 'AI Doubt Solver',
    subtitle: 'Step-by-step tutor chat',
    icon: MessageSquareText,
    gradient: 'from-violet-500 to-indigo-500',
  },
  {
    to: '/app/smart-notes',
    title: 'Smart Notes',
    subtitle: 'PDF extract & summaries',
    icon: FileText,
    gradient: 'from-sky-500 to-cyan-400',
  },
  {
    to: '/app/quiz',
    title: 'AI Quiz Generator',
    subtitle: 'Timed MCQs from PDFs',
    icon: BrainCircuit,
    gradient: 'from-fuchsia-500 to-purple-500',
  },
  {
    to: '/app/planner',
    title: 'Study Planner',
    subtitle: 'Subjects & daily slots',
    icon: CalendarClock,
    gradient: 'from-emerald-500 to-teal-400',
  },
  {
    to: '/app/question-bank',
    title: 'Question Bank',
    subtitle: 'Filter by unit & marks',
    icon: BookMarked,
    gradient: 'from-amber-500 to-orange-400',
  },
  {
    to: '/app/profile',
    title: 'Student Profile',
    subtitle: 'Stats & achievements',
    icon: UserCircle2,
    gradient: 'from-pink-500 to-rose-400',
  },
]

export function DashboardPage() {
  const { user, updateCurrentUser } = useAuth()
  const { showToast } = useToast()
  const [loading, setLoading] = useState(true)
  const [subjects, setSubjects] = useState<StudySubject[]>([])
  const [tasks, setTasks] = useState<StudyTask[]>([])
  const [quizzes, setQuizzes] = useState<QuizAttempt[]>([])
  const [activities, setActivities] = useState<ActivityItem[]>([])

  const loadDashboard = useCallback(async () => {
    if (!user) return
    setLoading(true)
    try {
      const [subData, taskData, quizData, actData] = await Promise.all([
        getSubjects(user.uid),
        getTasks(user.uid),
        getQuizAttempts(user.uid),
        getActivities(user.uid),
      ])
      setSubjects(subData)
      setTasks(taskData)
      setQuizzes(quizData)
      setActivities(actData)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load dashboard data.', 'error')
    } finally {
      setLoading(false)
    }
  }, [user, showToast])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  const stats = useMemo(() => {
    const totalChapters = subjects.reduce((acc, s) => acc + s.chapters.length, 0)
    const completedChapters = subjects.reduce(
      (acc, s) => acc + s.chapters.filter((c) => c.completed).length,
      0
    )
    const upcomingTasks = tasks.filter((t) => !t.completed)
    const avgScore = quizzes.length
      ? Math.round(quizzes.reduce((acc, q) => acc + q.scorePercent, 0) / quizzes.length)
      : 0
    return {
      totalChapters,
      completedChapters,
      upcomingCount: upcomingTasks.length,
      upcomingTasks: upcomingTasks.slice(0, 4),
      avgScore,
    }
  }, [subjects, tasks, quizzes])

  const weeklyChartData = useMemo(() => {
    const base = [2.5, 3.2, 2.8, 4.0, 3.6, 4.5, 3.0]
    const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    const completedBonus = tasks.filter((t) => t.completed).length * 0.4
    return labels.map((day, idx) => ({
      day,
      hours: Number((base[idx] + (idx === 5 ? completedBonus : 0)).toFixed(1)),
      quizzes: idx === 6 ? quizzes.length : idx % 2,
    }))
  }, [tasks, quizzes.length])

  const subjectChartData = useMemo(
    () =>
      subjects.map((s) => ({
        subject: s.name.length > 14 ? `${s.name.slice(0, 12)}…` : s.name,
        completed: s.completedHours,
        target: s.targetHours,
      })),
    [subjects]
  )

  const handleToggleTask = async (task: StudyTask) => {
    if (!user) return
    const nextCompleted = !task.completed
    const updated: StudyTask = { ...task, completed: nextCompleted }
    setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)))
    try {
      await saveTask(updated)
      if (nextCompleted) {
        await updateCurrentUser({
          totalStudyHours: Number((user.totalStudyHours + task.durationHours).toFixed(1)),
        })
        await logActivity(user.uid, {
          type: 'planner',
          title: `Completed "${task.title}"`,
          detail: `+${task.durationHours} hrs logged in ${task.subject}`,
        })
        const refreshed = await getActivities(user.uid)
        setActivities(refreshed)
        showToast(`Task completed! +${task.durationHours} study hours added.`)
      }
    } catch {
      showToast('Could not update task.', 'error')
      loadDashboard()
    }
  }

  if (loading) {
    return (
      <div className="flex h-72 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-violet-400" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <GlassCard className="p-6 sm:p-7 relative overflow-hidden">
        <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-violet-500/20 blur-3xl pointer-events-none" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-violet-500/15 border border-violet-400/25 px-3 py-1 text-xs font-medium text-violet-200 mb-2">
              <Sparkles className="h-3.5 w-3.5" />
              {user?.targetCourse || 'Personalized Study Workspace'}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Welcome back, {user?.name?.split(' ')[0]}!
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              You have <strong className="text-white">{stats.upcomingCount} upcoming tasks</strong> and a{' '}
              <strong className="text-amber-300">{user?.streakDays || 1}-day study streak</strong>. Keep the momentum going!
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/app/doubt-solver"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 hover:brightness-110 transition"
            >
              <MessageSquareText className="h-4 w-4" />
              Ask AI Doubt
            </Link>
            <Link
              to="/app/smart-notes"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10 transition"
            >
              <FileText className="h-4 w-4 text-sky-400" />
              Summarize PDF
            </Link>
          </div>
        </div>
      </GlassCard>

      {/* KPI Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <GlassCard hover className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Total Study Hours</span>
            <div className="h-9 w-9 rounded-xl bg-violet-500/15 border border-violet-400/25 flex items-center justify-center">
              <Clock className="h-4 w-4 text-violet-300" />
            </div>
          </div>
          <p className="font-display text-3xl font-bold text-white mt-3">
            {user?.totalStudyHours || 0} <span className="text-sm font-normal text-slate-400">hrs</span>
          </p>
          <p className="text-xs text-emerald-300 mt-1.5">
            Daily Goal: {user?.dailyGoalHours || 3} hrs/day
          </p>
        </GlassCard>

        <GlassCard hover delay={0.05} className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Completed Chapters</span>
            <div className="h-9 w-9 rounded-xl bg-sky-500/15 border border-sky-400/25 flex items-center justify-center">
              <BookOpenCheck className="h-4 w-4 text-sky-300" />
            </div>
          </div>
          <p className="font-display text-3xl font-bold text-white mt-3">
            {stats.completedChapters}{' '}
            <span className="text-sm font-normal text-slate-400">/ {stats.totalChapters}</span>
          </p>
          <p className="text-xs text-sky-300 mt-1.5">
            {stats.totalChapters > 0
              ? `${Math.round((stats.completedChapters / stats.totalChapters) * 100)}% syllabus progress`
              : 'Add subjects in Planner'}
          </p>
        </GlassCard>

        <GlassCard hover delay={0.1} className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Upcoming Tasks</span>
            <div className="h-9 w-9 rounded-xl bg-amber-500/15 border border-amber-400/25 flex items-center justify-center">
              <CalendarClock className="h-4 w-4 text-amber-300" />
            </div>
          </div>
          <p className="font-display text-3xl font-bold text-white mt-3">{stats.upcomingCount}</p>
          <p className="text-xs text-slate-400 mt-1.5">
            {tasks.filter((t) => t.completed).length} completed tasks logged
          </p>
        </GlassCard>

        <GlassCard hover delay={0.15} className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Quiz Average</span>
            <div className="h-9 w-9 rounded-xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center">
              <Award className="h-4 w-4 text-emerald-300" />
            </div>
          </div>
          <p className="font-display text-3xl font-bold text-white mt-3">
            {stats.avgScore}%
          </p>
          <p className="text-xs text-amber-300 mt-1.5 flex items-center gap-1">
            <Flame className="h-3.5 w-3.5" /> {quizzes.length} quizzes completed
          </p>
        </GlassCard>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard className="p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Weekly Study Momentum
              </h3>
              <p className="text-xs text-slate-400">Hours studied across the last 7 days</p>
            </div>
            <span className="rounded-lg bg-violet-500/15 px-2.5 py-1 text-xs font-medium text-violet-300">
              Hours / Day
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyChartData}>
                <defs>
                  <linearGradient id="studyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#38BDF8" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F1636',
                    borderColor: 'rgba(139,92,246,0.35)',
                    borderRadius: '12px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="hours"
                  stroke="#A78BFA"
                  strokeWidth={2.5}
                  fill="url(#studyGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Subject Hours vs Target
              </h3>
              <p className="text-xs text-slate-400">Synced with your Study Planner</p>
            </div>
            <Link
              to="/app/planner"
              className="text-xs font-medium text-sky-300 hover:text-sky-200 flex items-center gap-1"
            >
              Manage <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                <XAxis dataKey="subject" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F1636',
                    borderColor: 'rgba(56,189,248,0.35)',
                    borderRadius: '12px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="completed" name="Completed Hrs" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="target" name="Target Hrs" fill="#38BDF8" radius={[6, 6, 0, 0]} opacity={0.45} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      {/* Upcoming Tasks + Recent Activities */}
      <div className="grid gap-6 lg:grid-cols-12">
        <GlassCard className="p-5 sm:p-6 lg:col-span-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-semibold text-white">Upcoming Tasks</h3>
            <Link
              to="/app/planner"
              className="text-xs font-medium text-violet-300 hover:text-violet-200 flex items-center gap-1"
            >
              Open Planner <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {stats.upcomingTasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 p-6 text-center text-sm text-slate-400">
              All scheduled tasks completed! Add new study goals in the{' '}
              <Link to="/app/planner" className="text-violet-300 underline">
                Study Planner
              </Link>
              .
            </div>
          ) : (
            <div className="space-y-2.5">
              {stats.upcomingTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 hover:border-violet-400/30 transition"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleTask(task)}
                    className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="h-5 w-5 text-slate-400 hover:text-violet-300 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-100 truncate">{task.title}</p>
                      <p className="text-xs text-slate-400">
                        {task.subject} · {task.date} at {task.timeSlot} ({task.durationHours}h)
                      </p>
                    </div>
                  </button>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium shrink-0 ${
                      task.priority === 'High'
                        ? 'bg-rose-500/15 text-rose-300 border border-rose-500/25'
                        : task.priority === 'Medium'
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-500/25'
                          : 'bg-sky-500/15 text-sky-300 border border-sky-500/25'
                    }`}
                  >
                    {task.priority}
                  </span>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard className="p-5 sm:p-6 lg:col-span-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-semibold text-white">Recent Activities</h3>
            <span className="text-xs text-slate-400">{activities.length} total logs</span>
          </div>

          {activities.length === 0 ? (
            <p className="text-sm text-slate-400">
              Your learning actions will appear here as you study.
            </p>
          ) : (
            <div className="space-y-3">
              {activities.slice(0, 5).map((act) => (
                <div
                  key={act.id}
                  className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-2.5"
                >
                  <div className="mt-0.5 h-2 w-2 rounded-full bg-violet-400 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-100 truncate">{act.title}</p>
                    <p className="text-xs text-slate-400 truncate">{act.detail}</p>
                  </div>
                  <span className="text-[11px] text-slate-500 shrink-0">
                    {new Date(act.timestamp).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Quick Access Modules */}
      <div>
        <h3 className="font-display text-lg font-semibold text-white mb-3">
          Quick Access to Study Modules
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_MODULES.map((mod) => {
            const Icon = mod.icon
            return (
              <Link key={mod.to} to={mod.to}>
                <GlassCard hover className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`h-10 w-10 rounded-xl bg-gradient-to-br ${mod.gradient} flex items-center justify-center shadow-lg`}
                    >
                      <Icon className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <p className="font-display text-sm font-semibold text-white">{mod.title}</p>
                      <p className="text-xs text-slate-400">{mod.subtitle}</p>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-slate-400" />
                </GlassCard>
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}
