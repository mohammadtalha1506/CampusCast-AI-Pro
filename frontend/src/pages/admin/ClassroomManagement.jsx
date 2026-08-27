import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { classroomAPI } from '../../api/endpoints';
import toast from 'react-hot-toast';
import { Monitor, Plus, Pencil, Trash2, Key, X, Wifi, WifiOff } from 'lucide-react';

export default function ClassroomManagement() {
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingClassroom, setEditingClassroom] = useState(null);
  const [credentials, setCredentials] = useState(null);
  const [form, setForm] = useState({ name: '', room_number: '', building: '', floor: '' });

  useEffect(() => { loadClassrooms(); }, []);

  async function loadClassrooms() {
    try {
      const { data } = await classroomAPI.getAll();
      if (data.success) setClassrooms(data.data);
    } catch {} finally { setLoading(false); }
  }

  function openCreate() {
    setEditingClassroom(null);
    setForm({ name: '', room_number: '', building: '', floor: '' });
    setShowModal(true);
  }

  function openEdit(cls) {
    setEditingClassroom(cls);
    setForm({ name: cls.name, room_number: cls.room_number, building: cls.building, floor: cls.floor });
    setShowModal(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (editingClassroom) {
        await classroomAPI.update(editingClassroom.id, form);
        toast.success('Classroom updated');
      } else {
        const { data } = await classroomAPI.create(form);
        if (data.data?.credentials) {
          setCredentials(data.data.credentials);
        }
        toast.success('Classroom created');
      }
      setShowModal(false);
      loadClassrooms();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this classroom? The login account will also be removed.')) return;
    try {
      await classroomAPI.delete(id);
      toast.success('Classroom deleted');
      loadClassrooms();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  }

  async function handleResetCredentials(id) {
    try {
      const { data } = await classroomAPI.resetCredentials(id);
      if (data.success) {
        setCredentials(data.data);
        toast.success('Credentials reset');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed');
    }
  }

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-header mb-1">Classroom Management</h1>
          <p className="text-surface-400 text-sm">{classrooms.length} classrooms registered</p>
        </div>
        <motion.button whileTap={{ scale: 0.95 }} onClick={openCreate} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Classroom
        </motion.button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {classrooms.map((cls, i) => (
          <motion.div key={cls.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="glass-card p-5 hover:border-brand-500/30 transition-all">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl ${cls.is_online ? 'bg-emerald-500/10' : 'bg-surface-800'}`}>
                  {cls.is_online ? <Wifi className="w-5 h-5 text-emerald-400" /> : <WifiOff className="w-5 h-5 text-surface-500" />}
                </div>
                <div>
                  <h3 className="font-semibold text-white">{cls.name}</h3>
                  <p className="text-xs text-surface-400">Room {cls.room_number}</p>
                </div>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${cls.is_online ? 'bg-emerald-500/20 text-emerald-400' : 'bg-surface-700 text-surface-400'}`}>
                {cls.is_online ? 'Online' : 'Offline'}
              </span>
            </div>

            <div className="text-xs text-surface-500 space-y-1 mb-4">
              {cls.building && <p>Building: {cls.building}</p>}
              {cls.floor && <p>Floor: {cls.floor}</p>}
              {cls.login_username && <p>Login: <span className="text-surface-300 font-mono">{cls.login_username}</span></p>}
            </div>

            <div className="flex items-center gap-2">
              <button onClick={() => openEdit(cls)} className="flex-1 btn-ghost btn-sm flex items-center justify-center gap-1">
                <Pencil className="w-3 h-3" /> Edit
              </button>
              <button onClick={() => handleResetCredentials(cls.id)} className="p-1.5 rounded-lg hover:bg-surface-800 text-surface-400 hover:text-amber-400 transition-colors" title="Reset Credentials">
                <Key className="w-4 h-4" />
              </button>
              <button onClick={() => handleDelete(cls.id)} className="p-1.5 rounded-lg hover:bg-surface-800 text-surface-400 hover:text-red-400 transition-colors" title="Delete">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Create/Edit Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowModal(false)}>
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="glass-card p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-white">{editingClassroom ? 'Edit' : 'Add'} Classroom</h3>
                <button onClick={() => setShowModal(false)} className="p-1 rounded-lg hover:bg-surface-800 text-surface-400"><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-surface-300 mb-1">Classroom Name</label>
                  <input value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="input-field" placeholder="e.g., Class 1-A" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-300 mb-1">Room Number</label>
                  <input value={form.room_number} onChange={e => setForm({...form, room_number: e.target.value})} className="input-field" placeholder="e.g., 101" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-300 mb-1">Building</label>
                  <input value={form.building} onChange={e => setForm({...form, building: e.target.value})} className="input-field" placeholder="e.g., Main Block" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-300 mb-1">Floor</label>
                  <input value={form.floor} onChange={e => setForm({...form, floor: e.target.value})} className="input-field" placeholder="e.g., Ground Floor" />
                </div>
                <button type="submit" className="btn-primary w-full">{editingClassroom ? 'Update' : 'Create'} Classroom</button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Credentials Modal */}
      <AnimatePresence>
        {credentials && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setCredentials(null)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="glass-card p-6 w-full max-w-sm text-center" onClick={e => e.stopPropagation()}>
              <Key className="w-10 h-10 text-brand-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-white mb-4">Classroom Credentials</h3>
              <div className="space-y-3 text-left bg-surface-800/50 rounded-xl p-4 mb-4">
                <div><span className="text-xs text-surface-400">Username:</span><p className="font-mono text-brand-400">{credentials.username}</p></div>
                <div><span className="text-xs text-surface-400">Password:</span><p className="font-mono text-brand-400">{credentials.password}</p></div>
              </div>
              <p className="text-xs text-surface-500 mb-4">Save these credentials. The password cannot be recovered.</p>
              <button onClick={() => setCredentials(null)} className="btn-primary w-full">Done</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
