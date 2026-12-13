import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { GlassCard } from '../components/ui/GlassCard'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import {
  deleteSubject,
  deleteTask,
  getSubjects,
  getTasks,
  logActivity,
  saveSubject,
  saveTask,
} from '../services/dataService'
import type { StudySubject, StudyTask } from '../types'

const COLOR_OPTIONS = ['#8B5CF6', '#38BDF8', '#34D399', '#F472B6', '#FBBF24']

export function StudyPlannerPage() {
  const { user, updateCurrentUser } = useAuth()
  const { showToast } = useToast()

  const [subjects, setSubjects] = useState<StudySubject[]>([])
  const [tasks, setTasks] = useState<StudyTask[]>([])
  const [loading, setLoading] = useState(true)

  // Add Subject state
  const [subName, setSubName] = useState('')
  const [subTarget, setSubTarget] = useState(12)
  const [subColor, setSubColor] = useState(COLOR_OPTIONS[0])
  const [newChapterBySubject, setNewChapterBySubject] = useState<Record<string, string>>({})

  // Add Task state
  const todayStr = new Date().toISOString().split('T')[0]
  const [taskTitle, setTaskTitle] = useState('')
  const [taskSubject, setTaskSubject] = useState('Computer Science')
  const [taskDate, setTaskDate] = useState(todayStr)
  const [taskTime, setTaskTime] = useState('18:00')
  const [taskDuration, setTaskDuration] = useState(1.5)
  const [taskDeadline, setTaskDeadline] = useState(todayStr)
  const [taskPriority, setTaskPriority] = useState<'Low' | 'Medium' | 'High'>('Medium')

  // Filters
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all')
  const [subjectFilter, setSubjectFilter] = useState('All')

  const loadPlanner = useCallback(async () => {
    if (!user) return
    setLoading(true)
    try {
      const [subList, taskList] = await Promise.all([
        getSubjects(user.uid),
        getTasks(user.uid),
      ])
      setSubjects(subList)
      setTasks(taskList)
      if (subList.length > 0) {
        setTaskSubject((prev) =>
          subList.some((s) => s.name === prev) ? prev : subList[0].name
        )
      }
    } catch {
      showToast('Failed to load study planner.', 'error')
    } finally {
      setLoading(false)
    }
  }, [user, showToast])

  useEffect(() => {
    loadPlanner()
  }, [loadPlanner])

  const handleAddSubject = async (e: FormEvent) => {
    e.preventDefault()
    if (!user || !subName.trim()) return
    const subject: StudySubject = {
      id: `subj-${Date.now()}`,
      userId: user.uid,
      name: subName.trim(),
      color: subColor,
      targetHours: Math.max(1, Number(subTarget) || 10),
      completedHours: 0,
      chapters: [],
    }
    setSubjects((prev) => [...prev, subject])
    setSubName('')
    await saveSubject(subject)
    showToast(`Added subject "${subject.name}"!`)
  }

  const handleDeleteSubject = async (id: string) => {
    setSubjects((prev) => prev.filter((s) => s.id !== id))
    await deleteSubject(id)
    showToast('Subject removed.', 'info')
  }

  const handleAddChapter = async (subject: StudySubject) => {
    const title = newChapterBySubject[subject.id]?.trim()
    if (!title) return
    const updated: StudySubject = {
      ...subject,
      chapters: [
        ...subject.chapters,
        { id: `ch-${Date.now()}`, title, completed: false },
      ],
    }
    setSubjects((prev) => prev.map((s) => (s.id === subject.id ? updated : s)))
    setNewChapterBySubject((prev) => ({ ...prev, [subject.id]: '' }))
    await saveSubject(updated)
    showToast(`Chapter added to ${subject.name}.`)
  }

  const handleToggleChapter = async (subject: StudySubject, chapterId: string) => {
    if (!user) return
    const updated: StudySubject = {
      ...subject,
      chapters: subject.chapters.map((c) =>
        c.id === chapterId ? { ...c, completed: !c.completed } : c
      ),
    }
    setSubjects((prev) => prev.map((s) => (s.id === subject.id ? updated : s)))
    await saveSubject(updated)
    const ch = updated.chapters.find((c) => c.id === chapterId)
    if (ch?.completed) {
      await logActivity(user.uid, {
        type: 'planner',
        title: `Completed chapter "${ch.title}"`,
        detail: subject.name,
      })
    }
  }

  const handleAddTask = async (e: FormEvent) => {
    e.preventDefault()
    if (!user || !taskTitle.trim()) return
    const task: StudyTask = {
      id: `task-${Date.now()}`,
      userId: user.uid,
      title: taskTitle.trim(),
      subject: taskSubject || 'General',
      date: taskDate,
      timeSlot: taskTime,
      durationHours: Math.max(0.5, Number(taskDuration) || 1),
      deadline: taskDeadline,
      priority: taskPriority,
      completed: false,
      createdAt: new Date().toISOString(),
    }
    setTasks((prev) => [...prev, task].sort((a, b) => a.date.localeCompare(b.date)))
    setTaskTitle('')
    await saveTask(task)
    await logActivity(user.uid, {
      type: 'planner',
      title: `Scheduled "${task.title}"`,
      detail: `${task.subject} · ${task.date} at ${task.timeSlot}`,
    })
    showToast('Study session added to schedule!')
  }

  const handleToggleTask = async (task: StudyTask) => {
    if (!user) return
    const nextCompleted = !task.completed
    const updated: StudyTask = { ...task, completed: nextCompleted }
    setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)))
    await saveTask(updated)

    const delta = nextCompleted ? task.durationHours : -task.durationHours
    await updateCurrentUser({
      totalStudyHours: Math.max(
        0,
        Number((user.totalStudyHours + delta).toFixed(1))
      ),
    })

    const matchedSubj = subjects.find((s) => s.name === task.subject)
    if (matchedSubj) {
      const nextSubj: StudySubject = {
        ...matchedSubj,
        completedHours: Math.max(
          0,
          Number((matchedSubj.completedHours + delta).toFixed(1))
        ),
      }
      setSubjects((prev) =>
        prev.map((s) => (s.id === matchedSubj.id ? nextSubj : s))
      )
      await saveSubject(nextSubj)
    }

    if (nextCompleted) {
      await logActivity(user.uid, {
        type: 'planner',
        title: `Completed "${task.title}"`,
        detail: `+${task.durationHours} hrs in ${task.subject}`,
      })
      showToast(`Great work! +${task.durationHours}h logged.`)
    }
  }

  const handleDeleteTask = async (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id))
    await deleteTask(id)
    showToast('Task removed.', 'info')
  }

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (statusFilter === 'pending' && t.completed) return false
      if (statusFilter === 'completed' && !t.completed) return false
      if (subjectFilter !== 'All' && t.subject !== subjectFilter) return false
      return true
    })
  }, [tasks, statusFilter, subjectFilter])

  if (loading) {
    return (
      <div className="flex h-72 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-violet-400" />
      </div>
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Subjects & Chapters */}
      <div className="lg:col-span-5 space-y-6">
        <GlassCard className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2 mb-4">
            <BookOpen className="h-5 w-5 text-violet-300" />
            Subjects & Syllabus Chapters
          </h2>

          <form onSubmit={handleAddSubject} className="space-y-3 mb-5">
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={subName}
                onChange={(e) => setSubName(e.target.value)}
                placeholder="Add subject (e.g., Organic Chemistry)"
                className="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
              />
              <input
                type="number"
                min={1}
                max={200}
                value={subTarget}
                onChange={(e) => setSubTarget(Number(e.target.value))}
                title="Target Hours"
                className="w-20 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {COLOR_OPTIONS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSubColor(c)}
                    style={{ backgroundColor: c }}
                    className={`h-5 w-5 rounded-full transition cursor-pointer ${
                      subColor === c ? 'ring-2 ring-white scale-110' : 'opacity-65'
                    }`}
                    aria-label={`Color ${c}`}
                  />
                ))}
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-violet-500 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add Subject
              </button>
            </div>
          </form>

          <div className="space-y-4">
            {subjects.map((sub) => {
              const doneCh = sub.chapters.filter((c) => c.completed).length
              const pct =
                sub.chapters.length > 0
                  ? Math.round((doneCh / sub.chapters.length) * 100)
                  : 0
              return (
                <div
                  key={sub.id}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: sub.color }}
                      />
                      <div>
                        <p className="font-display text-sm font-semibold text-white">
                          {sub.name}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {sub.completedHours}/{sub.targetHours} hrs · {doneCh}/
                          {sub.chapters.length} chapters ({pct}%)
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteSubject(sub.id)}
                      className="text-slate-400 hover:text-rose-400 p-1 cursor-pointer"
                      aria-label={`Delete ${sub.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: sub.color }}
                    />
                  </div>

                  <div className="space-y-1.5">
                    {sub.chapters.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => handleToggleChapter(sub, ch.id)}
                        className="w-full flex items-center gap-2 text-left text-xs text-slate-200 hover:text-white py-1 cursor-pointer"
                      >
                        {ch.completed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                        ) : (
                          <Circle className="h-4 w-4 text-slate-500 shrink-0" />
                        )}
                        <span
                          className={
                            ch.completed ? 'line-through text-slate-500' : ''
                          }
                        >
                          {ch.title}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={newChapterBySubject[sub.id] || ''}
                      onChange={(e) =>
                        setNewChapterBySubject((prev) => ({
                          ...prev,
                          [sub.id]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          handleAddChapter(sub)
                        }
                      }}
                      placeholder="Add chapter..."
                      className="flex-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddChapter(sub)}
                      className="rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/20 cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </GlassCard>
      </div>

      {/* Right: Daily Schedule & Deadlines */}
      <div className="lg:col-span-7 space-y-6">
        <GlassCard className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2 mb-4">
            <CalendarClock className="h-5 w-5 text-sky-400" />
            Create Daily Study Schedule & Deadlines
          </h2>

          <form onSubmit={handleAddTask} className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Study Task / Session Goal
              </label>
              <input
                type="text"
                required
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="e.g., Practice 15 Integrals & Review Theorems"
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Subject
              </label>
              <select
                value={taskSubject}
                onChange={(e) => setTaskSubject(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0E132F] px-3 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
                <option value="General">General</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Priority
              </label>
              <select
                value={taskPriority}
                onChange={(e) =>
                  setTaskPriority(e.target.value as 'Low' | 'Medium' | 'High')
                }
                className="w-full rounded-xl border border-white/10 bg-[#0E132F] px-3 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
              >
                <option value="Low">Low Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="High">High Priority</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Study Date
              </label>
              <input
                type="date"
                value={taskDate}
                onChange={(e) => setTaskDate(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Start Time
                </label>
                <input
                  type="time"
                  value={taskTime}
                  onChange={(e) => setTaskTime(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Hours
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="12"
                  value={taskDuration}
                  onChange={(e) => setTaskDuration(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Deadline Date
              </label>
              <input
                type="date"
                value={taskDeadline}
                onChange={(e) => setTaskDeadline(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 py-2.5 text-xs font-semibold text-white shadow-lg shadow-violet-600/25 hover:brightness-110 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Add Study Task
              </button>
            </div>
          </form>
        </GlassCard>

        {/* Task List */}
        <GlassCard className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-base font-semibold text-white">
              Scheduled Tasks ({filteredTasks.length})
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'pending', 'completed'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize cursor-pointer ${
                    statusFilter === status
                      ? 'bg-violet-600 text-white'
                      : 'bg-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  {status}
                </button>
              ))}
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="rounded-lg border border-white/10 bg-[#0E132F] px-2.5 py-1 text-xs text-slate-200"
              >
                <option value="All">All Subjects</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredTasks.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">
              No tasks match your current filters.
            </p>
          ) : (
            <div className="space-y-2.5">
              {filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleTask(task)}
                    className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="h-5 w-5 text-slate-400 hover:text-violet-300 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium truncate ${
                          task.completed
                            ? 'line-through text-slate-500'
                            : 'text-white'
                        }`}
                      >
                        {task.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                        <span className="text-violet-300">{task.subject}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {task.date} {task.timeSlot} ({task.durationHours}h)
                        </span>
                        <span>·</span>
                        <span>Due: {task.deadline}</span>
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        task.priority === 'High'
                          ? 'bg-rose-500/15 text-rose-300'
                          : task.priority === 'Medium'
                            ? 'bg-amber-500/15 text-amber-300'
                            : 'bg-sky-500/15 text-sky-300'
                      }`}
                    >
                      {task.priority}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteTask(task.id)}
                      className="text-slate-400 hover:text-rose-400 p-1 cursor-pointer"
                      aria-label="Delete task"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  )
}
