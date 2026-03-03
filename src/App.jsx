import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import MainLayout from './components/MainLayout.jsx'

import LoginPage    from './pages/LoginPage.jsx'
import Dashboard    from './pages/Dashboard.jsx'
import FriendsPage  from './pages/FriendsPage.jsx'
import ChatPage     from './pages/ChatPage.jsx'
import DownloadPage from './pages/DownloadPage.jsx'

function AppShell({ children }) {
  return (
    <ProtectedRoute>
      <MainLayout>{children}</MainLayout>
    </ProtectedRoute>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public routes */}
        <Route path="/login"          element={<LoginPage />} />
        <Route path="/f/:fileId"      element={<DownloadPage />} />

        {/* Protected routes inside the sidebar layout */}
        <Route path="/"               element={<AppShell><Dashboard /></AppShell>} />
        <Route path="/friends"        element={<AppShell><FriendsPage /></AppShell>} />
        <Route path="/chat"           element={<AppShell><ChatPage /></AppShell>} />
        <Route path="/chat/:friendId" element={<AppShell><ChatPage /></AppShell>} />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  )
}
