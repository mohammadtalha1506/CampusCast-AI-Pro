import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { NAV_ITEMS } from '../../utils/constants';
import {
  LayoutDashboard, Radio, Monitor, Bell, ShieldAlert, Layers,
  FileText, BarChart3, Settings, LogOut, Menu, X, ChevronLeft,
  Wifi, WifiOff, Users, Zap
} from 'lucide-react';

const iconMap = { LayoutDashboard, Radio, Monitor, Bell, ShieldAlert, Layers, FileText, BarChart3, Settings };

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const { connected, viewerCount, broadcastStatus } = useSocket();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-surface-950">
      {/* Ambient background orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-brand-600/[0.03] rounded-full blur-[120px] animate-ambient" />
        <div className="absolute bottom-0 left-1/4 w-[400px] h-[400px] bg-indigo-500/[0.02] rounded-full blur-[100px] animate-ambient" style={{ animationDelay: '2s' }} />
      </div>

      {/* Mobile overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.aside
        className={`fixed lg:static inset-y-0 left-0 z-50 flex flex-col 
          ${sidebarOpen ? 'w-64' : 'w-20'} 
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          transition-all duration-300 ease-in-out`}
        style={{
          background: 'linear-gradient(180deg, rgba(15, 23, 42, 0.9) 0%, rgba(3, 7, 18, 0.95) 100%)',
          backdropFilter: 'blur(24px) saturate(180%)',
          borderRight: '1px solid rgba(99, 102, 241, 0.08)',
          boxShadow: '4px 0 24px rgba(0, 0, 0, 0.3), inset -1px 0 0 rgba(255, 255, 255, 0.03)',
        }}
      >
        {/* Logo */}
        <div className="flex items-center justify-between h-16 px-4" style={{ borderBottom: '1px solid rgba(99, 102, 241, 0.08)' }}>
          {sidebarOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-2.5"
            >
              <div className="w-9 h-9 rounded-xl gradient-bg flex items-center justify-center shadow-neon">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <span className="font-extrabold text-lg gradient-text tracking-tight">CampusCast</span>
            </motion.div>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="hidden lg:flex p-1.5 rounded-lg hover:bg-surface-800/60 text-surface-400 hover:text-white transition-all duration-200"
          >
            <ChevronLeft className={`w-5 h-5 transition-transform duration-300 ${!sidebarOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* Live indicator */}
        {broadcastStatus?.isLive && (
          <div className="mx-3 mt-3 p-2.5 rounded-xl border border-red-500/20" style={{
            background: 'linear-gradient(135deg, rgba(220, 38, 38, 0.08), rgba(239, 68, 68, 0.04))',
            boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.03), 0 4px 12px rgba(239, 68, 68, 0.08)',
          }}>
            <div className="flex items-center gap-2">
              <span className="live-badge text-[10px]">LIVE</span>
              {sidebarOpen && (
                <span className="text-xs text-red-400 font-medium truncate">
                  Broadcasting
                </span>
              )}
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = iconMap[item.icon];
            return (
              <NavLink
                key={item.id}
                to={item.path}
                end={item.path === '/admin'}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? 'active' : ''}`
                }
                onClick={() => setMobileOpen(false)}
              >
                {Icon && <Icon className="w-5 h-5 flex-shrink-0" />}
                {sidebarOpen && (
                  <span className="truncate">{item.label}</span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Status & User */}
        <div className="p-3 space-y-2" style={{ borderTop: '1px solid rgba(99, 102, 241, 0.08)' }}>
          {/* Connection Status */}
          <div className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-all duration-300
            ${connected
              ? 'text-emerald-400'
              : 'text-red-400'}`}
            style={{
              background: connected ? 'rgba(16, 185, 129, 0.06)' : 'rgba(239, 68, 68, 0.06)',
              boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.02)',
            }}
          >
            {connected ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
            {sidebarOpen && (connected ? 'Connected' : 'Disconnected')}
          </div>

          {/* Viewer count */}
          {sidebarOpen && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-surface-400">
              <Users className="w-4 h-4" />
              {viewerCount} viewer{viewerCount !== 1 ? 's' : ''} online
            </div>
          )}

          {/* User */}
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl" style={{
            background: 'rgba(99, 102, 241, 0.04)',
            border: '1px solid rgba(99, 102, 241, 0.06)',
          }}>
            <div className="w-8 h-8 rounded-full gradient-bg flex items-center justify-center text-white font-bold text-sm flex-shrink-0 shadow-depth-sm">
              {user?.displayName?.[0] || 'A'}
            </div>
            {sidebarOpen && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate">{user?.displayName}</p>
                <p className="text-xs text-surface-500 truncate capitalize">{user?.role?.replace('_', ' ')}</p>
              </div>
            )}
            <button onClick={handleLogout} className="p-1.5 rounded-lg hover:bg-red-500/10 text-surface-400 hover:text-red-400 transition-all duration-200">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative z-10">
        {/* Header */}
        <header className="h-16 flex items-center justify-between px-4 lg:px-6" style={{
          background: 'rgba(15, 23, 42, 0.5)',
          backdropFilter: 'blur(24px) saturate(180%)',
          borderBottom: '1px solid rgba(99, 102, 241, 0.06)',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
        }}>
          <button
            onClick={() => setMobileOpen(true)}
            className="lg:hidden p-2 rounded-lg hover:bg-surface-800 text-surface-400"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex-1" />

          <div className="flex items-center gap-3">
            {broadcastStatus?.isLive && (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full border border-red-500/20" style={{
                background: 'rgba(239, 68, 68, 0.06)',
                boxShadow: '0 2px 8px rgba(239, 68, 68, 0.1)',
              }}>
                <span className="live-badge text-[10px]">LIVE</span>
                <span className="text-xs text-red-400 font-medium">{viewerCount} viewers</span>
              </div>
            )}
            <div className={`w-2.5 h-2.5 rounded-full ${connected ? 'bg-emerald-400' : 'bg-red-400'} animate-pulse`}
              style={{ boxShadow: connected ? '0 0 8px rgba(52, 211, 153, 0.5)' : '0 0 8px rgba(248, 113, 113, 0.5)' }}
            />
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <AnimatePresence mode="wait">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

