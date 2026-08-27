import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { alertAPI } from '../../api/endpoints';
import { useSocket } from '../../context/SocketContext';
import toast from 'react-hot-toast';
import { ShieldAlert, Flame, Mountain, Lock, AlertTriangle, XCircle } from 'lucide-react';
import { formatDate } from '../../utils/helpers';

const alertButtons = [
  { type: 'fire', icon: Flame, label: 'FIRE ALERT', emoji: '🔥', color: 'from-red-600 to-orange-600', hoverShadow: 'hover:shadow-[0_0_30px_rgba(239,68,68,0.4)]',
    description: 'Triggers immediate evacuation alert on all classroom displays' },
  { type: 'earthquake', icon: Mountain, label: 'EARTHQUAKE ALERT', emoji: '🌍', color: 'from-amber-600 to-yellow-600', hoverShadow: 'hover:shadow-[0_0_30px_rgba(245,158,11,0.4)]',
    description: 'Triggers Drop, Cover, Hold On alert on all displays' },
  { type: 'lockdown', icon: Lock, label: 'LOCKDOWN', emoji: '🔒', color: 'from-red-800 to-red-600', hoverShadow: 'hover:shadow-[0_0_30px_rgba(185,28,28,0.4)]',
    description: 'Triggers emergency lockdown on all classroom displays' },
  { type: 'custom', icon: AlertTriangle, label: 'CUSTOM ALERT', emoji: '⚠️', color: 'from-violet-600 to-purple-600', hoverShadow: 'hover:shadow-[0_0_30px_rgba(139,92,246,0.4)]',
    description: 'Send a custom emergency alert with your own message' },
];

export default function EmergencyAlerts() {
  const { activeAlert } = useSocket();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [customMessage, setCustomMessage] = useState('');

  useEffect(() => { loadHistory(); }, []);

  async function loadHistory() {
    try {
      const { data } = await alertAPI.getHistory();
      if (data.success) setHistory(data.data);
    } catch {}
  }

  async function handleTrigger(type) {
    const confirmMsg = `⚠️ TRIGGER ${type.toUpperCase()} ALERT?\n\nThis will immediately display a full-screen emergency alert on ALL connected classroom displays.\n\nProceed?`;
    if (!confirm(confirmMsg)) return;

    setLoading(true);
    try {
      await alertAPI.trigger({
        type,
        title: alertButtons.find(b => b.type === type)?.label,
        message: type === 'custom' ? customMessage : undefined,
      });
      toast.success(`${type.toUpperCase()} ALERT TRIGGERED!`, { icon: '🚨' });
      loadHistory();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to trigger alert');
    } finally { setLoading(false); }
  }

  async function handleDeactivateAll() {
    try {
      await alertAPI.deactivateAll();
      toast.success('All alerts deactivated');
      loadHistory();
    } catch (err) {
      toast.error('Failed to deactivate alerts');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-header mb-1">Emergency Alert System</h1>
          <p className="text-surface-400 text-sm">One-click emergency alerts to all classrooms</p>
        </div>
        {activeAlert && (
          <motion.button whileTap={{ scale: 0.95 }} onClick={handleDeactivateAll}
            className="btn-danger flex items-center gap-2">
            <XCircle className="w-4 h-4" /> Deactivate All
          </motion.button>
        )}
      </div>

      {/* Active Alert Banner */}
      {activeAlert && (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
          className="p-4 rounded-2xl bg-red-600/20 border-2 border-red-500/50 animate-pulse">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{alertButtons.find(b => b.type === activeAlert.type)?.emoji || '⚠️'}</span>
            <div>
              <h3 className="text-lg font-bold text-red-400">{activeAlert.title}</h3>
              <p className="text-sm text-red-300">{activeAlert.message}</p>
            </div>
            <span className="ml-auto live-badge bg-red-600">ACTIVE</span>
          </div>
        </motion.div>
      )}

      {/* Alert Buttons */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {alertButtons.map((btn, i) => (
          <motion.button key={btn.type} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            onClick={() => handleTrigger(btn.type)}
            disabled={loading}
            className={`relative overflow-hidden p-6 rounded-2xl text-left transition-all duration-300 ${btn.hoverShadow}
              bg-gradient-to-br ${btn.color} disabled:opacity-50`}>
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-3xl">{btn.emoji}</span>
                <h3 className="text-xl font-bold text-white">{btn.label}</h3>
              </div>
              <p className="text-sm text-white/70">{btn.description}</p>
            </div>
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
          </motion.button>
        ))}
      </div>

      {/* Custom Message */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="glass-card p-6">
        <h3 className="text-sm font-semibold text-surface-300 mb-3">Custom Alert Message</h3>
        <textarea value={customMessage} onChange={e => setCustomMessage(e.target.value)}
          className="input-field min-h-[80px] resize-y mb-2" placeholder="Enter custom emergency message for custom alerts..." />
        <p className="text-xs text-surface-500">This message will be used when you trigger a Custom Alert.</p>
      </motion.div>

      {/* History */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="glass-card p-6">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-brand-400" /> Alert History
        </h3>
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {history.length > 0 ? history.map(a => (
            <div key={a.id} className="flex items-center justify-between p-3 rounded-xl bg-surface-800/30">
              <div className="flex items-center gap-2">
                <span>{alertButtons.find(b => b.type === a.type)?.emoji || '⚠️'}</span>
                <div>
                  <p className="text-sm font-medium text-white">{a.title}</p>
                  <p className="text-xs text-surface-500">{a.triggered_by_name} • {formatDate(a.activated_at)}</p>
                </div>
              </div>
              {a.is_active && <span className="text-xs text-red-400 font-bold">ACTIVE</span>}
            </div>
          )) : <p className="text-sm text-surface-500 text-center py-4">No alerts triggered yet</p>}
        </div>
      </motion.div>
    </div>
  );
}
