import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  where,
} from 'firebase/firestore'
import {
  createSeedActivities,
  createSeedDoubtThreads,
  createSeedNotes,
  createSeedQuizzes,
  createSeedSubjects,
  createSeedTasks,
  DEMO_USERS,
  SEED_QUESTION_BANK,
  SEED_RESOURCES,
} from '../data/seed'
import { db, isFirebaseConfigured } from '../lib/firebase'
import type {
  ActivityItem,
  DoubtThread,
  QuestionBankItem,
  QuizAttempt,
  SmartNote,
  StudyResource,
  StudySubject,
  StudyTask,
  UserProfile,
} from '../types'

const STORAGE_KEYS = {
  users: 'studymate_users_v1',
  threads: 'studymate_threads_v1',
  notes: 'studymate_notes_v1',
  quizzes: 'studymate_quizzes_v1',
  subjects: 'studymate_subjects_v1',
  tasks: 'studymate_tasks_v1',
  questions: 'studymate_questions_v1',
  savedQuestions: 'studymate_saved_questions_v1',
  resources: 'studymate_resources_v1',
  activities: 'studymate_activities_v1',
  seededUsers: 'studymate_seeded_users_v1',
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeLocal<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value))
}

function ensureGlobalSeedsLocal() {
  if (!localStorage.getItem(STORAGE_KEYS.users)) {
    writeLocal(STORAGE_KEYS.users, DEMO_USERS)
  }
  if (!localStorage.getItem(STORAGE_KEYS.questions)) {
    writeLocal(STORAGE_KEYS.questions, SEED_QUESTION_BANK)
  }
  if (!localStorage.getItem(STORAGE_KEYS.resources)) {
    writeLocal(STORAGE_KEYS.resources, SEED_RESOURCES)
  }
}

export function ensureUserSeedsLocal(userId: string) {
  ensureGlobalSeedsLocal()
  const seeded = readLocal<string[]>(STORAGE_KEYS.seededUsers, [])
  if (seeded.includes(userId)) return

  const threads = readLocal<DoubtThread[]>(STORAGE_KEYS.threads, [])
  const notes = readLocal<SmartNote[]>(STORAGE_KEYS.notes, [])
  const quizzes = readLocal<QuizAttempt[]>(STORAGE_KEYS.quizzes, [])
  const subjects = readLocal<StudySubject[]>(STORAGE_KEYS.subjects, [])
  const tasks = readLocal<StudyTask[]>(STORAGE_KEYS.tasks, [])
  const activities = readLocal<ActivityItem[]>(STORAGE_KEYS.activities, [])

  writeLocal(STORAGE_KEYS.threads, [...createSeedDoubtThreads(userId), ...threads])
  writeLocal(STORAGE_KEYS.notes, [...createSeedNotes(userId), ...notes])
  writeLocal(STORAGE_KEYS.quizzes, [...createSeedQuizzes(userId), ...quizzes])
  writeLocal(STORAGE_KEYS.subjects, [...createSeedSubjects(userId), ...subjects])
  writeLocal(STORAGE_KEYS.tasks, [...createSeedTasks(userId), ...tasks])
  writeLocal(STORAGE_KEYS.activities, [...createSeedActivities(userId), ...activities])

  writeLocal(STORAGE_KEYS.seededUsers, [...seeded, userId])
}

// ---------- USERS ----------
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  if (isFirebaseConfigured && db) {
    const snap = await getDoc(doc(db, 'users', uid))
    return snap.exists() ? (snap.data() as UserProfile) : null
  }
  ensureGlobalSeedsLocal()
  const users = readLocal<UserProfile[]>(STORAGE_KEYS.users, DEMO_USERS)
  return users.find((u) => u.uid === uid) || null
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'users', profile.uid), profile, { merge: true })
    return
  }
  ensureGlobalSeedsLocal()
  const users = readLocal<UserProfile[]>(STORAGE_KEYS.users, DEMO_USERS)
  const idx = users.findIndex((u) => u.uid === profile.uid)
  if (idx >= 0) {
    users[idx] = profile
  } else {
    users.push(profile)
  }
  writeLocal(STORAGE_KEYS.users, users)
}

