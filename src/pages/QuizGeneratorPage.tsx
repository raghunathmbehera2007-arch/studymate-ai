import {
  Award,
  BrainCircuit,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileUp,
  Flag,
  Loader2,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react'
import { useLocation } from 'react-router-dom'
import { GlassCard } from '../components/ui/GlassCard'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { generateQuizAi } from '../lib/api'
import { extractTextFromPdf } from '../lib/pdf'
import {
  getQuizAttempts,
  getSmartNotes,
  logActivity,
  saveQuizAttempt,
} from '../services/dataService'
import type { QuizAttempt, QuizQuestion, SmartNote } from '../types'

type QuizStage = 'setup' | 'active' | 'results'

export function QuizGeneratorPage() {
  const { user, updateCurrentUser } = useAuth()
  const { showToast } = useToast()
  const location = useLocation()
  const passedNote = (location.state as { note?: SmartNote } | null)?.note

  const [stage, setStage] = useState<QuizStage>('setup')
  const [notes, setNotes] = useState<SmartNote[]>([])
  const [history, setHistory] = useState<QuizAttempt[]>([])

  // Setup state
  const [topic, setTopic] = useState(passedNote?.title || 'Graph Algorithms & Complexity')
  const [subject, setSubject] = useState(passedNote?.subject || 'Computer Science')
  const [sourceText, setSourceText] = useState(
    passedNote ? `${passedNote.summary}\n${passedNote.importantPoints.join('\n')}` : ''
  )
  const [pdfName, setPdfName] = useState('')
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium')
  const [questionCount, setQuestionCount] = useState(5)
  const [timerMinutes, setTimerMinutes] = useState(5)
  const [extracting, setExtracting] = useState(false)
  const [generating, setGenerating] = useState(false)

  // Active quiz state
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({})
  const [flagged, setFlagged] = useState<Record<string, boolean>>({})
  const [secondsLeft, setSecondsLeft] = useState(300)
  const [quizStartEpoch, setQuizStartEpoch] = useState(0)

  // Results state
  const [latestAttempt, setLatestAttempt] = useState<QuizAttempt | null>(null)

  const loadLibrary = useCallback(async () => {
    if (!user) return
    const [n, h] = await Promise.all([
      getSmartNotes(user.uid),
      getQuizAttempts(user.uid),
    ])
    setNotes(n)
    setHistory(h)
  }, [user])

  useEffect(() => {
    loadLibrary()
  }, [loadLibrary])

  const finishQuiz = useCallback(async () => {
    if (!user || questions.length === 0) return

    const correctCount = questions.reduce(
      (acc, q) => (selectedAnswers[q.id] === q.correctIndex ? acc + 1 : acc),
      0
    )
    const scorePercent = Math.round((correctCount / questions.length) * 100)
    const durationSeconds = Math.max(
      1,
      Math.round((Date.now() - quizStartEpoch) / 1000)
    )

    const attempt: QuizAttempt = {
      id: `quiz-${Date.now()}`,
      userId: user.uid,
      title: topic.trim() || 'AI Practice Quiz',
      subject,
      difficulty,
      totalQuestions: questions.length,
      correctAnswers: correctCount,
      scorePercent,
      durationSeconds,
      questions,
      selectedAnswers,
      createdAt: new Date().toISOString(),
    }

    setLatestAttempt(attempt)
    setStage('results')

    try {
      await saveQuizAttempt(attempt)
      await updateCurrentUser({
        totalStudyHours: Number((user.totalStudyHours + 0.25).toFixed(1)),
      })
      await logActivity(user.uid, {
        type: 'quiz',
        title: `Completed "${attempt.title}"`,
        detail: `Scored ${scorePercent}% (${correctCount}/${questions.length})`,
      })
      setHistory((prev) => [attempt, ...prev])
      showToast(`Quiz submitted! You scored ${scorePercent}%.`)
    } catch {
      showToast('Quiz graded, but failed to sync to cloud.', 'error')
    }
  }, [
    user,
    questions,
    selectedAnswers,
    quizStartEpoch,
    topic,
    subject,
    difficulty,
    updateCurrentUser,
    showToast,
  ])

  // Countdown Timer
  useEffect(() => {
    if (stage !== 'active' || timerMinutes === 0) return
    if (secondsLeft <= 0) {
      finishQuiz()
      return
    }
    const timer = setInterval(() => {
      setSecondsLeft((s) => s - 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [stage, timerMinutes, secondsLeft, finishQuiz])

  const handlePdfUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setExtracting(true)
    try {
      const res = await extractTextFromPdf(file)
      setPdfName(file.name)
      setSourceText(res.text)
      setTopic(file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' '))
      showToast(`Loaded ${res.pageCount} page(s) from ${file.name}!`)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'PDF extraction failed.', 'error')
    } finally {
      setExtracting(false)
      e.target.value = ''
    }
  }

  const handleUseNote = (note: SmartNote) => {
    setTopic(note.title)
    setSubject(note.subject)
    setPdfName(note.fileName || '')
    setSourceText(
      [
        note.summary,
        ...note.importantPoints,
        ...note.keyDefinitions.map((d) => `${d.term}: ${d.definition}`),
      ].join('\n')
    )
    showToast(`Loaded "${note.title}" for quiz generation.`, 'info')
  }

  const handleStartQuiz = async () => {
    if (!topic.trim() && !sourceText.trim()) {
      showToast('Enter a topic or upload a PDF first.', 'error')
      return
    }
    setGenerating(true)
    try {
      const res = await generateQuizAi({
        text: sourceText,
        topic: topic.trim() || 'Study Material',
        difficulty,
        count: questionCount,
      })
      if (!res.questions || res.questions.length === 0) {
        throw new Error('No questions were generated. Try expanding your study text.')
      }
      setQuestions(res.questions)
      setSelectedAnswers({})
      setFlagged({})
      setCurrentIndex(0)
      setSecondsLeft(timerMinutes * 60)
      setQuizStartEpoch(Date.now())
      setStage('active')
      showToast(`Generated ${res.questions.length} ${difficulty} MCQs! Good luck!`)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Quiz generation failed.', 'error')
    } finally {
      setGenerating(false)
    }
  }

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  const activeQuestion = questions[currentIndex]
  const answeredCount = useMemo(
    () => Object.keys(selectedAnswers).length,
    [selectedAnswers]
  )

  return (
    <div className="space-y-6">
      {stage === 'setup' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <GlassCard className="lg:col-span-7 p-6 space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
                <BrainCircuit className="h-5 w-5 text-fuchsia-400" />
                Configure AI Quiz Generator
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Generate timed MCQs from an uploaded PDF, your Smart Notes, or any custom topic.
              </p>
            </div>

            <label className="flex items-center justify-between rounded-xl border border-dashed border-violet-400/35 bg-violet-500/[0.06] px-4 py-3.5 cursor-pointer hover:bg-violet-500/10 transition">
              <div className="flex items-center gap-3">
                {extracting ? (
                  <Loader2 className="h-5 w-5 animate-spin text-violet-300" />
                ) : (
                  <FileUp className="h-5 w-5 text-sky-400" />
                )}
                <div>
                  <p className="text-sm font-medium text-white">
                    {pdfName || 'Upload PDF for MCQ Generation'}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Extracts PDF text automatically
                  </p>
                </div>
              </div>
              <span className="rounded-lg bg-white/10 px-3 py-1 text-xs font-medium text-white">
                Browse PDF
              </span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={handlePdfUpload}
                className="hidden"
              />
            </label>

            {notes.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Or Import From Your Smart Notes
                </p>
                <div className="flex flex-wrap gap-2">
                  {notes.slice(0, 4).map((note) => (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => handleUseNote(note)}
                      className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-200 hover:border-violet-400/40 hover:bg-violet-500/10 transition cursor-pointer"
                    >
                      {note.title}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Quiz Topic / Title
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Study Text Context (Optional if Topic is set)
              </label>
              <textarea
                rows={4}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                placeholder="Paste paragraphs, definitions, or PDF excerpts here..."
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs text-slate-200 placeholder-slate-500 focus:border-violet-400 focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Difficulty
                </label>
                <select
                  value={difficulty}
                  onChange={(e) =>
                    setDifficulty(e.target.value as 'Easy' | 'Medium' | 'Hard')
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#0E132F] px-3 py-2.5 text-xs text-white focus:border-violet-400 focus:outline-none"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Questions
                </label>
                <select
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/10 bg-[#0E132F] px-3 py-2.5 text-xs text-white focus:border-violet-400 focus:outline-none"
                >
                  <option value={5}>5 Questions</option>
                  <option value={10}>10 Questions</option>
                  <option value={15}>15 Questions</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Timer
                </label>
                <select
                  value={timerMinutes}
                  onChange={(e) => setTimerMinutes(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/10 bg-[#0E132F] px-3 py-2.5 text-xs text-white focus:border-violet-400 focus:outline-none"
                >
                  <option value={5}>5 Minutes</option>
                  <option value={10}>10 Minutes</option>
                  <option value={15}>15 Minutes</option>
                  <option value={0}>Untimed</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              disabled={generating || extracting}
              onClick={handleStartQuiz}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-600 via-violet-600 to-sky-500 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 hover:brightness-110 disabled:opacity-60 transition cursor-pointer"
            >
              {generating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {generating ? 'Generating AI Questions...' : 'Generate & Start Timed Quiz'}
            </button>
          </GlassCard>

          {/* Past Attempts */}
          <GlassCard className="lg:col-span-5 p-6">
            <h3 className="font-display text-base font-semibold text-white mb-4">
              Recent Quiz Attempts ({history.length})
            </h3>
            {history.length === 0 ? (
              <p className="text-sm text-slate-400">
                Complete your first quiz to see scores and review explanations.
              </p>
            ) : (
              <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                {history.map((att) => (
                  <div
                    key={att.id}
                    className="rounded-xl border border-white/10 bg-white/[0.03] p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">
                        {att.title}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {att.subject} · {att.difficulty} · {att.correctAnswers}/
                        {att.totalQuestions} correct
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`font-display text-lg font-bold ${
                          att.scorePercent >= 75
                            ? 'text-emerald-300'
                            : att.scorePercent >= 50
                              ? 'text-amber-300'
                              : 'text-rose-300'
                        }`}
                      >
                        {att.scorePercent}%
                      </span>
                      {att.questions.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setQuestions(att.questions)
                            setSelectedAnswers(att.selectedAnswers)
                            setLatestAttempt(att)
                            setStage('results')
                          }}
                          className="block text-[11px] text-violet-300 hover:underline mt-0.5 cursor-pointer"
                        >
                          Review
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </div>
      )}

      {stage === 'active' && activeQuestion && (
        <div className="grid gap-6 lg:grid-cols-12">
          <GlassCard className="lg:col-span-8 p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <span className="text-xs font-semibold text-violet-300">
                  Question {currentIndex + 1} of {questions.length} · {difficulty}
                </span>
                <h2 className="font-display text-lg font-bold text-white mt-0.5">
                  {topic}
                </h2>
              </div>

              <div className="flex items-center gap-3">
                {timerMinutes > 0 && (
                  <div
                    className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-mono font-semibold border ${
                      secondsLeft <= 60
                        ? 'border-rose-500/40 bg-rose-500/15 text-rose-200 animate-pulse'
                        : 'border-sky-400/30 bg-sky-500/10 text-sky-200'
                    }`}
                  >
                    <Clock className="h-4 w-4" />
                    {formatTimer(secondsLeft)}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setFlagged((prev) => ({
                      ...prev,
                      [activeQuestion.id]: !prev[activeQuestion.id],
                    }))
                  }
                  className={`rounded-xl border px-3 py-2 text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                    flagged[activeQuestion.id]
                      ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                      : 'border-white/15 bg-white/5 text-slate-300'
                  }`}
                >
                  <Flag className="h-3.5 w-3.5" />
                  {flagged[activeQuestion.id] ? 'Flagged' : 'Flag'}
                </button>
              </div>
            </div>

            <p className="text-base sm:text-lg font-medium text-white leading-relaxed">
              {activeQuestion.question}
            </p>

            <div className="space-y-3">
              {activeQuestion.options.map((option, idx) => {
                const isSelected = selectedAnswers[activeQuestion.id] === idx
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      setSelectedAnswers((prev) => ({
                        ...prev,
                        [activeQuestion.id]: idx,
                      }))
                    }
                    className={`w-full flex items-center gap-3.5 rounded-xl border px-4 py-3.5 text-left text-sm transition cursor-pointer ${
                      isSelected
                        ? 'border-violet-400 bg-violet-500/20 text-white shadow-lg shadow-violet-600/15'
                        : 'border-white/10 bg-white/[0.03] text-slate-200 hover:border-white/25 hover:bg-white/[0.06]'
                    }`}
                  >
                    <span
                      className={`h-7 w-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                        isSelected
                          ? 'bg-violet-500 text-white'
                          : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span>{option}</span>
                  </button>
                )
              })}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-white/10">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>

              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-5 py-2 text-xs font-semibold text-white hover:bg-violet-500 cursor-pointer"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={finishQuiz}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2 text-xs font-semibold text-white hover:brightness-110 cursor-pointer"
                >
                  Submit Quiz
                </button>
              )}
            </div>
          </GlassCard>

          <GlassCard className="lg:col-span-4 p-5 space-y-4 h-fit">
            <h3 className="font-display text-sm font-semibold text-white">
              Question Navigator ({answeredCount}/{questions.length} answered)
            </h3>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const answered = selectedAnswers[q.id] !== undefined
                const isCurrent = idx === currentIndex
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`relative h-10 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      isCurrent
                        ? 'border-sky-400 bg-sky-500/25 text-white'
                        : answered
                          ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                          : 'border-white/10 bg-white/[0.03] text-slate-400'
                    }`}
                  >
                    {idx + 1}
                    {flagged[q.id] && (
                      <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-amber-400" />
                    )}
                  </button>
                )
              })}
            </div>
            <button
              type="button"
              onClick={finishQuiz}
              className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 py-2.5 text-xs font-semibold text-white hover:brightness-110 cursor-pointer"
            >
              Finish & Grade Now
            </button>
          </GlassCard>
        </div>
      )}

      {stage === 'results' && latestAttempt && (
        <div className="space-y-6">
          <GlassCard className="p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-violet-500 to-sky-500 flex items-center justify-center shadow-xl shadow-violet-600/30">
                <Award className="h-8 w-8 text-white" />
              </div>
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-violet-300">
                  Quiz Complete · {latestAttempt.subject}
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  Score: {latestAttempt.scorePercent}% ({latestAttempt.correctAnswers}/
                  {latestAttempt.totalQuestions})
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Completed in {Math.floor(latestAttempt.durationSeconds / 60)}m{' '}
                  {latestAttempt.durationSeconds % 60}s · Difficulty:{' '}
                  {latestAttempt.difficulty}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedAnswers({})
                  setFlagged({})
                  setCurrentIndex(0)
                  setSecondsLeft(timerMinutes * 60)
                  setQuizStartEpoch(Date.now())
                  setStage('active')
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" /> Retake Quiz
              </button>
              <button
                type="button"
                onClick={() => setStage('setup')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
              >
                New Quiz
              </button>
            </div>
          </GlassCard>

          <div className="space-y-4">
            <h3 className="font-display text-lg font-semibold text-white">
              Answer Explanations
            </h3>
            {latestAttempt.questions.map((q, idx) => {
              const chosen = latestAttempt.selectedAnswers[q.id]
              const isCorrect = chosen === q.correctIndex
              return (
                <GlassCard key={q.id} className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-white">
                      {idx + 1}. {q.question}
                    </p>
                    {isCorrect ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300 shrink-0">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Correct
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 border border-rose-400/30 px-2.5 py-0.5 text-[11px] font-medium text-rose-300 shrink-0">
                        <XCircle className="h-3.5 w-3.5" /> Incorrect
                      </span>
                    )}
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt, optIdx) => {
                      const isRightOpt = optIdx === q.correctIndex
                      const isChosenOpt = optIdx === chosen
                      return (
                        <div
                          key={optIdx}
                          className={`rounded-xl border px-3 py-2 text-xs ${
                            isRightOpt
                              ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-100'
                              : isChosenOpt
                                ? 'border-rose-400/50 bg-rose-500/15 text-rose-100'
                                : 'border-white/10 bg-white/[0.02] text-slate-400'
                          }`}
                        >
                          <span className="font-bold mr-1.5">
                            {String.fromCharCode(65 + optIdx)}.
                          </span>
                          {opt}
                        </div>
                      )
                    })}
                  </div>

                  <div className="rounded-xl bg-violet-500/10 border border-violet-400/20 px-3.5 py-2.5 text-xs text-violet-100">
                    <strong className="text-violet-300">Explanation:</strong>{' '}
                    {q.explanation}
                  </div>
                </GlassCard>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
