import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { settingsAPI } from '../../api/endpoints';
import toast from 'react-hot-toast';
import { Settings, Save, Building, Palette, Radio, Shield, Brain } from 'lucide-react';

const categories = [
  { id: 'branding', label: 'School Branding', icon: Building },
  { id: 'streaming', label: 'Streaming', icon: Radio },
  { id: 'ai', label: 'AI Features', icon: Brain },
  { id: 'security', label: 'Security', icon: Shield },
];

export default function SettingsPage() {
  const [settings, setSettings] = useState({});
  const [grouped, setGrouped] = useState({});
  const [activeCategory, setActiveCategory] = useState('branding');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadSettings(); }, []);

  async function loadSettings() {
    try {
      const { data } = await settingsAPI.getAll();
      if (data.success) {
        setGrouped(data.data.grouped);
        const flat = {};
        data.data.settings.forEach(s => { flat[s.key] = s.value; });
        setSettings(flat);
      }
    } catch {} finally { setLoading(false); }
  }

  function handleChange(key, value) {
    setSettings(prev => ({ ...prev, [key]: value }));
  }

  async function handleSave() {
    setSaving(true);
    try {
      const updates = Object.entries(settings).map(([key, value]) => ({
        key, value: String(value),
        category: categories.find(c => grouped[c.id]?.[key] !== undefined)?.id || 'general',
      }));
      await settingsAPI.update({ settings: updates });
      toast.success('Settings saved!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally { setSaving(false); }
  }

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" /></div>;

  const renderFields = () => {
    switch (activeCategory) {
      case 'branding':
        return (
          <div className="space-y-4">
            <Field label="School Name" value={settings.school_name} onChange={v => handleChange('school_name', v)} />
            <Field label="School Tagline" value={settings.school_tagline} onChange={v => handleChange('school_tagline', v)} />
            <Field label="Primary Color" value={settings.primary_color} onChange={v => handleChange('primary_color', v)} type="color" />
          </div>
        );
      case 'streaming':
        return (
          <div className="space-y-4">
            <SelectField label="Default Resolution" value={settings.default_resolution} onChange={v => handleChange('default_resolution', v)}
              options={[['640x360', '360p'], ['854x480', '480p'], ['1280x720', '720p'], ['1920x1080', '1080p']]} />
            <SelectField label="Default Bitrate" value={settings.default_bitrate} onChange={v => handleChange('default_bitrate', v)}
              options={[['600k', '600k (Low)'], ['1200k', '1200k (Medium)'], ['2500k', '2500k (High)'], ['4500k', '4500k (Ultra)']]} />
            <Field label="Default Framerate" value={settings.default_framerate} onChange={v => handleChange('default_framerate', v)} type="number" />
            <Toggle label="Low Latency Mode" value={settings.low_latency_mode} onChange={v => handleChange('low_latency_mode', v)} />
            <Toggle label="Auto Record Broadcasts" value={settings.auto_record} onChange={v => handleChange('auto_record', v)} />
          </div>
        );
      case 'ai':
        return (
          <div className="space-y-4">
            <Toggle label="AI Announcements" value={settings.enable_ai_announcements} onChange={v => handleChange('enable_ai_announcements', v)} />
            <Toggle label="Text-to-Speech" value={settings.enable_tts} onChange={v => handleChange('enable_tts', v)} />
            <Toggle label="Live Captions" value={settings.enable_live_captions} onChange={v => handleChange('enable_live_captions', v)} />
            <SelectField label="Default Language" value={settings.default_language} onChange={v => handleChange('default_language', v)}
              options={[['en', 'English'], ['ur', 'Urdu'], ['hi', 'Hindi'], ['ks', 'Kashmiri']]} />
            <Field label="Notice Rotation (seconds)" value={settings.notice_rotation_interval} onChange={v => handleChange('notice_rotation_interval', v)} type="number" />
            <Toggle label="Show Quote of the Day" value={settings.show_quote_of_day} onChange={v => handleChange('show_quote_of_day', v)} />
          </div>
        );
      case 'security':
        return (
          <div className="space-y-4">
            <Field label="Session Timeout (seconds)" value={settings.session_timeout} onChange={v => handleChange('session_timeout', v)} type="number" />
            <Field label="Max Login Attempts" value={settings.max_login_attempts} onChange={v => handleChange('max_login_attempts', v)} type="number" />
          </div>
        );
      default: return null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="page-header">Settings</h1>
        <motion.button whileTap={{ scale: 0.95 }} onClick={handleSave} disabled={saving}
          className="btn-primary flex items-center gap-2">
          {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
          Save Changes
        </motion.button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Category Nav */}
        <div className="space-y-1">
          {categories.map(cat => (
            <button key={cat.id} onClick={() => setActiveCategory(cat.id)}
              className={`w-full sidebar-link ${activeCategory === cat.id ? 'active' : ''}`}>
              <cat.icon className="w-5 h-5" />
              <span>{cat.label}</span>
            </button>
          ))}
        </div>

        {/* Settings Form */}
        <motion.div key={activeCategory} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}
          className="lg:col-span-3 glass-card p-6">
          <h3 className="text-lg font-semibold text-white mb-6">{categories.find(c => c.id === activeCategory)?.label}</h3>
          {renderFields()}
        </motion.div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, type = 'text' }) {
  return (
    <div>
      <label className="block text-sm font-medium text-surface-300 mb-1">{label}</label>
      {type === 'color' ? (
        <div className="flex items-center gap-3">
          <input type="color" value={value || '#3b82f6'} onChange={e => onChange(e.target.value)} className="w-10 h-10 rounded-lg cursor-pointer border-0 bg-transparent" />
          <input type="text" value={value || ''} onChange={e => onChange(e.target.value)} className="input-field flex-1" />
        </div>
      ) : (
        <input type={type} value={value || ''} onChange={e => onChange(e.target.value)} className="input-field" />
      )}
    </div>
  );
}

function SelectField({ label, value, onChange, options }) {
  return (
    <div>
      <label className="block text-sm font-medium text-surface-300 mb-1">{label}</label>
      <select value={value || ''} onChange={e => onChange(e.target.value)} className="select-field">
        {options.map(([val, lab]) => <option key={val} value={val}>{lab}</option>)}
      </select>
    </div>
  );
}

function Toggle({ label, value, onChange }) {
  const isOn = value === 'true' || value === true;
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm font-medium text-surface-300">{label}</span>
      <button onClick={() => onChange(isOn ? 'false' : 'true')}
        className={`w-11 h-6 rounded-full transition-colors relative ${isOn ? 'bg-brand-500' : 'bg-surface-700'}`}>
        <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${isOn ? 'translate-x-6' : 'translate-x-1'}`} />
      </button>
    </div>
  );
}