export async function listAllUsers(): Promise<UserProfile[]> {
  if (isFirebaseConfigured && db) {
    const snap = await getDocs(collection(db, 'users'))
    return snap.docs.map((d) => d.data() as UserProfile)
  }
  ensureGlobalSeedsLocal()
  return readLocal<UserProfile[]>(STORAGE_KEYS.users, DEMO_USERS)
}

export async function deleteUserRecord(uid: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, 'users', uid))
    return
  }
  const users = readLocal<UserProfile[]>(STORAGE_KEYS.users, DEMO_USERS)
  writeLocal(
    STORAGE_KEYS.users,
    users.filter((u) => u.uid !== uid)
  )
}

// ---------- DOUBT THREADS ----------
export async function getDoubtThreads(userId: string): Promise<DoubtThread[]> {
  if (isFirebaseConfigured && db) {
    const q = query(
      collection(db, 'doubtThreads'),
      where('userId', '==', userId),
      orderBy('updatedAt', 'desc')
    )
    const snap = await getDocs(q)
    return snap.docs.map((d) => d.data() as DoubtThread)
  }
  ensureUserSeedsLocal(userId)
  return readLocal<DoubtThread[]>(STORAGE_KEYS.threads, [])
    .filter((t) => t.userId === userId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export async function saveDoubtThread(thread: DoubtThread): Promise<void> {
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'doubtThreads', thread.id), thread, { merge: true })
    return
  }
  const all = readLocal<DoubtThread[]>(STORAGE_KEYS.threads, [])
  const idx = all.findIndex((t) => t.id === thread.id)
  if (idx >= 0) all[idx] = thread
  else all.unshift(thread)
  writeLocal(STORAGE_KEYS.threads, all)
}

export async function deleteDoubtThread(threadId: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, 'doubtThreads', threadId))
    return
  }
  const all = readLocal<DoubtThread[]>(STORAGE_KEYS.threads, [])
  writeLocal(
    STORAGE_KEYS.threads,
    all.filter((t) => t.id !== threadId)
  )
}

// ---------- SMART NOTES ----------
export async function getSmartNotes(userId: string): Promise<SmartNote[]> {
  if (isFirebaseConfigured && db) {
    const q = query(
      collection(db, 'smartNotes'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    )
    const snap = await getDocs(q)
    return snap.docs.map((d) => d.data() as SmartNote)
  }
  ensureUserSeedsLocal(userId)
  return readLocal<SmartNote[]>(STORAGE_KEYS.notes, [])
    .filter((n) => n.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function saveSmartNote(note: SmartNote): Promise<void> {
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'smartNotes', note.id), note, { merge: true })
    return
  }
  const all = readLocal<SmartNote[]>(STORAGE_KEYS.notes, [])
  const idx = all.findIndex((n) => n.id === note.id)
  if (idx >= 0) all[idx] = note
  else all.unshift(note)
  writeLocal(STORAGE_KEYS.notes, all)
}

export async function deleteSmartNote(noteId: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, 'smartNotes', noteId))
    return
  }
  const all = readLocal<SmartNote[]>(STORAGE_KEYS.notes, [])
  writeLocal(
    STORAGE_KEYS.notes,
    all.filter((n) => n.id !== noteId)
  )
}

// ---------- QUIZ ATTEMPTS ----------
export async function getQuizAttempts(userId: string): Promise<QuizAttempt[]> {
  if (isFirebaseConfigured && db) {
    const q = query(
      collection(db, 'quizAttempts'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    )
    const snap = await getDocs(q)
    return snap.docs.map((d) => d.data() as QuizAttempt)
  }
  ensureUserSeedsLocal(userId)
  return readLocal<QuizAttempt[]>(STORAGE_KEYS.quizzes, [])
    .filter((q) => q.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function getAllQuizAttemptsCount(): Promise<number> {
  if (isFirebaseConfigured && db) {
    const snap = await getDocs(collection(db, 'quizAttempts'))
    return snap.size
  }
  return readLocal<QuizAttempt[]>(STORAGE_KEYS.quizzes, []).length
}

export async function saveQuizAttempt(attempt: QuizAttempt): Promise<void> {
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'quizAttempts', attempt.id), attempt)
    return
  }
  const all = readLocal<QuizAttempt[]>(STORAGE_KEYS.quizzes, [])
  all.unshift(attempt)
  writeLocal(STORAGE_KEYS.quizzes, all)
}

