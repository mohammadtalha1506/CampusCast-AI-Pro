import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { notificationAPI, aiAPI } from '../../api/endpoints';
import toast from 'react-hot-toast';
import { Bell, Send, Sparkles, Volume2, Globe, Trash2 } from 'lucide-react';
import { formatDate } from '../../utils/helpers';

export default function NotificationCenter() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ title: '', message: '', type: 'notice', priority: 'normal' });
  const [aiLoading, setAiLoading] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => { loadNotifications(); }, []);

  async function loadNotifications() {
    try {
      const { data } = await notificationAPI.getAll();
      if (data.success) setNotifications(data.data.notifications);
    } catch {} finally { setLoading(false); }
  }

  async function handleSend(e) {
    e.preventDefault();
    if (!form.title.trim() || !form.message.trim()) return toast.error('Title and message are required');
    setSending(true);
    try {
      await notificationAPI.create(form);
      toast.success('Notification sent to all classrooms!');
      setForm({ title: '', message: '', type: 'notice', priority: 'normal' });
      loadNotifications();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Send failed');
    } finally { setSending(false); }
  }

  async function handleAIEnhance() {
    if (!form.message.trim()) return toast.error('Write a message first');
    setAiLoading(true);
    try {
      const { data } = await aiAPI.generateAnnouncement({ text: form.message, type: form.type });
      if (data.success) {
        setForm(prev => ({ ...prev, message: data.data.professional }));
        toast.success('Message enhanced by AI!');
      }
    } catch { toast.error('AI enhancement failed'); }
    finally { setAiLoading(false); }
  }

  async function handleTTS() {
    if (!form.message.trim()) return toast.error('Write a message first');
    try {
      await aiAPI.textToSpeech({ text: form.message, broadcast: true });
      toast.success('Voice announcement sent to all classrooms!');
    } catch { toast.error('TTS failed'); }
  }

  async function handleDelete(id) {
    try {
      await notificationAPI.delete(id);
      toast.success('Notification deleted');
      loadNotifications();
    } catch {}
  }

  return (
    <div className="space-y-6">
      <h1 className="page-header">Notification Center</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Compose */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Send className="w-5 h-5 text-brand-400" /> Compose
          </h3>
          <form onSubmit={handleSend} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-surface-400 mb-1">Type</label>
                <select value={form.type} onChange={e => setForm({...form, type: e.target.value})} className="select-field text-sm">
                  <option value="notice">Notice</option>
                  <option value="announcement">Announcement</option>
                  <option value="message">Message</option>
                  <option value="event">Event</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-surface-400 mb-1">Priority</label>
                <select value={form.priority} onChange={e => setForm({...form, priority: e.target.value})} className="select-field text-sm">
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-surface-400 mb-1">Title</label>
              <input value={form.title} onChange={e => setForm({...form, title: e.target.value})} className="input-field" placeholder="Notice title..." required />
            </div>
            <div>
              <label className="block text-xs font-medium text-surface-400 mb-1">Message</label>
              <textarea value={form.message} onChange={e => setForm({...form, message: e.target.value})} className="input-field min-h-[120px] resize-y" placeholder="Write your message here... or type casually and let AI enhance it!" required />
            </div>

            <div className="flex items-center gap-2">
              <button type="button" onClick={handleAIEnhance} disabled={aiLoading}
                className="btn-ghost btn-sm flex items-center gap-1.5 text-xs">
                {aiLoading ? <div className="w-3 h-3 border border-brand-500 border-t-transparent rounded-full animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-brand-400" />}
                AI Enhance
              </button>
              <button type="button" onClick={handleTTS} className="btn-ghost btn-sm flex items-center gap-1.5 text-xs">
                <Volume2 className="w-3.5 h-3.5 text-brand-400" /> Voice Announce
              </button>
            </div>

            <button type="submit" disabled={sending} className="btn-primary w-full flex items-center justify-center gap-2">
              {sending ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Send className="w-4 h-4" />}
              Send Notification
            </button>
          </form>
        </motion.div>

        {/* History */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Bell className="w-5 h-5 text-brand-400" /> Sent Notifications
          </h3>
          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
            {notifications.length > 0 ? notifications.map(n => (
              <div key={n.id} className="p-3 rounded-xl bg-surface-800/30 hover:bg-surface-800/50 transition-colors group">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold uppercase ${
                        n.priority === 'urgent' ? 'bg-red-500/20 text-red-400' :
                        n.priority === 'high' ? 'bg-amber-500/20 text-amber-400' :
                        'bg-brand-500/20 text-brand-400'}`}>{n.type}</span>
                      <span className="text-[10px] text-surface-500">{formatDate(n.created_at)}</span>
                    </div>
                    <h4 className="text-sm font-medium text-white">{n.title}</h4>
                    <p className="text-xs text-surface-400 mt-1 line-clamp-2">{n.message}</p>
                  </div>
                  <button onClick={() => handleDelete(n.id)} className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-surface-700 text-surface-500 hover:text-red-400 transition-all">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )) : <p className="text-sm text-surface-500 text-center py-8">No notifications sent yet</p>}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
