import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useSocket } from '../../context/SocketContext';
import { analyticsAPI } from '../../api/endpoints';
import { formatDate, timeAgo } from '../../utils/helpers';
import {
  Monitor, Users, Radio, Bell, Activity, TrendingUp,
  Wifi, AlertTriangle, Clock, Eye
} from 'lucide-react';

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.1, duration: 0.4, ease: 'easeOut' },
  }),
};

export default function Dashboard() {
  const { viewerCount, broadcastStatus, connected } = useSocket();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
    const interval = setInterval(loadDashboard, 30000);
    return () => clearInterval(interval);
  }, []);

  async function loadDashboard() {
    try {
      const { data } = await analyticsAPI.getDashboard();
      if (data.success) setStats(data.data);
    } catch (err) {
      console.error('Dashboard load error:', err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Classrooms',
      value: stats?.stats?.totalClassrooms || 0,
      icon: Monitor,
      color: 'text-brand-400',
      bgColor: 'bg-brand-500/10',
      borderColor: 'border-brand-500/20',
    },
    {
      label: 'Active Viewers',
      value: viewerCount,
      icon: Users,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
      borderColor: 'border-emerald-500/20',
      live: true,
    },
    {
      label: 'Broadcast Status',
      value: broadcastStatus?.isLive ? 'LIVE' : 'Offline',
      icon: Radio,
      color: broadcastStatus?.isLive ? 'text-red-400' : 'text-surface-400',
      bgColor: broadcastStatus?.isLive ? 'bg-red-500/10' : 'bg-surface-800/50',
      borderColor: broadcastStatus?.isLive ? 'border-red-500/20' : 'border-surface-700',
      live: broadcastStatus?.isLive,
    },
    {
      label: "Today's Broadcasts",
      value: stats?.stats?.todayBroadcasts || 0,
      icon: Activity,
      color: 'text-violet-400',
      bgColor: 'bg-violet-500/10',
      borderColor: 'border-violet-500/20',
    },
    {
      label: 'Online Classrooms',
      value: stats?.stats?.onlineClassrooms || 0,
      icon: Wifi,
      color: 'text-cyan-400',
      bgColor: 'bg-cyan-500/10',
      borderColor: 'border-cyan-500/20',
    },
    {
      label: 'Peak Viewers',
      value: stats?.stats?.peakViewers || 0,
      icon: TrendingUp,
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/10',
      borderColor: 'border-amber-500/20',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-header mb-1">Dashboard</h1>
          <p className="text-surface-400 text-sm">Welcome back. Here's your school broadcast overview.</p>
        </div>
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium ${
          connected ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
          <div className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-400' : 'bg-red-400'} animate-pulse`} />
          {connected ? 'System Online' : 'Disconnected'}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {statCards.map((card, i) => (
          <motion.div
            key={card.label}
            custom={i}
            initial="hidden"
            animate="visible"
            variants={cardVariants}
            className={`stat-card border ${card.borderColor}`}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-surface-400 mb-1.5 uppercase tracking-wider">{card.label}</p>
                <p className={`text-3xl font-extrabold ${card.color}`} style={{ textShadow: '0 2px 10px rgba(0,0,0,0.2)' }}>
                  {card.live && card.value === 'LIVE' ? (
                    <span className="live-badge">{card.value}</span>
                  ) : card.value}
                </p>
              </div>
              <div className={`p-3 rounded-2xl ${card.bgColor} relative`} style={{
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.06), 0 4px 12px rgba(0,0,0,0.15)',
              }}>
                <card.icon className={`w-5 h-5 ${card.color}`} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Broadcasts */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-card p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Radio className="w-5 h-5 text-brand-400" />
            Recent Broadcasts
          </h3>
          <div className="space-y-3">
            {stats?.recentBroadcasts?.length > 0 ? (
              stats.recentBroadcasts.map((b) => (
                <div key={b.id} className="flex items-center justify-between p-3 rounded-xl bg-surface-800/30 hover:bg-surface-800/50 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${b.status === 'live' ? 'bg-red-400 animate-pulse' : 'bg-surface-600'}`} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">{b.title}</p>
                      <p className="text-xs text-surface-500">{b.started_by_name} • {timeAgo(b.started_at)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-surface-400">
                    <Eye className="w-3 h-3" />
                    {b.total_viewers || 0}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-surface-500 text-center py-4">No broadcasts yet</p>
            )}
          </div>
        </motion.div>

        {/* Recent Notifications */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-card p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Bell className="w-5 h-5 text-brand-400" />
            Recent Notifications
          </h3>
          <div className="space-y-3">
            {stats?.recentNotifications?.length > 0 ? (
              stats.recentNotifications.map((n) => (
                <div key={n.id} className="p-3 rounded-xl bg-surface-800/30 hover:bg-surface-800/50 transition-colors">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      n.priority === 'urgent' ? 'bg-red-500/20 text-red-400' :
                      n.priority === 'high' ? 'bg-amber-500/20 text-amber-400' :
                      'bg-brand-500/20 text-brand-400'
                    }`}>{n.type}</span>
                    <span className="text-xs text-surface-500">{timeAgo(n.created_at)}</span>
                  </div>
                  <p className="text-sm text-white font-medium">{n.title}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-surface-500 text-center py-4">No notifications yet</p>
            )}
          </div>
        </motion.div>
      </div>

      {/* Recent Alerts */}
      {stats?.recentAlerts?.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="glass-card p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            Recent Alerts
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {stats.recentAlerts.map((a) => (
              <div key={a.id} className={`p-3 rounded-xl border ${a.is_active ? 'bg-red-500/10 border-red-500/30' : 'bg-surface-800/30 border-surface-700'}`}>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-lg">{a.type === 'fire' ? '🔥' : a.type === 'earthquake' ? '🌍' : a.type === 'lockdown' ? '🔒' : '⚠️'}</span>
                  <span className="text-sm font-medium text-white">{a.title}</span>
                </div>
                <p className="text-xs text-surface-400">{a.triggered_by_name} • {timeAgo(a.activated_at || a.created_at)}</p>
                {a.is_active && <span className="text-xs text-red-400 font-bold mt-1 inline-block">ACTIVE</span>}
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
