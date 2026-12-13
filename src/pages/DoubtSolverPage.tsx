import {
  Bot,
  Copy,
  Loader2,
  MessageSquarePlus,
  Search,
  Send,
  Sparkles,
  Trash2,
  User as UserIcon,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { GlassCard } from '../components/ui/GlassCard'
import { MarkdownRenderer } from '../components/ui/MarkdownRenderer'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { askDoubtAi } from '../lib/api'
import {
  deleteDoubtThread,
  getDoubtThreads,
  logActivity,
  saveDoubtThread,
} from '../services/dataService'
import type { ChatMessage, DoubtThread } from '../types'

const SUBJECTS = [
  'Computer Science',
  'Mathematics',
  'Physics',
  'Biology',
  'Chemistry',
  'Economics',
  'General',
]

const STARTER_PROMPTS = [
  {
    subject: 'Mathematics',
    prompt: 'Explain Bayes’ Theorem simply with a real-world medical test example.',
  },
  {
    subject: 'Computer Science',
    prompt: 'Walk me through Merge Sort step-by-step and prove its O(n log n) time complexity.',
  },
  {
    subject: 'Physics',
    prompt: 'Why is the Carnot cycle the maximum possible efficiency for a heat engine?',
  },
]

export function DoubtSolverPage() {
  const { user } = useAuth()
  const { showToast } = useToast()

  const [threads, setThreads] = useState<DoubtThread[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [subject, setSubject] = useState('Computer Science')
  const [depth, setDepth] = useState<'simple' | 'step-by-step' | 'deep'>('step-by-step')
  const [input, setInput] = useState('')
  const [loadingThreads, setLoadingThreads] = useState(true)
  const [sending, setSending] = useState(false)

  const bottomRef = useRef<HTMLDivElement | null>(null)

  const loadThreads = useCallback(async () => {
    if (!user) return
    setLoadingThreads(true)
    try {
      const data = await getDoubtThreads(user.uid)
      setThreads(data)
      if (data.length > 0) {
        setActiveId((prev) => prev || data[0].id)
      }
    } catch {
      showToast('Failed to load chat history.', 'error')
    } finally {
      setLoadingThreads(false)
    }
  }, [user, showToast])

  useEffect(() => {
    loadThreads()
  }, [loadThreads])

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeId) || null,
    [threads, activeId]
  )

  useEffect(() => {
    if (activeThread) {
      setSubject(activeThread.subject)
      setDepth(activeThread.depth)
    }
  }, [activeThread])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeThread?.messages.length, sending])

  const filteredThreads = useMemo(
    () =>
      threads.filter(
        (t) =>
          t.title.toLowerCase().includes(search.toLowerCase()) ||
          t.subject.toLowerCase().includes(search.toLowerCase())
      ),
    [threads, search]
  )

  const handleNewChat = () => {
    setActiveId(null)
    setInput('')
  }

  const handleDeleteThread = async (threadId: string) => {
    try {
      await deleteDoubtThread(threadId)
      setThreads((prev) => {
        const next = prev.filter((t) => t.id !== threadId)
        if (activeId === threadId) {
          setActiveId(next[0]?.id || null)
        }
        return next
      })
      showToast('Conversation deleted.', 'info')
    } catch {
      showToast('Failed to delete conversation.', 'error')
    }
  }

  const sendQuestion = async (questionText: string, overrideSubject?: string) => {
    if (!user || !questionText.trim() || sending) return

    const chosenSubject = overrideSubject || subject
    const trimmed = questionText.trim()
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    }

    let workingThread: DoubtThread
    if (activeThread) {
      workingThread = {
        ...activeThread,
        subject: chosenSubject,
        depth,
        messages: [...activeThread.messages, userMsg],
        updatedAt: new Date().toISOString(),
      }
      setThreads((prev) =>
        prev.map((t) => (t.id === workingThread.id ? workingThread : t))
      )
    } else {
      workingThread = {
        id: `thread-${Date.now()}`,
        userId: user.uid,
        title: trimmed.length > 52 ? `${trimmed.slice(0, 49)}...` : trimmed,
        subject: chosenSubject,
        depth,
        interactionId: null,
        messages: [userMsg],
        updatedAt: new Date().toISOString(),
      }
      setThreads((prev) => [workingThread, ...prev])
      setActiveId(workingThread.id)
    }

    setInput('')
    setSending(true)

    try {
      const response = await askDoubtAi({
        question: trimmed,
        subject: chosenSubject,
        depth,
        previousInteractionId: workingThread.interactionId,
      })

      const aiMsg: ChatMessage = {
        id: `msg-${Date.now()}-a`,
        role: 'assistant',
        content: response.answer,
        mode: response.mode,
        timestamp: new Date().toISOString(),
      }

      const finalizedThread: DoubtThread = {
        ...workingThread,
        interactionId: response.interactionId || workingThread.interactionId,
        messages: [...workingThread.messages, aiMsg],
        updatedAt: new Date().toISOString(),
      }

      setThreads((prev) =>
        prev.map((t) => (t.id === finalizedThread.id ? finalizedThread : t))
      )
      await saveDoubtThread(finalizedThread)
      await logActivity(user.uid, {
        type: 'doubt',
        title: `Solved AI Doubt in ${chosenSubject}`,
        detail: trimmed.slice(0, 80),
      })
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'AI tutor failed to respond.', 'error')
    } finally {
      setSending(false)
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    sendQuestion(input)
  }

  const handleCopy = async (text: string) => {
    await navigator.clipboard.writeText(text)
    showToast('Explanation copied to clipboard!')
  }

  return (
    <div className="grid gap-5 lg:grid-cols-12 h-[calc(100vh-9.5rem)] min-h-[580px]">
      {/* Chat History Sidebar */}
      <GlassCard className="lg:col-span-4 xl:col-span-3 p-4 flex flex-col min-h-0">
        <button
          type="button"
          onClick={handleNewChat}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-2.5 px-4 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 hover:brightness-110 transition cursor-pointer"
        >
          <MessageSquarePlus className="h-4 w-4" />
          New Doubt Session
        </button>

        <div className="relative mt-3">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search chat history..."
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
          />
        </div>

        <div className="mt-4 flex-1 overflow-y-auto space-y-2 pr-1">
          {loadingThreads ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-violet-400" />
            </div>
          ) : filteredThreads.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">
              No saved doubt threads yet. Ask your first question!
            </p>
          ) : (
            filteredThreads.map((t) => (
              <div
                key={t.id}
                className={`group flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition ${
                  activeId === t.id
                    ? 'border-violet-400/40 bg-violet-500/15 text-white'
                    : 'border-white/10 bg-white/[0.02] text-slate-300 hover:bg-white/[0.06]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveId(t.id)}
                  className="min-w-0 flex-1 text-left cursor-pointer"
                >
                  <p className="text-xs font-semibold truncate">{t.title}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {t.subject} · {t.messages.length} msgs
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteThread(t.id)}
                  className="opacity-70 hover:opacity-100 text-slate-400 hover:text-rose-400 p-1 cursor-pointer"
                  aria-label="Delete conversation"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </GlassCard>

      {/* Main Chat Panel */}
      <GlassCard className="lg:col-span-8 xl:col-span-9 flex flex-col min-h-0 overflow-hidden">
        {/* Controls Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5 bg-white/[0.02]">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-violet-500 to-sky-500 flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <div>
              <h2 className="font-display text-sm font-semibold text-white">
                AI Step-by-Step Tutor
              </h2>
              <p className="text-[11px] text-slate-400">
                Ask any concept, derivation, or homework doubt
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              aria-label="Subject"
              className="rounded-xl border border-white/15 bg-[#0E132F] px-3 py-1.5 text-xs text-slate-200 focus:border-violet-400 focus:outline-none"
            >
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={depth}
              onChange={(e) =>
                setDepth(e.target.value as 'simple' | 'step-by-step' | 'deep')
              }
              aria-label="Explanation Depth"
              className="rounded-xl border border-white/15 bg-[#0E132F] px-3 py-1.5 text-xs text-slate-200 focus:border-violet-400 focus:outline-none"
            >
              <option value="simple">Simple & Intuitive</option>
              <option value="step-by-step">Step-by-Step Exam Ready</option>
              <option value="deep">Deep Conceptual</option>
            </select>
          </div>
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {!activeThread || activeThread.messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center max-w-xl mx-auto py-8">
              <div className="h-14 w-14 rounded-2xl bg-violet-500/15 border border-violet-400/30 flex items-center justify-center mb-4">
                <Bot className="h-7 w-7 text-violet-300" />
              </div>
              <h3 className="font-display text-xl font-bold text-white">
                What would you like to understand today?
              </h3>
              <p className="mt-2 text-sm text-slate-400">
                Choose a subject and explanation style above, or click a starter prompt below.
              </p>

              <div className="mt-6 grid gap-2.5 w-full">
                {STARTER_PROMPTS.map((item) => (
                  <button
                    key={item.prompt}
                    type="button"
                    onClick={() => {
                      setSubject(item.subject)
                      sendQuestion(item.prompt, item.subject)
                    }}
                    className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left text-xs sm:text-sm text-slate-200 hover:border-violet-400/40 hover:bg-violet-500/10 transition cursor-pointer"
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-violet-300 block mb-1">
                      {item.subject}
                    </span>
                    {item.prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            activeThread.messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {msg.role === 'assistant' && (
                  <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-violet-600 to-sky-500 flex items-center justify-center shrink-0 mt-1">
                    <Bot className="h-4 w-4 text-white" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3.5 ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-600/20'
                      : 'border border-white/10 bg-white/[0.04] text-slate-100'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <div>
                      <MarkdownRenderer content={msg.content} />
                      <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between gap-3">
                        <span className="text-[10px] text-slate-400">
                          {msg.mode === 'gemini' ? 'Gemini 4 Hydrogen' : 'Preview AI'} ·{' '}
                          {new Date(msg.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.content)}
                          className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white cursor-pointer"
                        >
                          <Copy className="h-3 w-3" /> Copy
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {msg.role === 'user' && (
                  <div className="h-8 w-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0 mt-1">
                    <UserIcon className="h-4 w-4 text-slate-200" />
                  </div>
                )}
              </div>
            ))
          )}

          {sending && (
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-violet-600 to-sky-500 flex items-center justify-center">
                <Bot className="h-4 w-4 text-white" />
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 flex items-center gap-2 text-xs text-slate-300">
                <Loader2 className="h-4 w-4 animate-spin text-violet-400" />
                Crafting step-by-step explanation...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-white/10 p-4 bg-white/[0.02] flex items-end gap-3"
        >
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                sendQuestion(input)
              }
            }}
            placeholder="Ask any doubt (e.g., 'Explain how backpropagation computes gradients')..."
            className="flex-1 resize-none rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 hover:brightness-110 disabled:opacity-50 transition cursor-pointer shrink-0"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            <span className="hidden sm:inline">Ask AI</span>
          </button>
        </form>
      </GlassCard>
    </div>
  )
}
