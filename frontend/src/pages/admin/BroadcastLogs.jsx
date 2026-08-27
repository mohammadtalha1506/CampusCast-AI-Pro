import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { broadcastAPI, recordingAPI } from '../../api/endpoints';
import { formatDate, formatDuration } from '../../utils/helpers';
import { FileText, Play, Download, Trash2, Eye, Clock, Radio } from 'lucide-react';

export default function BroadcastLogs() {
  const [broadcasts, setBroadcasts] = useState([]);
  const [recordings, setRecordings] = useState([]);
  const [tab, setTab] = useState('broadcasts');
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    try {
      const [bRes, rRes] = await Promise.all([
        broadcastAPI.getHistory(),
        recordingAPI.getAll(),
      ]);
      if (bRes.data.success) setBroadcasts(bRes.data.data.broadcasts);
      if (rRes.data.success) setRecordings(rRes.data.data.recordings);
    } catch {} finally { setLoading(false); }
  }

  async function deleteRecording(id) {
    if (!confirm('Delete this recording?')) return;
    try { await recordingAPI.delete(id); loadData(); } catch {}
  }

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <h1 className="page-header">Broadcast Logs</h1>

      {/* Tabs */}
      <div className="flex gap-2">
        {['broadcasts', 'recordings'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${tab === t ? 'gradient-bg text-white' : 'text-surface-400 hover:text-white hover:bg-surface-800'}`}>
            {t === 'broadcasts' ? 'Broadcast History' : 'Recordings'}
          </button>
        ))}
      </div>

      {tab === 'broadcasts' ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-surface-800">
                  <th className="text-left p-4 text-xs font-semibold text-surface-400 uppercase">Title</th>
                  <th className="text-left p-4 text-xs font-semibold text-surface-400 uppercase">Status</th>
                  <th className="text-left p-4 text-xs font-semibold text-surface-400 uppercase">Started By</th>
                  <th className="text-left p-4 text-xs font-semibold text-surface-400 uppercase">Date</th>
                  <th className="text-left p-4 text-xs font-semibold text-surface-400 uppercase">Viewers</th>
                </tr>
              </thead>
              <tbody>
                {broadcasts.map(b => (
                  <tr key={b.id} className="border-b border-surface-800/50 hover:bg-surface-800/30 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <Radio className="w-4 h-4 text-brand-400" />
                        <span className="font-medium text-white">{b.title}</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        b.status === 'live' ? 'bg-red-500/20 text-red-400' :
                        b.status === 'stopped' ? 'bg-surface-700 text-surface-400' :
                        'bg-amber-500/20 text-amber-400'
                      }`}>{b.status}</span>
                    </td>
                    <td className="p-4 text-surface-300">{b.started_by_name}</td>
                    <td className="p-4 text-surface-400 text-xs">{formatDate(b.started_at)}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-1 text-surface-300">
                        <Eye className="w-3 h-3" />{b.total_viewers || 0}
                      </div>
                    </td>
                  </tr>
                ))}
                {broadcasts.length === 0 && (
                  <tr><td colSpan={5} className="p-8 text-center text-surface-500">No broadcasts recorded yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </motion.div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recordings.length > 0 ? recordings.map(r => (
            <div key={r.id} className="glass-card p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h4 className="font-medium text-white">{r.broadcast_title || r.filename}</h4>
                  <p className="text-xs text-surface-500 mt-1">{formatDate(r.created_at)}</p>
                </div>
                {r.exists ? (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">Available</span>
                ) : (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/20 text-red-400">Missing</span>
                )}
              </div>
              <div className="flex items-center gap-4 text-xs text-surface-400 mb-3">
                <span>{r.file_size_formatted}</span>
                <span>{r.duration_formatted}</span>
              </div>
              <div className="flex items-center gap-2">
                {r.exists && (
                  <a href={recordingAPI.getDownloadUrl(r.id)} className="btn-ghost btn-sm flex items-center gap-1" download>
                    <Download className="w-3 h-3" /> Download
                  </a>
                )}
                <button onClick={() => deleteRecording(r.id)} className="p-1.5 rounded-lg hover:bg-surface-800 text-surface-400 hover:text-red-400 transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )) : <p className="text-sm text-surface-500 col-span-2 text-center py-8">No recordings available</p>}
        </motion.div>
      )}
    </div>
  );
}
