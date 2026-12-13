import { Loader2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ToastProvider } from './contexts/ToastContext'
import { AdminDashboardPage } from './pages/AdminDashboardPage'
import { AuthPage } from './pages/AuthPage'
import { DashboardPage } from './pages/DashboardPage'
import { DoubtSolverPage } from './pages/DoubtSolverPage'
import { LandingPage } from './pages/LandingPage'
import { ProfilePage } from './pages/ProfilePage'
import { QuestionBankPage } from './pages/QuestionBankPage'
import { QuizGeneratorPage } from './pages/QuizGeneratorPage'
import { SmartNotesPage } from './pages/SmartNotesPage'
import { StudyPlannerPage } from './pages/StudyPlannerPage'

function FullPageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#07091A]">
      <Loader2 className="h-8 w-8 animate-spin text-violet-400" />
    </div>
  )
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <FullPageLoader />
  if (!user) return <Navigate to="/auth?mode=login" replace />
  return <>{children}</>
}

function AdminRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <FullPageLoader />
  if (!user) return <Navigate to="/auth?mode=login" replace />
  if (user.role !== 'admin') return <Navigate to="/app/dashboard" replace />
  return <>{children}</>
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/auth" element={<AuthPage />} />

            <Route
              path="/app"
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/app/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="doubt-solver" element={<DoubtSolverPage />} />
              <Route path="smart-notes" element={<SmartNotesPage />} />
              <Route path="quiz" element={<QuizGeneratorPage />} />
              <Route path="planner" element={<StudyPlannerPage />} />
              <Route path="question-bank" element={<QuestionBankPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route
                path="admin"
                element={
                  <AdminRoute>
                    <AdminDashboardPage />
                  </AdminRoute>
                }
              />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  )
}

export default App
