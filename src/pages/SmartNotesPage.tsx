import {
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  Download,
  FileText,
  FileUp,
  Lightbulb,
  Loader2,
  Printer,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useState, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { GlassCard } from '../components/ui/GlassCard'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { generateSmartNotesAi } from '../lib/api'
import { extractTextFromPdf } from '../lib/pdf'
import {
  deleteSmartNote,
  getSmartNotes,
  getStudyResources,
  logActivity,
  saveSmartNote,
} from '../services/dataService'
import type { SmartNote, StudyResource } from '../types'

const SUBJECTS = [
  'Computer Science',
  'Mathematics',
  'Physics',
  'Biology',
  'Chemistry',
  'Economics',
  'General',
]

export function SmartNotesPage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [notes, setNotes] = useState<SmartNote[]>([])
  const [resources, setResources] = useState<StudyResource[]>([])
  const [selectedNote, setSelectedNote] = useState<SmartNote | null>(null)

  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState('Computer Science')
  const [fileName, setFileName] = useState('')
  const [pageCount, setPageCount] = useState<number | undefined>(undefined)
  const [extractedText, setExtractedText] = useState('')
  const [extracting, setExtracting] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [loading, setLoading] = useState(true)

  const loadData = useCallback(async () => {
    if (!user) return
    setLoading(true)
    try {
      const [userNotes, adminResources] = await Promise.all([
        getSmartNotes(user.uid),
        getStudyResources(true),
      ])
      setNotes(userNotes)
      setResources(adminResources.filter((r) => r.published))
      if (userNotes.length > 0 && !selectedNote) {
        setSelectedNote(userNotes[0])
      }
    } catch {
      showToast('Failed to load smart notes.', 'error')
    } finally {
      setLoading(false)
    }
  }, [user, showToast, selectedNote])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setExtracting(true)
    try {
      const result = await extractTextFromPdf(file)
      setFileName(file.name)
      if (!title.trim()) {
        setTitle(file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' '))
      }
      setPageCount(result.pageCount)
      setExtractedText(result.text)
      showToast(`Extracted ${result.pageCount} page(s) from ${file.name}!`)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'PDF extraction failed.', 'error')
    } finally {
      setExtracting(false)
      e.target.value = ''
    }
  }

  const handleLoadResource = (res: StudyResource) => {
    setTitle(res.title)
    setSubject(res.subject)
    setFileName(`${res.title.toLowerCase().replace(/\s+/g, '_')}.pdf`)
    setPageCount(1)
    setExtractedText(res.content)
    showToast(`Loaded "${res.title}" text for AI summarization.`, 'info')
  }

  const handleGenerateNotes = async () => {
    if (!user) return
    if (extractedText.trim().length < 20) {
      showToast('Upload a PDF or paste at least 20 characters of study text.', 'error')
      return
    }
    setGenerating(true)
    try {
      const cleanTitle = title.trim() || fileName || 'Untitled Smart Note'
      const aiData = await generateSmartNotesAi({
        text: extractedText,
        title: cleanTitle,
        subject,
      })

      const newNote: SmartNote = {
        id: `note-${Date.now()}`,
        userId: user.uid,
        title: cleanTitle,
        subject,
        fileName: fileName || undefined,
        pageCount,
        rawExcerpt: extractedText.slice(0, 600),
        summary: aiData.summary,
        importantPoints: aiData.importantPoints || [],
        keyDefinitions: aiData.keyDefinitions || [],
        studyTips: aiData.studyTips || [],
        mode: aiData.mode,
        createdAt: new Date().toISOString(),
      }

      await saveSmartNote(newNote)
      await logActivity(user.uid, {
        type: 'note',
        title: `Summarized "${cleanTitle}"`,
        detail: `${newNote.importantPoints.length} key points · ${newNote.keyDefinitions.length} definitions`,
      })

      setNotes((prev) => [newNote, ...prev])
      setSelectedNote(newNote)
      showToast('Smart Notes generated and saved to your library!')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to generate notes.', 'error')
    } finally {
      setGenerating(false)
    }
  }

  const handleDownloadMarkdown = (note: SmartNote) => {
    const md = [
      `# ${note.title}`,
      `**Subject:** ${note.subject}`,
      note.fileName ? `**Source:** ${note.fileName}` : '',
      '',
      '## Summary',
      note.summary,
      '',
      '## Important Points',
      ...note.importantPoints.map((p) => `- ${p}`),
      '',
      '## Key Definitions',
      ...note.keyDefinitions.map((d) => `- **${d.term}:** ${d.definition}`),
      '',
      '## Study Tips',
      ...note.studyTips.map((t) => `- ${t}`),
    ]
      .filter(Boolean)
      .join('\n')

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${note.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-notes.md`
    a.click()
    URL.revokeObjectURL(url)
    showToast('Downloaded summarized notes (.md)!')
  }

  const handleDeleteNote = async (id: string) => {
    try {
      await deleteSmartNote(id)
      setNotes((prev) => {
        const next = prev.filter((n) => n.id !== id)
        if (selectedNote?.id === id) {
          setSelectedNote(next[0] || null)
        }
        return next
      })
      showToast('Note deleted.', 'info')
    } catch {
      showToast('Could not delete note.', 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: PDF Upload & Extraction */}
        <GlassCard className="lg:col-span-5 p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <FileUp className="h-5 w-5 text-sky-400" />
              Upload PDF or Study Material
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Extract text directly from PDFs and synthesize structured revision notes.
            </p>
          </div>

          <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-400/35 bg-violet-500/[0.06] p-6 text-center cursor-pointer hover:border-violet-400/60 hover:bg-violet-500/10 transition">
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            {extracting ? (
              <Loader2 className="h-8 w-8 animate-spin text-violet-300 mb-2" />
            ) : (
              <FileText className="h-8 w-8 text-sky-400 mb-2" />
            )}
            <p className="text-sm font-semibold text-white">
              {extracting ? 'Extracting PDF text...' : 'Click to Upload PDF'}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {fileName
                ? `Loaded: ${fileName}${pageCount ? ` (${pageCount} pages)` : ''}`
                : 'Select any lecture notes or textbook chapter (.pdf)'}
            </p>
          </label>

          {resources.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Or Load Published Resource
              </p>
              <div className="flex flex-wrap gap-2">
                {resources.slice(0, 3).map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => handleLoadResource(res)}
                    className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] text-slate-200 hover:border-sky-400/40 hover:bg-sky-500/10 transition cursor-pointer"
                  >
                    {res.title.slice(0, 28)}...
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Note Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Neural Networks Ch. 3"
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Subject
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0E132F] px-3 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-300">
                Extracted / Pasted Text
              </label>
              <span className="text-[11px] text-slate-400">
                {extractedText.length.toLocaleString()} chars
              </span>
            </div>
            <textarea
              rows={6}
              value={extractedText}
              onChange={(e) => setExtractedText(e.target.value)}
              placeholder="Extracted PDF text appears here automatically, or paste notes directly..."
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs text-slate-200 placeholder-slate-500 focus:border-violet-400 focus:outline-none"
            />
          </div>

          <button
            type="button"
            disabled={generating || extracting}
            onClick={handleGenerateNotes}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-sky-500 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 hover:brightness-110 disabled:opacity-60 transition cursor-pointer"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {generating ? 'Synthesizing Smart Notes...' : 'Generate Smart Notes'}
          </button>
        </GlassCard>

        {/* Right: Structured Note Viewer */}
        <GlassCard className="lg:col-span-7 p-5 sm:p-6 flex flex-col">
          {selectedNote ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <span className="inline-block rounded-full bg-violet-500/15 border border-violet-400/25 px-2.5 py-0.5 text-[11px] font-medium text-violet-200 mb-1.5">
                    {selectedNote.subject}
                  </span>
                  <h3 className="font-display text-xl font-bold text-white">
                    {selectedNote.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {selectedNote.fileName ? `${selectedNote.fileName} · ` : ''}
                    Created {new Date(selectedNote.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadMarkdown(selectedNote)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/30 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 transition cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download .MD
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 transition cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      navigate('/app/quiz', { state: { note: selectedNote } })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-violet-600 px-3 py-2 text-xs font-semibold text-white hover:brightness-110 transition cursor-pointer"
                  >
                    <BrainCircuit className="h-3.5 w-3.5" />
                    Quiz This Note
                  </button>
                </div>
              </div>

              {/* Summary */}
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <h4 className="font-display text-sm font-semibold text-violet-200 mb-1.5 flex items-center gap-2">
                  <BookOpen className="h-4 w-4" />
                  Executive Summary
                </h4>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {selectedNote.summary}
                </p>
              </div>

              {/* Important Points */}
              <div>
                <h4 className="font-display text-sm font-semibold text-sky-200 mb-2.5 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  Important Points
                </h4>
                <ul className="space-y-2">
                  {selectedNote.importantPoints.map((pt, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-2.5 text-sm text-slate-200"
                    >
                      <span className="font-mono text-xs text-violet-300 mt-0.5">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Key Definitions */}
              <div>
                <h4 className="font-display text-sm font-semibold text-emerald-200 mb-2.5">
                  Key Definitions
                </h4>
                <div className="grid gap-3 sm:grid-cols-2">
                  {selectedNote.keyDefinitions.map((def, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-emerald-400/20 bg-emerald-500/[0.06] p-3.5"
                    >
                      <p className="text-xs font-bold text-emerald-200">{def.term}</p>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                        {def.definition}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Study Tips */}
              {selectedNote.studyTips.length > 0 && (
                <div className="rounded-xl border border-amber-400/20 bg-amber-500/[0.06] p-4">
                  <h4 className="font-display text-xs font-semibold uppercase tracking-wider text-amber-200 mb-2 flex items-center gap-1.5">
                    <Lightbulb className="h-3.5 w-3.5" />
                    Exam & Revision Tips
                  </h4>
                  <ul className="space-y-1 text-xs text-amber-100/90 list-disc pl-4">
                    {selectedNote.studyTips.map((tip, idx) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center text-center py-16">
              <FileText className="h-10 w-10 text-slate-500 mb-3" />
              <p className="font-display text-base font-semibold text-white">
                No Note Selected
              </p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm">
                Upload a PDF on the left to generate structured summaries, key points, and definitions.
              </p>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Saved Smart Notes Library */}
      <GlassCard className="p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-base font-semibold text-white">
            Saved Smart Notes Library ({notes.length})
          </h3>
        </div>

        {loading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-violet-400" />
          </div>
        ) : notes.length === 0 ? (
          <p className="text-sm text-slate-400">
            You haven’t saved any Smart Notes yet.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {notes.map((note) => (
              <div
                key={note.id}
                className={`rounded-xl border p-4 transition flex flex-col justify-between ${
                  selectedNote?.id === note.id
                    ? 'border-violet-400/45 bg-violet-500/15'
                    : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedNote(note)}
                  className="text-left cursor-pointer"
                >
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-violet-300">
                    {note.subject}
                  </span>
                  <h4 className="font-display text-sm font-semibold text-white mt-1 line-clamp-1">
                    {note.title}
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                    {note.summary}
                  </p>
                </button>
                <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    {note.importantPoints.length} pts · {note.keyDefinitions.length} defs
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteNote(note.id)}
                    className="text-slate-400 hover:text-rose-400 p-1 cursor-pointer"
                    aria-label="Delete note"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  )
}
