import type { KeyDefinition, QuizQuestion } from '../types'

export interface HealthResponse {
  ok: boolean
  geminiConfigured: boolean
  model: string
  timestamp: string
}

export interface DoubtResponse {
  answer: string
  interactionId: string | null
  mode: 'gemini' | 'preview'
}

export interface NotesResponse {
  summary: string
  importantPoints: string[]
  keyDefinitions: KeyDefinition[]
  studyTips: string[]
  mode: 'gemini' | 'preview'
}

export interface QuizResponse {
  questions: QuizQuestion[]
  mode: 'gemini' | 'preview'
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`)
  }
  return data as T
}

export async function fetchApiHealth(): Promise<HealthResponse> {
  try {
    const res = await fetch('/api/health')
    if (!res.ok) throw new Error('Health check failed')
    return (await res.json()) as HealthResponse
  } catch {
    return {
      ok: false,
      geminiConfigured: false,
      model: 'gemini-4-hydrogen',
      timestamp: new Date().toISOString(),
    }
  }
}

export function askDoubtAi(payload: {
  question: string
  subject: string
  depth: 'simple' | 'step-by-step' | 'deep'
  previousInteractionId?: string | null
}) {
  return postJson<DoubtResponse>('/api/ai/doubt', payload)
}

export function generateSmartNotesAi(payload: {
  text: string
  title: string
  subject: string
}) {
  return postJson<NotesResponse>('/api/ai/notes', payload)
}

export function generateQuizAi(payload: {
  text?: string
  topic: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  count: number
}) {
  return postJson<QuizResponse>('/api/ai/quiz', payload)
}

export function generateQuestionHintAi(payload: {
  question: string
  subject: string
  marks: number
}) {
  return postJson<{ answer: string; mode: 'gemini' | 'preview' }>(
    '/api/ai/question-hint',
    payload
  )
}
