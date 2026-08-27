import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { overlayAPI } from '../../api/endpoints';
import toast from 'react-hot-toast';
import { Layers, Type, ScrollText, Flag, Plus, Trash2, Eye, EyeOff } from 'lucide-react';

export default function OverlaySystem() {
  const [overlays, setOverlays] = useState([]);
  const [form, setForm] = useState({ type: 'text', content: '', style: {} });
  const [creating, setCreating] = useState(false);

  useEffect(() => { loadOverlays(); }, []);

  async function loadOverlays() {
    try { const { data } = await overlayAPI.getAll(); if (data.success) setOverlays(data.data); } catch {}
  }

  async function handleCreate(e) {
    e.preventDefault();
    if (!form.content.trim()) return toast.error('Content is required');
    setCreating(true);
    try {
      await overlayAPI.create(form);
      toast.success('Overlay created');
      setForm({ type: 'text', content: '', style: {} });
      loadOverlays();
    } catch (err) { toast.error(err.response?.data?.message || 'Create failed'); }
    finally { setCreating(false); }
  }

  async function handleToggle(id, isActive) {
    try {
      if (isActive) { await overlayAPI.deactivate(id); toast.success('Overlay hidden'); }
      else { await overlayAPI.activate(id); toast.success('Overlay shown on all classrooms'); }
      loadOverlays();
    } catch {}
  }

  async function handleDelete(id) {
    try { await overlayAPI.delete(id); toast.success('Overlay deleted'); loadOverlays(); } catch {}
  }

  const typeIcons = { text: Type, ticker: ScrollText, banner: Flag };

  return (
    <div className="space-y-6">
      <h1 className="page-header">Overlay System</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Create */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Plus className="w-5 h-5 text-brand-400" /> Create Overlay
          </h3>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-surface-400 mb-2">Type</label>
              <div className="grid grid-cols-3 gap-2">
                {['text', 'ticker', 'banner'].map(t => (
                  <button key={t} type="button" onClick={() => setForm({ ...form, type: t })}
                    className={`p-3 rounded-xl border text-center transition-all ${form.type === t ? 'border-brand-500 bg-brand-500/10 text-brand-400' : 'border-surface-700 text-surface-400 hover:border-surface-500'}`}>
                    <span className="text-xs font-medium capitalize">{t}</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-surface-400 mb-1">Content</label>
              <textarea value={form.content} onChange={e => setForm({ ...form, content: e.target.value })}
                className="input-field min-h-[100px] resize-y" placeholder={
                  form.type === 'ticker' ? 'Scrolling text message...' :
                  form.type === 'banner' ? 'Event banner message...' :
                  'Text overlay content...'} required />
            </div>

            {/* Preview */}
            <div className="rounded-xl bg-surface-800/50 border border-surface-700 p-4">
              <p className="text-xs text-surface-500 mb-2">Preview:</p>
              {form.type === 'ticker' ? (
                <div className="overflow-hidden rounded-lg bg-brand-600/20 py-2 px-4">
                  <p className="text-sm text-brand-300 whitespace-nowrap animate-ticker">{form.content || 'Ticker text...'}</p>
                </div>
              ) : form.type === 'banner' ? (
                <div className="rounded-lg bg-gradient-to-r from-brand-600/30 to-violet-600/30 p-3 text-center">
                  <p className="text-sm font-semibold text-white">{form.content || 'Banner text...'}</p>
                </div>
              ) : (
                <div className="rounded-lg bg-surface-900/50 p-3">
                  <p className="text-sm text-white">{form.content || 'Overlay text...'}</p>
                </div>
              )}
            </div>

            <button type="submit" disabled={creating} className="btn-primary w-full">Create Overlay</button>
          </form>
        </motion.div>

        {/* List */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Layers className="w-5 h-5 text-brand-400" /> Active Overlays
          </h3>
          <div className="space-y-3 max-h-[500px] overflow-y-auto">
            {overlays.length > 0 ? overlays.map(o => {
              const Icon = typeIcons[o.type] || Type;
              return (
                <div key={o.id} className={`p-4 rounded-xl transition-all ${o.is_active ? 'bg-brand-500/10 border border-brand-500/30' : 'bg-surface-800/30 border border-surface-700'}`}>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2 mb-2">
                      <Icon className="w-4 h-4 text-brand-400" />
                      <span className="text-xs font-medium text-surface-300 uppercase">{o.type}</span>
                      {o.is_active && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold">VISIBLE</span>}
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => handleToggle(o.id, o.is_active)}
                        className="p-1.5 rounded-lg hover:bg-surface-700 transition-colors" title={o.is_active ? 'Hide' : 'Show'}>
                        {o.is_active ? <EyeOff className="w-4 h-4 text-surface-400" /> : <Eye className="w-4 h-4 text-surface-400" />}
                      </button>
                      <button onClick={() => handleDelete(o.id)} className="p-1.5 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-red-400 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-white line-clamp-2">{o.content}</p>
                </div>
              );
            }) : <p className="text-sm text-surface-500 text-center py-8">No overlays created</p>}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
