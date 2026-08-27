import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';

import AdminLayout from './components/layout/AdminLayout';
import Login from './pages/Login';
import Dashboard from './pages/admin/Dashboard';
import BroadcastCenter from './pages/admin/BroadcastCenter';
import ClassroomManagement from './pages/admin/ClassroomManagement';
import NotificationCenter from './pages/admin/NotificationCenter';
import EmergencyAlerts from './pages/admin/EmergencyAlerts';
import OverlaySystem from './pages/admin/OverlaySystem';
import BroadcastLogs from './pages/admin/BroadcastLogs';
import Analytics from './pages/admin/Analytics';
import SettingsPage from './pages/admin/Settings';
import ClassroomViewer from './pages/classroom/ClassroomViewer';

function ProtectedRoute({ children, roles }) {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen bg-surface-950"><div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" /></div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user?.role)) return <Navigate to="/login" replace />;
  return children;
}

function AppRoutes() {
  const { isAuthenticated, isClassroom } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={
        isAuthenticated ? (
          isClassroom ? <Navigate to="/classroom" replace /> : <Navigate to="/admin" replace />
        ) : <Login />
      } />

      {/* Admin routes */}
      <Route path="/admin" element={
        <ProtectedRoute roles={['super_admin', 'admin']}>
          <AdminLayout />
        </ProtectedRoute>
      }>
        <Route index element={<Dashboard />} />
        <Route path="broadcast" element={<BroadcastCenter />} />
        <Route path="classrooms" element={<ClassroomManagement />} />
        <Route path="notifications" element={<NotificationCenter />} />
        <Route path="alerts" element={<EmergencyAlerts />} />
        <Route path="overlays" element={<OverlaySystem />} />
        <Route path="logs" element={<BroadcastLogs />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      {/* Classroom viewer / Smart Board Mode */}
      <Route path="/classroom" element={
        <ProtectedRoute roles={['classroom', 'super_admin', 'admin']}>
          <ClassroomViewer />
        </ProtectedRoute>
      } />

      {/* Default redirect */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <AppRoutes />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#1e293b',
                color: '#f1f5f9',
                border: '1px solid rgba(51, 129, 255, 0.2)',
                borderRadius: '12px',
              },
              success: { iconTheme: { primary: '#10b981', secondary: '#f1f5f9' } },
              error: { iconTheme: { primary: '#ef4444', secondary: '#f1f5f9' } },
            }}
          />
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