// ---------- STUDY PLANNER: SUBJECTS & TASKS ----------
export async function getSubjects(userId: string): Promise<StudySubject[]> {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'studySubjects'), where('userId', '==', userId))
    const snap = await getDocs(q)
    return snap.docs.map((d) => d.data() as StudySubject)
  }
  ensureUserSeedsLocal(userId)
  return readLocal<StudySubject[]>(STORAGE_KEYS.subjects, []).filter(
    (s) => s.userId === userId
  )
}

export async function saveSubject(subject: StudySubject): Promise<void> {
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'studySubjects', subject.id), subject, { merge: true })
    return
  }
  const all = readLocal<StudySubject[]>(STORAGE_KEYS.subjects, [])
  const idx = all.findIndex((s) => s.id === subject.id)
  if (idx >= 0) all[idx] = subject
  else all.push(subject)
  writeLocal(STORAGE_KEYS.subjects, all)
}

export async function deleteSubject(subjectId: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, 'studySubjects', subjectId))
    return
  }
  const all = readLocal<StudySubject[]>(STORAGE_KEYS.subjects, [])
  writeLocal(
    STORAGE_KEYS.subjects,
    all.filter((s) => s.id !== subjectId)
  )
}

export async function getTasks(userId: string): Promise<StudyTask[]> {
  if (isFirebaseConfigured && db) {
    const q = query(
      collection(db, 'studyTasks'),
      where('userId', '==', userId),
      orderBy('date', 'asc')
    )
    const snap = await getDocs(q)
    return snap.docs.map((d) => d.data() as StudyTask)
  }
  ensureUserSeedsLocal(userId)
  return readLocal<StudyTask[]>(STORAGE_KEYS.tasks, [])
    .filter((t) => t.userId === userId)
    .sort((a, b) => a.date.localeCompare(b.date))
}

export async function saveTask(task: StudyTask): Promise<void> {
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'studyTasks', task.id), task, { merge: true })
    return
  }
  const all = readLocal<StudyTask[]>(STORAGE_KEYS.tasks, [])
  const idx = all.findIndex((t) => t.id === task.id)
  if (idx >= 0) all[idx] = task
  else all.push(task)
  writeLocal(STORAGE_KEYS.tasks, all)
}

export async function deleteTask(taskId: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, 'studyTasks', taskId))
    return
  }
  const all = readLocal<StudyTask[]>(STORAGE_KEYS.tasks, [])
  writeLocal(
    STORAGE_KEYS.tasks,
    all.filter((t) => t.id !== taskId)
  )
}

// ---------- QUESTION BANK ----------
export async function getQuestionBank(): Promise<QuestionBankItem[]> {
  if (isFirebaseConfigured && db) {
    const snap = await getDocs(collection(db, 'questionBank'))
    if (snap.empty) return SEED_QUESTION_BANK
    return snap.docs.map((d) => d.data() as QuestionBankItem)
  }
  ensureGlobalSeedsLocal()
  return readLocal<QuestionBankItem[]>(STORAGE_KEYS.questions, SEED_QUESTION_BANK)
}

export async function saveQuestionBankItem(item: QuestionBankItem): Promise<void> {
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'questionBank', item.id), item, { merge: true })
    return
  }
  ensureGlobalSeedsLocal()
  const all = readLocal<QuestionBankItem[]>(STORAGE_KEYS.questions, SEED_QUESTION_BANK)
  const idx = all.findIndex((q) => q.id === item.id)
  if (idx >= 0) all[idx] = item
  else all.unshift(item)
  writeLocal(STORAGE_KEYS.questions, all)
}

