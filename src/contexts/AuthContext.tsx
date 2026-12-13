import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { DEMO_USERS } from '../data/seed'
import { auth, isFirebaseConfigured } from '../lib/firebase'
import {
  ensureUserSeedsLocal,
  getUserProfile,
  saveUserProfile,
} from '../services/dataService'
import type { UserProfile, UserRole } from '../types'

interface AuthContextValue {
  user: UserProfile | null
  loading: boolean
  isFirebaseMode: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (payload: {
    name: string
    email: string
    password: string
    targetCourse: string
    role?: UserRole
  }) => Promise<void>
  signInWithGoogle: () => Promise<void>
  signInDemo: (role: UserRole) => Promise<void>
  requestPasswordReset: (email: string) => Promise<string>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
  updateCurrentUser: (patch: Partial<UserProfile>) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

const LOCAL_SESSION_KEY = 'studymate_local_session_uid'
const LOCAL_PASSWORDS_KEY = 'studymate_local_passwords_v1'

function getLocalPasswords(): Record<string, string> {
  try {
    const raw = localStorage.getItem(LOCAL_PASSWORDS_KEY)
    const base: Record<string, string> = {
      'student@studymate.ai': 'Student123!',
      'admin@studymate.ai': 'Admin123!',
      'priya.patel@university.edu': 'Priya123!',
    }
    return raw ? { ...base, ...JSON.parse(raw) } : base
  } catch {
    return {
      'student@studymate.ai': 'Student123!',
      'admin@studymate.ai': 'Admin123!',
    }
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)

  const loadOrCreateProfile = useCallback(
    async (
      uid: string,
      defaults: { name: string; email: string; role?: UserRole; targetCourse?: string }
    ) => {
      let profile = await getUserProfile(uid)
      if (!profile) {
        profile = {
          uid,
          name: defaults.name || 'Student Learner',
          email: defaults.email,
          role: defaults.role || 'student',
          targetCourse: defaults.targetCourse || 'General Studies',
          bio: 'Exploring AI-assisted learning on STUDYMATE AI.',
          dailyGoalHours: 3,
          totalStudyHours: 0,
          streakDays: 1,
          status: 'active',
          notificationsEnabled: true,
          weeklyDigestEnabled: true,
          createdAt: new Date().toISOString(),
        }
        await saveUserProfile(profile)
      }
      if (!isFirebaseConfigured) {
        ensureUserSeedsLocal(uid)
      }
      if (profile.status === 'suspended') {
        throw new Error('This account has been suspended by an administrator.')
      }
      setUser(profile)
      return profile
    },
    []
  )

  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
        try {
          if (fbUser) {
            await loadOrCreateProfile(fbUser.uid, {
              name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Student',
              email: fbUser.email || '',
            })
          } else {
            setUser(null)
          }
        } catch (err) {
          console.error('Auth hydration error:', err)
          setUser(null)
        } finally {
          setLoading(false)
        }
      })
      return unsubscribe
    }

    // Local persistence mode
    const savedUid = localStorage.getItem(LOCAL_SESSION_KEY)
    if (savedUid) {
      getUserProfile(savedUid)
        .then((profile) => {
          if (profile && profile.status !== 'suspended') {
            ensureUserSeedsLocal(profile.uid)
            setUser(profile)
          } else {
            localStorage.removeItem(LOCAL_SESSION_KEY)
          }
        })
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [loadOrCreateProfile])

  const signIn = async (email: string, password: string) => {
    const trimmedEmail = email.trim().toLowerCase()
    if (!trimmedEmail || !password) {
      throw new Error('Email and password are required.')
    }

    if (isFirebaseConfigured && auth) {
      const cred = await signInWithEmailAndPassword(auth, trimmedEmail, password)
      await loadOrCreateProfile(cred.user.uid, {
        name: cred.user.displayName || trimmedEmail.split('@')[0],
        email: trimmedEmail,
      })
      return
    }

    // Local auth mode
    const passwords = getLocalPasswords()
    const storedUsers = JSON.parse(
      localStorage.getItem('studymate_users_v1') || 'null'
    ) as UserProfile[] | null
    const candidates = storedUsers || DEMO_USERS
    const found = candidates.find((u) => u.email.toLowerCase() === trimmedEmail)
    if (!found) {
      throw new Error('No account found with that email address.')
    }
    if (passwords[trimmedEmail] !== password) {
      throw new Error('Incorrect password. Please try again.')
    }
    if (found.status === 'suspended') {
      throw new Error('This account has been suspended by an administrator.')
    }
    ensureUserSeedsLocal(found.uid)
    localStorage.setItem(LOCAL_SESSION_KEY, found.uid)
    setUser(found)
  }

  const signUp = async ({
    name,
    email,
    password,
    targetCourse,
    role = 'student',
  }: {
    name: string
    email: string
    password: string
    targetCourse: string
    role?: UserRole
  }) => {
    const trimmedEmail = email.trim().toLowerCase()
    if (!name.trim() || !trimmedEmail || password.length < 6) {
      throw new Error('Provide your name, a valid email, and a password of at least 6 characters.')
    }

    if (isFirebaseConfigured && auth) {
      const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password)
      await updateProfile(cred.user, { displayName: name.trim() })
      await loadOrCreateProfile(cred.user.uid, {
        name: name.trim(),
        email: trimmedEmail,
        role,
        targetCourse: targetCourse.trim() || 'General Studies',
      })
      return
    }

    const storedUsers = JSON.parse(
      localStorage.getItem('studymate_users_v1') || 'null'
    ) as UserProfile[] | null
    const existing = (storedUsers || DEMO_USERS).find(
      (u) => u.email.toLowerCase() === trimmedEmail
    )
    if (existing) {
      throw new Error('An account with this email already exists.')
    }

    const uid = `local-${Date.now()}`
    const passwords = getLocalPasswords()
    passwords[trimmedEmail] = password
    localStorage.setItem(LOCAL_PASSWORDS_KEY, JSON.stringify(passwords))

    await loadOrCreateProfile(uid, {
      name: name.trim(),
      email: trimmedEmail,
      role,
      targetCourse: targetCourse.trim() || 'General Studies',
    })
    localStorage.setItem(LOCAL_SESSION_KEY, uid)
  }

  const signInWithGoogle = async () => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Google Sign-In requires Firebase credentials in .env. Use Email/Password or Demo Sign-In.')
    }
    const provider = new GoogleAuthProvider()
    const result = await signInWithPopup(auth, provider)
    await loadOrCreateProfile(result.user.uid, {
      name: result.user.displayName || 'Student',
      email: result.user.email || '',
    })
  }

  const signInDemo = async (role: UserRole) => {
    const demo = DEMO_USERS.find((u) => u.role === role) || DEMO_USERS[0]
    await loadOrCreateProfile(demo.uid, {
      name: demo.name,
      email: demo.email,
      role: demo.role,
      targetCourse: demo.targetCourse,
    })
    localStorage.setItem(LOCAL_SESSION_KEY, demo.uid)
  }

  const requestPasswordReset = async (email: string): Promise<string> => {
    const trimmed = email.trim().toLowerCase()
    if (!trimmed) throw new Error('Please enter your email address.')

    if (isFirebaseConfigured && auth) {
      await sendPasswordResetEmail(auth, trimmed)
      return `Password reset email sent to ${trimmed}. Check your inbox.`
    }

    const storedUsers = JSON.parse(
      localStorage.getItem('studymate_users_v1') || 'null'
    ) as UserProfile[] | null
    const found = (storedUsers || DEMO_USERS).find(
      (u) => u.email.toLowerCase() === trimmed
    )
    if (!found) {
      throw new Error('No local account found for that email address.')
    }
    return `Reset instructions verified for ${trimmed} (Local mode: you can sign in or update your password from Student Profile once logged in).`
  }

  const signOut = async () => {
    if (isFirebaseConfigured && auth) {
      await firebaseSignOut(auth)
    }
    localStorage.removeItem(LOCAL_SESSION_KEY)
    setUser(null)
  }

  const refreshProfile = async () => {
    if (!user) return
    const updated = await getUserProfile(user.uid)
    if (updated) setUser(updated)
  }

  const updateCurrentUser = async (patch: Partial<UserProfile>) => {
    if (!user) return
    const next: UserProfile = { ...user, ...patch }
    await saveUserProfile(next)
    setUser(next)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isFirebaseMode: isFirebaseConfigured,
        signIn,
        signUp,
        signInWithGoogle,
        signInDemo,
        requestPasswordReset,
        signOut,
        refreshProfile,
        updateCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
