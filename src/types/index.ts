export type UserRole = 'student' | 'admin'

export interface UserProfile {
  uid: string
  name: string
  email: string
  role: UserRole
  targetCourse: string
  bio: string
  dailyGoalHours: number
  totalStudyHours: number
  streakDays: number
  status: 'active' | 'suspended'
  notificationsEnabled: boolean
  weeklyDigestEnabled: boolean
  createdAt: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  mode?: 'gemini' | 'preview'
}

export interface DoubtThread {
  id: string
  userId: string
  title: string
  subject: string
  depth: 'simple' | 'step-by-step' | 'deep'
  interactionId?: string | null
  messages: ChatMessage[]
  updatedAt: string
}

export interface KeyDefinition {
  term: string
  definition: string
}

export interface SmartNote {
  id: string
  userId: string
  title: string
  subject: string
  fileName?: string
  pageCount?: number
  rawExcerpt: string
  summary: string
  importantPoints: string[]
  keyDefinitions: KeyDefinition[]
  studyTips: string[]
  mode?: 'gemini' | 'preview'
  createdAt: string
}

export interface QuizQuestion {
  id: string
  question: string
  options: string[]
  correctIndex: number
  explanation: string
  difficulty: string
}

export interface QuizAttempt {
  id: string
  userId: string
  title: string
  subject: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  totalQuestions: number
  correctAnswers: number
  scorePercent: number
  durationSeconds: number
  questions: QuizQuestion[]
  selectedAnswers: Record<string, number>
  createdAt: string
}

export interface StudySubject {
  id: string
  userId: string
  name: string
  color: string
  targetHours: number
  completedHours: number
  chapters: {
    id: string
    title: string
    completed: boolean
  }[]
}

export interface StudyTask {
  id: string
  userId: string
  title: string
  subject: string
  date: string
  timeSlot: string
  durationHours: number
  deadline: string
  priority: 'Low' | 'Medium' | 'High'
  completed: boolean
  createdAt: string
}

export interface QuestionBankItem {
  id: string
  subject: string
  unit: string
  marks: 2 | 5 | 10
  question: string
  modelAnswer: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  createdBy: string
  createdAt: string
}

export interface StudyResource {
  id: string
  title: string
  subject: string
  type: 'PDF Guide' | 'Formula Sheet' | 'Revision Pack'
  description: string
  content: string
  published: boolean
  uploadedBy: string
  createdAt: string
}

export interface ActivityItem {
  id: string
  userId: string
  type: 'doubt' | 'note' | 'quiz' | 'planner' | 'question'
  title: string
  detail: string
  timestamp: string
}
