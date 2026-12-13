import {
  BookMarked,
  FileText,
  Loader2,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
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
  deleteQuestionBankItem,
  deleteStudyResource,
  deleteUserRecord,
  getAllQuizAttemptsCount,
  getQuestionBank,
  getStudyResources,
  listAllUsers,
  saveQuestionBankItem,
  saveStudyResource,
  saveUserProfile,
} from '../services/dataService'
import type { QuestionBankItem, StudyResource, UserProfile } from '../types'

type AdminTab = 'students' | 'resources' | 'questions'

export function AdminDashboardPage() {
  const { user } = useAuth()
  const { showToast } = useToast()

  const [tab, setTab] = useState<AdminTab>('students')
  const [loading, setLoading] = useState(true)
  const [students, setStudents] = useState<UserProfile[]>([])
  const [resources, setResources] = useState<StudyResource[]>([])
  const [questions, setQuestions] = useState<QuestionBankItem[]>([])
  const [quizCount, setQuizCount] = useState(0)
  const [searchUser, setSearchUser] = useState('')

  // Add resource state
  const [resTitle, setResTitle] = useState('')
  const [resSubject, setResSubject] = useState('Computer Science')
  const [resType, setResType] = useState<'PDF Guide' | 'Formula Sheet' | 'Revision Pack'>('PDF Guide')
  const [resDesc, setResDesc] = useState('')
  const [resContent, setResContent] = useState('')

  // Add question state
  const [qSubject, setQSubject] = useState('Computer Science')
  const [qUnit, setQUnit] = useState('Unit 1: Core Concepts')
  const [qMarks, setQMarks] = useState<2 | 5 | 10>(5)
  const [qDifficulty, setQDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium')
  const [qPrompt, setQPrompt] = useState('')
  const [qAnswer, setQAnswer] = useState('')

  const loadAdminData = useCallback(async () => {
    setLoading(true)
    try {
      const [uList, rList, qList, totalQuizzes] = await Promise.all([
        listAllUsers(),
        getStudyResources(),
        getQuestionBank(),
        getAllQuizAttemptsCount(),
      ])
      setStudents(uList)
      setResources(rList)
      setQuestions(qList)
      setQuizCount(totalQuizzes)
    } catch {
      showToast('Failed to load platform admin data.', 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    loadAdminData()
  }, [loadAdminData])

  const platformStats = useMemo(() => {
    const totalHours = students.reduce((acc, s) => acc + (s.totalStudyHours || 0), 0)
    const activeCount = students.filter((s) => s.status === 'active').length
    return {
      totalUsers: students.length,
      activeCount,
      totalHours: Number(totalHours.toFixed(1)),
      publishedResources: resources.filter((r) => r.published).length,
      totalQuestions: questions.length,
      quizCount,
    }
  }, [students, resources, questions, quizCount])

  const subjectChartData = useMemo(() => {
    const map: Record<string, { subject: string; questions: number; resources: number }> = {}
    questions.forEach((q) => {
      map[q.subject] = map[q.subject] || { subject: q.subject, questions: 0, resources: 0 }
      map[q.subject].questions += 1
    })
    resources.forEach((r) => {
      map[r.subject] = map[r.subject] || { subject: r.subject, questions: 0, resources: 0 }
      map[r.subject].resources += 1
    })
    return Object.values(map)
  }, [questions, resources])

  const filteredStudents = useMemo(
    () =>
      students.filter(
        (s) =>
          s.name.toLowerCase().includes(searchUser.toLowerCase()) ||
          s.email.toLowerCase().includes(searchUser.toLowerCase())
      ),
    [students, searchUser]
  )

  const handleToggleUserStatus = async (target: UserProfile) => {
    if (target.uid === user?.uid) {
      showToast('You cannot suspend your own active admin account.', 'error')
      return
    }
    const updated: UserProfile = {
      ...target,
      status: target.status === 'active' ? 'suspended' : 'active',
    }
    setStudents((prev) => prev.map((s) => (s.uid === target.uid ? updated : s)))
    await saveUserProfile(updated)
    showToast(`${target.name} is now ${updated.status}.`, 'info')
  }

  const handleToggleUserRole = async (target: UserProfile) => {
    if (target.uid === user?.uid) {
      showToast('You cannot demote your own current session.', 'error')
      return
    }
    const updated: UserProfile = {
      ...target,
      role: target.role === 'admin' ? 'student' : 'admin',
    }
    setStudents((prev) => prev.map((s) => (s.uid === target.uid ? updated : s)))
    await saveUserProfile(updated)
    showToast(`${target.name} role updated to ${updated.role}.`)
  }

  const handleDeleteUser = async (target: UserProfile) => {
    if (target.uid === user?.uid) {
      showToast('Cannot delete your own account from here.', 'error')
      return
    }
    setStudents((prev) => prev.filter((s) => s.uid !== target.uid))
    await deleteUserRecord(target.uid)
    showToast(`Removed user ${target.name}.`, 'info')
  }

  const handleAddResource = async (e: FormEvent) => {
    e.preventDefault()
    if (!resTitle.trim() || !resContent.trim()) return
    const item: StudyResource = {
      id: `res-${Date.now()}`,
      title: resTitle.trim(),
      subject: resSubject.trim() || 'General',
      type: resType,
      description: resDesc.trim() || 'Curated official study guide.',
      content: resContent.trim(),
      published: true,
      uploadedBy: user?.name || 'Admin',
      createdAt: new Date().toISOString(),
    }
    await saveStudyResource(item)
    setResources((prev) => [item, ...prev])
    setResTitle('')
    setResDesc('')
    setResContent('')
    showToast('Study resource published to student workspace!')
  }

  const handleToggleResourcePublish = async (res: StudyResource) => {
    const updated = { ...res, published: !res.published }
    setResources((prev) => prev.map((r) => (r.id === res.id ? updated : r)))
    await saveStudyResource(updated)
    showToast(updated.published ? 'Resource published.' : 'Resource moved to draft.', 'info')
  }

  const handleDeleteResource = async (id: string) => {
    setResources((prev) => prev.filter((r) => r.id !== id))
    await deleteStudyResource(id)
    showToast('Resource deleted.', 'info')
  }

  const handleAddQuestion = async (e: FormEvent) => {
    e.preventDefault()
    if (!qPrompt.trim() || !qAnswer.trim()) return
    const item: QuestionBankItem = {
      id: `qb-${Date.now()}`,
      subject: qSubject.trim() || 'General',
      unit: qUnit.trim() || 'Unit 1',
      marks: qMarks,
      difficulty: qDifficulty,
      question: qPrompt.trim(),
      modelAnswer: qAnswer.trim(),
      createdBy: user?.email || 'admin@studymate.ai',
      createdAt: new Date().toISOString(),
    }
    await saveQuestionBankItem(item)
    setQuestions((prev) => [item, ...prev])
    setQPrompt('')
    setQAnswer('')
    showToast('Question published to Question Bank!')
  }

  const handleDeleteQuestion = async (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id))
    await deleteQuestionBankItem(id)
    showToast('Question deleted.', 'info')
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
      {/* Platform KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <GlassCard className="p-5">
          <p className="text-xs text-slate-400">Total Registered Users</p>
          <p className="font-display text-3xl font-bold text-white mt-2">
            {platformStats.totalUsers}
          </p>
          <p className="text-xs text-emerald-300 mt-1">
            {platformStats.activeCount} active accounts
          </p>
        </GlassCard>

        <GlassCard className="p-5">
          <p className="text-xs text-slate-400">Platform Study Hours</p>
          <p className="font-display text-3xl font-bold text-white mt-2">
            {platformStats.totalHours}h
          </p>
          <p className="text-xs text-violet-300 mt-1">
            {platformStats.quizCount} quizzes completed
          </p>
        </GlassCard>

        <GlassCard className="p-5">
          <p className="text-xs text-slate-400">Published Study Resources</p>
          <p className="font-display text-3xl font-bold text-white mt-2">
            {platformStats.publishedResources}
          </p>
          <p className="text-xs text-sky-300 mt-1">
            {resources.length} total items
          </p>
        </GlassCard>

        <GlassCard className="p-5">
          <p className="text-xs text-slate-400">Question Bank Repository</p>
          <p className="font-display text-3xl font-bold text-white mt-2">
            {platformStats.totalQuestions}
          </p>
          <p className="text-xs text-amber-300 mt-1">2M, 5M & 10M curated sets</p>
        </GlassCard>
      </div>

      {/* Platform Chart */}
      <GlassCard className="p-5 sm:p-6">
        <h3 className="font-display text-base font-semibold text-white mb-4">
          Content Coverage by Subject
        </h3>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={subjectChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
              <XAxis dataKey="subject" stroke="#94a3b8" fontSize={12} />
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
              <Bar dataKey="questions" name="Questions" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
              <Bar dataKey="resources" name="Study Resources" fill="#38BDF8" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      {/* Management Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'students', label: 'Manage Students', icon: Users },
            { id: 'resources', label: 'Manage Study Resources', icon: FileText },
            { id: 'questions', label: 'Manage Question Banks', icon: BookMarked },
          ] as const
        ).map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition cursor-pointer ${
                tab === item.id
                  ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-600/25'
                  : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          )
        })}
      </div>

      {/* Tab 1: Students */}
      {tab === 'students' && (
        <GlassCard className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-base font-semibold text-white">
              Registered Students & Accounts
            </h3>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchUser}
                onChange={(e) => setSearchUser(e.target.value)}
                placeholder="Search name or email..."
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="pb-3 font-medium">User</th>
                  <th className="pb-3 font-medium">Course</th>
                  <th className="pb-3 font-medium">Study Hours</th>
                  <th className="pb-3 font-medium">Role</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filteredStudents.map((s) => (
                  <tr key={s.uid} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-white">{s.name}</p>
                      <p className="text-[11px] text-slate-400">{s.email}</p>
                    </td>
                    <td className="py-3 pr-4 text-slate-300">{s.targetCourse}</td>
                    <td className="py-3 pr-4 text-slate-200">{s.totalStudyHours}h</td>
                    <td className="py-3 pr-4">
                      <button
                        type="button"
                        onClick={() => handleToggleUserRole(s)}
                        className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium capitalize text-violet-200 hover:bg-white/10 cursor-pointer"
                      >
                        {s.role}
                      </button>
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          s.status === 'active'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-rose-500/15 text-rose-300'
                        }`}
                      >
                        {s.status === 'active' ? (
                          <ShieldCheck className="h-3 w-3" />
                        ) : (
                          <ShieldAlert className="h-3 w-3" />
                        )}
                        {s.status}
                      </span>
                    </td>
                    <td className="py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => handleToggleUserStatus(s)}
                        className="rounded-lg border border-white/15 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-white/10 cursor-pointer"
                      >
                        {s.status === 'active' ? 'Suspend' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteUser(s)}
                        className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                        aria-label={`Delete ${s.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {/* Tab 2: Study Resources */}
      {tab === 'resources' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <GlassCard className="lg:col-span-5 p-5 sm:p-6 h-fit">
            <h3 className="font-display text-base font-semibold text-white mb-4">
              Publish Study Resource
            </h3>
            <form onSubmit={handleAddResource} className="space-y-3">
              <input
                type="text"
                required
                value={resTitle}
                onChange={(e) => setResTitle(e.target.value)}
                placeholder="Resource Title"
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={resSubject}
                  onChange={(e) => setResSubject(e.target.value)}
                  placeholder="Subject"
                  className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white"
                />
                <select
                  value={resType}
                  onChange={(e) =>
                    setResType(
                      e.target.value as 'PDF Guide' | 'Formula Sheet' | 'Revision Pack'
                    )
                  }
                  className="rounded-xl border border-white/10 bg-[#0E132F] px-3 py-2 text-xs text-white"
                >
                  <option value="PDF Guide">PDF Guide</option>
                  <option value="Formula Sheet">Formula Sheet</option>
                  <option value="Revision Pack">Revision Pack</option>
                </select>
              </div>
              <input
                type="text"
                value={resDesc}
                onChange={(e) => setResDesc(e.target.value)}
                placeholder="Short summary description"
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white"
              />
              <textarea
                rows={4}
                required
                value={resContent}
                onChange={(e) => setResContent(e.target.value)}
                placeholder="Full resource content (available in Smart Notes)..."
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs text-white"
              />
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 py-2.5 text-xs font-semibold text-white cursor-pointer"
              >
                <Plus className="h-4 w-4" /> Publish Resource
              </button>
            </form>
          </GlassCard>

          <GlassCard className="lg:col-span-7 p-5 sm:p-6 space-y-3">
            <h3 className="font-display text-base font-semibold text-white mb-2">
              Resource Catalog ({resources.length})
            </h3>
            {resources.map((res) => (
              <div
                key={res.id}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-4 flex items-start justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="text-violet-300 font-semibold">{res.subject}</span>
                    <span className="text-slate-500">·</span>
                    <span className="text-sky-300">{res.type}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        res.published
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-slate-500/20 text-slate-300'
                      }`}
                    >
                      {res.published ? 'Published' : 'Draft'}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-white mt-1">{res.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{res.description}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleResourcePublish(res)}
                    className="rounded-lg border border-white/15 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-white/10 cursor-pointer"
                  >
                    {res.published ? 'Unpublish' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteResource(res.id)}
                    className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                    aria-label="Delete resource"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </GlassCard>
        </div>
      )}

      {/* Tab 3: Question Bank */}
      {tab === 'questions' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <GlassCard className="lg:col-span-5 p-5 sm:p-6 h-fit">
            <h3 className="font-display text-base font-semibold text-white mb-4">
              Add Official Bank Question
            </h3>
            <form onSubmit={handleAddQuestion} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={qSubject}
                  onChange={(e) => setQSubject(e.target.value)}
                  placeholder="Subject"
                  className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  required
                  value={qUnit}
                  onChange={(e) => setQUnit(e.target.value)}
                  placeholder="Unit"
                  className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={qMarks}
                  onChange={(e) => setQMarks(Number(e.target.value) as 2 | 5 | 10)}
                  className="rounded-xl border border-white/10 bg-[#0E132F] px-3 py-2 text-xs text-white"
                >
                  <option value={2}>2 Marks</option>
                  <option value={5}>5 Marks</option>
                  <option value={10}>10 Marks</option>
                </select>
                <select
                  value={qDifficulty}
                  onChange={(e) =>
                    setQDifficulty(e.target.value as 'Easy' | 'Medium' | 'Hard')
                  }
                  className="rounded-xl border border-white/10 bg-[#0E132F] px-3 py-2 text-xs text-white"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
              <textarea
                rows={3}
                required
                value={qPrompt}
                onChange={(e) => setQPrompt(e.target.value)}
                placeholder="Question prompt..."
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs text-white"
              />
              <textarea
                rows={3}
                required
                value={qAnswer}
                onChange={(e) => setQAnswer(e.target.value)}
                placeholder="Model answer..."
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs text-white"
              />
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 py-2.5 text-xs font-semibold text-white cursor-pointer"
              >
                <Plus className="h-4 w-4" /> Add to Question Bank
              </button>
            </form>
          </GlassCard>

          <GlassCard className="lg:col-span-7 p-5 sm:p-6 space-y-3">
            <h3 className="font-display text-base font-semibold text-white mb-2">
              Curated Questions ({questions.length})
            </h3>
            {questions.map((q) => (
              <div
                key={q.id}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-4 flex items-start justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap gap-2 text-[11px]">
                    <span className="text-violet-300 font-semibold">{q.subject}</span>
                    <span className="text-slate-400">{q.unit}</span>
                    <span className="text-sky-300 font-semibold">{q.marks} Marks</span>
                  </div>
                  <p className="text-sm text-white mt-1">{q.question}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteQuestion(q.id)}
                  className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20 cursor-pointer shrink-0"
                  aria-label="Delete question"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </GlassCard>
        </div>
      )}
    </div>
  )
}