export async function deleteQuestionBankItem(id: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, 'questionBank', id))
    return
  }
  const all = readLocal<QuestionBankItem[]>(STORAGE_KEYS.questions, SEED_QUESTION_BANK)
  writeLocal(
    STORAGE_KEYS.questions,
    all.filter((q) => q.id !== id)
  )
}

export async function getSavedQuestionIds(userId: string): Promise<string[]> {
  if (isFirebaseConfigured && db) {
    const snap = await getDoc(doc(db, 'savedQuestions', userId))
    return snap.exists() ? ((snap.data().ids as string[]) || []) : []
  }
  const map = readLocal<Record<string, string[]>>(STORAGE_KEYS.savedQuestions, {})
  return map[userId] || ['qb-1', 'qb-3']
}

export async function toggleSavedQuestion(
  userId: string,
  questionId: string
): Promise<string[]> {
  const current = await getSavedQuestionIds(userId)
  const next = current.includes(questionId)
    ? current.filter((id) => id !== questionId)
    : [...current, questionId]

  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'savedQuestions', userId), { ids: next }, { merge: true })
    return next
  }
  const map = readLocal<Record<string, string[]>>(STORAGE_KEYS.savedQuestions, {})
  map[userId] = next
  writeLocal(STORAGE_KEYS.savedQuestions, map)
  return next
}

// ---------- STUDY RESOURCES (ADMIN + STUDENT) ----------
export async function getStudyResources(onlyPublished = false): Promise<StudyResource[]> {
  if (isFirebaseConfigured && db) {
    const col = collection(db, 'studyResources')
    const q = onlyPublished ? query(col, where('published', '==', true)) : col
    const snap = await getDocs(q)
    if (snap.empty) return onlyPublished ? SEED_RESOURCES.filter((r) => r.published) : SEED_RESOURCES
    return snap.docs.map((d) => d.data() as StudyResource)
  }
  ensureGlobalSeedsLocal()
  const all = readLocal<StudyResource[]>(STORAGE_KEYS.resources, SEED_RESOURCES)
  return onlyPublished ? all.filter((r) => r.published) : all
}

export async function saveStudyResource(resource: StudyResource): Promise<void> {
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'studyResources', resource.id), resource, { merge: true })
    return
  }
  ensureGlobalSeedsLocal()
  const all = readLocal<StudyResource[]>(STORAGE_KEYS.resources, SEED_RESOURCES)
  const idx = all.findIndex((r) => r.id === resource.id)
  if (idx >= 0) all[idx] = resource
  else all.unshift(resource)
  writeLocal(STORAGE_KEYS.resources, all)
}

export async function deleteStudyResource(resourceId: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, 'studyResources', resourceId))
    return
  }
  const all = readLocal<StudyResource[]>(STORAGE_KEYS.resources, SEED_RESOURCES)
  writeLocal(
    STORAGE_KEYS.resources,
    all.filter((r) => r.id !== resourceId)
  )
}

// ---------- ACTIVITIES ----------
export async function getActivities(userId: string): Promise<ActivityItem[]> {
  if (isFirebaseConfigured && db) {
    const q = query(
      collection(db, 'activities'),
      where('userId', '==', userId),
      orderBy('timestamp', 'desc')
    )
    const snap = await getDocs(q)
    return snap.docs.map((d) => d.data() as ActivityItem)
  }
  ensureUserSeedsLocal(userId)
  return readLocal<ActivityItem[]>(STORAGE_KEYS.activities, [])
    .filter((a) => a.userId === userId)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
}

export async function logActivity(
  userId: string,
  entry: Omit<ActivityItem, 'id' | 'userId' | 'timestamp'>
): Promise<void> {
  const item: ActivityItem = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    userId,
    timestamp: new Date().toISOString(),
    ...entry,
  }
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'activities', item.id), item)
    return
  }
  const all = readLocal<ActivityItem[]>(STORAGE_KEYS.activities, [])
  all.unshift(item)
  writeLocal(STORAGE_KEYS.activities, all.slice(0, 120))
}
