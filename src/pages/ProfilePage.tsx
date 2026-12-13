import {
  Award,
  CheckCircle2,
  Download,
  Flame,
  KeyRound,
  Loader2,
  Save,
  Shield,
  Sparkles,
  Trophy,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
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
  getDoubtThreads,
  getQuizAttempts,
  getSmartNotes,
  getSubjects,
} from '../services/dataService'
import type { QuizAttempt, SmartNote, StudySubject } from '../types'

export function ProfilePage() {
  const { user, updateCurrentUser, requestPasswordReset } = useAuth()
  const { showToast } = useToast()

  const [name, setName] = useState(user?.name || '')
  const [targetCourse, setTargetCourse] = useState(user?.targetCourse || '')
  const [bio, setBio] = useState(user?.bio || '')
  const [dailyGoalHours, setDailyGoalHours] = useState(user?.dailyGoalHours || 3)
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    user?.notificationsEnabled ?? true
  )
  const [weeklyDigestEnabled, setWeeklyDigestEnabled] = useState(
    user?.weeklyDigestEnabled ?? true
  )
  const [saving, setSaving] = useState(false)

  const [subjects, setSubjects] = useState<StudySubject[]>([])
  const [notes, setNotes] = useState<SmartNote[]>([])
  const [quizzes, setQuizzes] = useState<QuizAttempt[]>([])
  const [doubtCount, setDoubtCount] = useState(0)

  const loadStats = useCallback(async () => {
    if (!user) return
    const [subData, noteData, quizData, threadData] = await Promise.all([
      getSubjects(user.uid),
      getSmartNotes(user.uid),
      getQuizAttempts(user.uid),
      getDoubtThreads(user.uid),
    ])
    setSubjects(subData)
    setNotes(noteData)
    setQuizzes(quizData)
    setDoubtCount(threadData.length)
  }, [user])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  const avgQuizScore = useMemo(() => {
    if (quizzes.length === 0) return 0
    return Math.round(
      quizzes.reduce((acc, q) => acc + q.scorePercent, 0) / quizzes.length
    )
  }, [quizzes])

  const achievements = useMemo(() => {
    const completedChapters = subjects.reduce(
      (acc, s) => acc + s.chapters.filter((c) => c.completed).length,
      0
    )
    return [
      {
        title: 'Curiosity Spark',
        desc: 'Asked at least 1 question in AI Doubt Solver',
        unlocked: doubtCount >= 1,
      },
      {
        title: 'PDF Synthesizer',
        desc: 'Created Smart Notes from study material',
        unlocked: notes.length >= 1,
      },
      {
        title: 'Quiz Challenger',
        desc: 'Completed 2 or more timed quizzes',
        unlocked: quizzes.length >= 2,
      },
      {
        title: 'High Achiever',
        desc: 'Reached 80%+ average quiz accuracy',
        unlocked: avgQuizScore >= 80,
      },
      {
        title: 'Dedicated Scholar',
        desc: 'Logged 10+ total study hours',
        unlocked: (user?.totalStudyHours || 0) >= 10,
      },
      {
        title: 'Syllabus Finisher',
        desc: 'Completed 5+ chapters in Study Planner',
        unlocked: completedChapters >= 5,
      },
    ]
  }, [doubtCount, notes.length, quizzes.length, avgQuizScore, user?.totalStudyHours, subjects])

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await updateCurrentUser({
        name: name.trim() || user?.name,
        targetCourse: targetCourse.trim(),
        bio: bio.trim(),
        dailyGoalHours: Math.max(1, Number(dailyGoalHours) || 3),
        notificationsEnabled,
        weeklyDigestEnabled,
      })
      showToast('Profile and settings saved!')
    } catch {
      showToast('Failed to save profile.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordReset = async () => {
    if (!user?.email) return
    try {
      const msg = await requestPasswordReset(user.email)
      showToast(msg, 'info')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Reset failed.', 'error')
    }
  }

  const handleExportData = () => {
    const payload = {
      profile: user,
      subjects,
      notes,
      quizzes,
      exportedAt: new Date().toISOString(),
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `studymate-backup-${user?.name?.toLowerCase().replace(/\s+/g, '-') || 'student'}.json`
    a.click()
    URL.revokeObjectURL(url)
    showToast('Exported your learning data (.json)!')
  }

  const chartData = subjects.map((s) => ({
    name: s.name,
    hours: s.completedHours,
  }))

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Personal Info & Settings */}
        <GlassCard className="lg:col-span-6 p-6 space-y-5">
          <div className="flex items-center gap-4 border-b border-white/10 pb-4">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-violet-500 to-sky-500 flex items-center justify-center text-lg font-bold text-white shadow-lg">
              {(user?.name || 'S')
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                {user?.name}
              </h2>
              <p className="text-xs text-slate-400">{user?.email}</p>
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-violet-500/15 border border-violet-400/25 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-violet-200">
                <Shield className="h-3 w-3" /> {user?.role}
              </span>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-violet-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Daily Goal (Hours)
                </label>
                <input
                  type="number"
                  min={1}
                  max={16}
                  step={0.5}
                  value={dailyGoalHours}
                  onChange={(e) => setDailyGoalHours(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-violet-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Course / Target Exam
              </label>
              <input
                type="text"
                value={targetCourse}
                onChange={(e) => setTargetCourse(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-violet-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Learning Bio
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs text-slate-200 focus:border-violet-400 focus:outline-none"
              />
            </div>

            {/* Account Settings */}
            <div className="space-y-2.5 pt-2 border-t border-white/10">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Account Settings
              </p>
              <label className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs text-slate-200 cursor-pointer">
                <span>Daily Study & Deadline Reminders</span>
                <input
                  type="checkbox"
                  checked={notificationsEnabled}
                  onChange={(e) => setNotificationsEnabled(e.target.checked)}
                  className="accent-violet-500 h-4 w-4"
                />
              </label>
              <label className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs text-slate-200 cursor-pointer">
                <span>Weekly Progress Summary Digest</span>
                <input
                  type="checkbox"
                  checked={weeklyDigestEnabled}
                  onChange={(e) => setWeeklyDigestEnabled(e.target.checked)}
                  className="accent-violet-500 h-4 w-4"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 px-5 py-2.5 text-xs font-semibold text-white hover:brightness-110 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Profile & Settings
              </button>

              <button
                type="button"
                onClick={handlePasswordReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                <KeyRound className="h-3.5 w-3.5" /> Reset Password
              </button>

              <button
                type="button"
                onClick={handleExportData}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> Export JSON
              </button>
            </div>
          </form>
        </GlassCard>

        {/* Learning Statistics & Achievements */}
        <div className="lg:col-span-6 space-y-6">
          <GlassCard className="p-6 space-y-4">
            <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-300" />
              Learning Statistics
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <p className="text-[11px] text-slate-400">Study Hours</p>
                <p className="font-display text-xl font-bold text-white mt-1">
                  {user?.totalStudyHours || 0}h
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <p className="text-[11px] text-slate-400">Streak</p>
                <p className="font-display text-xl font-bold text-amber-300 mt-1 flex items-center gap-1">
                  <Flame className="h-4 w-4" /> {user?.streakDays || 1}d
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <p className="text-[11px] text-slate-400">Quiz Avg</p>
                <p className="font-display text-xl font-bold text-emerald-300 mt-1">
                  {avgQuizScore}%
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <p className="text-[11px] text-slate-400">Notes & Doubts</p>
                <p className="font-display text-xl font-bold text-sky-300 mt-1">
                  {notes.length + doubtCount}
                </p>
              </div>
            </div>

            <div className="h-48 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F1636',
                      borderColor: 'rgba(139,92,246,0.35)',
                      borderRadius: '12px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="hours" name="Completed Hrs" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>

          <GlassCard className="p-6 space-y-4">
            <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-300" />
              Achievements & Milestones
            </h3>

            <div className="grid gap-3 sm:grid-cols-2">
              {achievements.map((ach) => (
                <div
                  key={ach.title}
                  className={`rounded-xl border p-3.5 flex items-start gap-3 ${
                    ach.unlocked
                      ? 'border-amber-400/35 bg-amber-500/10'
                      : 'border-white/10 bg-white/[0.02] opacity-55'
                  }`}
                >
                  <div
                    className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                      ach.unlocked ? 'bg-amber-500/20 text-amber-300' : 'bg-white/5 text-slate-500'
                    }`}
                  >
                    {ach.unlocked ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Award className="h-4 w-4" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white">{ach.title}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{ach.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  )
}
