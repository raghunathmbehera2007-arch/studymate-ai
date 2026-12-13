import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Loader2,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { GlassCard } from '../components/ui/GlassCard'
import { MarkdownRenderer } from '../components/ui/MarkdownRenderer'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { generateQuestionHintAi } from '../lib/api'
import {
  getQuestionBank,
  getSavedQuestionIds,
  logActivity,
  saveQuestionBankItem,
  toggleSavedQuestion,
} from '../services/dataService'
import type { QuestionBankItem } from '../types'

export function QuestionBankPage() {
  const { user } = useAuth()
  const { showToast } = useToast()

  const [questions, setQuestions] = useState<QuestionBankItem[]>([])
  const [savedIds, setSavedIds] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [search, setSearch] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('All')
  const [unitFilter, setUnitFilter] = useState('All')
  const [marksFilter, setMarksFilter] = useState<'All' | 2 | 5 | 10>('All')
  const [savedOnly, setSavedOnly] = useState(false)

  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [aiAnswers, setAiAnswers] = useState<Record<string, string>>({})
  const [generatingId, setGeneratingId] = useState<string | null>(null)

  // Add personal question modal/drawer toggle
  const [showAddForm, setShowAddForm] = useState(false)
  const [newSubject, setNewSubject] = useState('Computer Science')
  const [newUnit, setNewUnit] = useState('Unit 1: Core Concepts')
  const [newMarks, setNewMarks] = useState<2 | 5 | 10>(5)
  const [newDiff, setNewDiff] = useState<'Easy' | 'Medium' | 'Hard'>('Medium')
  const [newQuestionText, setNewQuestionText] = useState('')
  const [newAnswerText, setNewAnswerText] = useState('')

  const loadBank = useCallback(async () => {
    if (!user) return
    setLoading(true)
    try {
      const [items, saved] = await Promise.all([
        getQuestionBank(),
        getSavedQuestionIds(user.uid),
      ])
      setQuestions(items)
      setSavedIds(saved)
    } catch {
      showToast('Failed to load question bank.', 'error')
    } finally {
      setLoading(false)
    }
  }, [user, showToast])

  useEffect(() => {
    loadBank()
  }, [loadBank])

  const subjects = useMemo(
    () => ['All', ...Array.from(new Set(questions.map((q) => q.subject)))],
    [questions]
  )

  const units = useMemo(() => {
    const pool =
      subjectFilter === 'All'
        ? questions
        : questions.filter((q) => q.subject === subjectFilter)
    return ['All', ...Array.from(new Set(pool.map((q) => q.unit)))]
  }, [questions, subjectFilter])

  const filtered = useMemo(() => {
    return questions.filter((q) => {
      if (subjectFilter !== 'All' && q.subject !== subjectFilter) return false
      if (unitFilter !== 'All' && q.unit !== unitFilter) return false
      if (marksFilter !== 'All' && q.marks !== marksFilter) return false
      if (savedOnly && !savedIds.includes(q.id)) return false
      if (
        search.trim() &&
        !q.question.toLowerCase().includes(search.toLowerCase()) &&
        !q.unit.toLowerCase().includes(search.toLowerCase())
      ) {
        return false
      }
      return true
    })
  }, [questions, subjectFilter, unitFilter, marksFilter, savedOnly, savedIds, search])

  const handleToggleSave = async (q: QuestionBankItem) => {
    if (!user) return
    const next = await toggleSavedQuestion(user.uid, q.id)
    setSavedIds(next)
    const isNowSaved = next.includes(q.id)
    showToast(
      isNowSaved
        ? 'Question bookmarked as important!'
        : 'Removed from important questions.',
      'info'
    )
    if (isNowSaved) {
      await logActivity(user.uid, {
        type: 'question',
        title: `Saved ${q.marks}-mark question`,
        detail: `${q.subject} · ${q.unit}`,
      })
    }
  }

  const handleAiHint = async (q: QuestionBankItem) => {
    setGeneratingId(q.id)
    try {
      const res = await generateQuestionHintAi({
        question: q.question,
        subject: q.subject,
        marks: q.marks,
      })
      setAiAnswers((prev) => ({ ...prev, [q.id]: res.answer }))
      setExpandedId(q.id)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to generate answer.', 'error')
    } finally {
      setGeneratingId(null)
    }
  }

  const handleAddQuestion = async (e: FormEvent) => {
    e.preventDefault()
    if (!user || !newQuestionText.trim()) return
    const item: QuestionBankItem = {
      id: `qb-${Date.now()}`,
      subject: newSubject.trim() || 'General',
      unit: newUnit.trim() || 'Unit 1',
      marks: newMarks,
      difficulty: newDiff,
      question: newQuestionText.trim(),
      modelAnswer:
        newAnswerText.trim() ||
        'Use "AI Model Answer" to generate a structured marking scheme for this question.',
      createdBy: user.email,
      createdAt: new Date().toISOString(),
    }
    await saveQuestionBankItem(item)
    setQuestions((prev) => [item, ...prev])
    setNewQuestionText('')
    setNewAnswerText('')
    setShowAddForm(false)
    showToast('Question added to Question Bank!')
  }

  return (
    <div className="space-y-6">
      {/* Filters Bar */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Subject & Unit Question Bank
            </h2>
            <p className="text-xs text-slate-400">
              Filter exam questions by subject, unit, and marks, or bookmark high-yield problems.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSavedOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                savedOnly
                  ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                  : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${savedOnly ? 'fill-amber-300' : ''}`} />
              Saved ({savedIds.length})
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Question
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search questions or units..."
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value)
              setUnitFilter('All')
            }}
            className="rounded-xl border border-white/10 bg-[#0E132F] px-3 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
          >
            {subjects.map((s) => (
              <option key={s} value={s}>
                Subject: {s}
              </option>
            ))}
          </select>

          <select
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#0E132F] px-3 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
          >
            {units.map((u) => (
              <option key={u} value={u}>
                Unit: {u}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] p-1">
            {(['All', 2, 5, 10] as const).map((m) => (
              <button
                key={String(m)}
                type="button"
                onClick={() => setMarksFilter(m)}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer ${
                  marksFilter === m
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {m === 'All' ? 'All' : `${m}M`}
              </button>
            ))}
          </div>
        </div>
      </GlassCard>

      {showAddForm && (
        <GlassCard className="p-5 sm:p-6">
          <h3 className="font-display text-base font-semibold text-white mb-4">
            Contribute Practice Question
          </h3>
          <form onSubmit={handleAddQuestion} className="grid gap-3 sm:grid-cols-4">
            <input
              type="text"
              required
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              placeholder="Subject"
              className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              required
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value)}
              placeholder="Unit (e.g., Unit 2: Optics)"
              className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white"
            />
            <select
              value={newMarks}
              onChange={(e) => setNewMarks(Number(e.target.value) as 2 | 5 | 10)}
              className="rounded-xl border border-white/10 bg-[#0E132F] px-3 py-2 text-xs text-white"
            >
              <option value={2}>2 Marks</option>
              <option value={5}>5 Marks</option>
              <option value={10}>10 Marks</option>
            </select>
            <select
              value={newDiff}
              onChange={(e) =>
                setNewDiff(e.target.value as 'Easy' | 'Medium' | 'Hard')
              }
              className="rounded-xl border border-white/10 bg-[#0E132F] px-3 py-2 text-xs text-white"
            >
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>

            <textarea
              rows={2}
              required
              value={newQuestionText}
              onChange={(e) => setNewQuestionText(e.target.value)}
              placeholder="Enter exam question..."
              className="sm:col-span-4 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs text-white"
            />
            <textarea
              rows={2}
              value={newAnswerText}
              onChange={(e) => setNewAnswerText(e.target.value)}
              placeholder="Optional model answer / key points..."
              className="sm:col-span-4 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs text-white"
            />
            <div className="sm:col-span-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-xl border border-white/15 px-4 py-2 text-xs text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Save Question
              </button>
            </div>
          </form>
        </GlassCard>
      )}

      {/* Question List */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-7 w-7 animate-spin text-violet-400" />
        </div>
      ) : filtered.length === 0 ? (
        <GlassCard className="p-10 text-center">
          <p className="text-sm text-slate-300">
            No questions match your current filters.
          </p>
        </GlassCard>
      ) : (
        <div className="space-y-4">
          {filtered.map((q) => {
            const isSaved = savedIds.includes(q.id)
            const isExpanded = expandedId === q.id
            const aiText = aiAnswers[q.id]
            return (
              <GlassCard key={q.id} className="p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="rounded-full bg-violet-500/15 border border-violet-400/25 px-2.5 py-0.5 font-semibold text-violet-200">
                        {q.subject}
                      </span>
                      <span className="text-slate-400">{q.unit}</span>
                      <span className="rounded-full bg-sky-500/15 border border-sky-400/25 px-2.5 py-0.5 font-semibold text-sky-200">
                        {q.marks} Marks
                      </span>
                      <span className="rounded-full bg-white/5 border border-white/10 px-2 py-0.5 text-slate-300">
                        {q.difficulty}
                      </span>
                    </div>
                    <p className="text-sm sm:text-base font-medium text-white leading-relaxed pt-1">
                      {q.question}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleSave(q)}
                    className={`rounded-xl border p-2.5 transition cursor-pointer shrink-0 ${
                      isSaved
                        ? 'border-amber-400/40 bg-amber-500/15 text-amber-300'
                        : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                    }`}
                    aria-label={isSaved ? 'Remove bookmark' : 'Bookmark important question'}
                  >
                    <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-amber-300' : ''}`} />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : q.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
                  >
                    {isExpanded ? (
                      <>
                        Hide Model Answer <ChevronUp className="h-3.5 w-3.5" />
                      </>
                    ) : (
                      <>
                        View Model Answer <ChevronDown className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={generatingId === q.id}
                    onClick={() => handleAiHint(q)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/30 bg-violet-500/15 px-3 py-1.5 text-xs font-semibold text-violet-200 hover:bg-violet-500/25 cursor-pointer"
                  >
                    {generatingId === q.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    AI Exam Answer
                  </button>
                </div>

                {isExpanded && (
                  <div className="mt-2 rounded-xl border border-emerald-400/20 bg-emerald-500/[0.06] p-4 space-y-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300 mb-1">
                        Curated Model Solution
                      </p>
                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                        {q.modelAnswer}
                      </p>
                    </div>

                    {aiText && (
                      <div className="pt-3 border-t border-white/10">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-violet-300 mb-1.5">
                          AI Marking Breakdown
                        </p>
                        <MarkdownRenderer content={aiText} />
                      </div>
                    )}
                  </div>
                )}
              </GlassCard>
            )
          })}
        </div>
      )}
    </div>
  )
}
