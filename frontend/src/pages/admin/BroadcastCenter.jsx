import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { broadcastAPI, aiAPI } from '../../api/endpoints';
import { useSocket } from '../../context/SocketContext';
import toast from 'react-hot-toast';
import { Video, Mic, Play, Square, RefreshCw, MonitorSpeaker, Activity, Wifi, Settings2 } from 'lucide-react';

export default function BroadcastCenter() {
  const { broadcastStatus, viewerCount } = useSocket();
  const [devices, setDevices] = useState({ video: [], audio: [], ffmpeg: {} });
  const [selectedCamera, setSelectedCamera] = useState('');
  const [selectedMic, setSelectedMic] = useState('');
  const [resolution, setResolution] = useState('1280x720');
  const [bitrate, setBitrate] = useState('1200k');
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    loadDevices();
    loadStatus();
    const interval = setInterval(loadStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  async function loadDevices() {
    try {
      const { data } = await aiAPI.getDevices('true');
      if (data.success) setDevices(data.data);
    } catch {}
  }

  async function loadStatus() {
    try {
      const { data } = await broadcastAPI.getStatus();
      if (data.success) setStatus(data.data);
    } catch {}
  }

  async function handleStart() {
    if (!title.trim()) return toast.error('Please enter a broadcast title');
    setLoading(true);
    try {
      const { data } = await broadcastAPI.start({
        title,
        camera_source: selectedCamera,
        audio_source: selectedMic,
        resolution,
        bitrate,
      });
      if (data.success) {
        toast.success('Broadcast started!');
        loadStatus();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to start broadcast');
    } finally {
      setLoading(false);
    }
  }

  async function handleStop() {
    setLoading(true);
    try {
      const { data } = await broadcastAPI.stop();
      if (data.success) {
        toast.success('Broadcast stopped');
        loadStatus();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to stop broadcast');
    } finally {
      setLoading(false);
    }
  }

  const isLive = status?.isLive || broadcastStatus?.isLive;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-header mb-1">Broadcast Center</h1>
          <p className="text-surface-400 text-sm">Manage live broadcasts to all classrooms</p>
        </div>
        {isLive && <span className="live-badge">LIVE</span>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Controls */}
        <div className="lg:col-span-2 space-y-4">
          {/* Broadcast Title */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Settings2 className="w-5 h-5 text-brand-400" />
              Broadcast Configuration
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-surface-300 mb-2">Broadcast Title</label>
                <input
                  id="broadcast-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="input-field"
                  placeholder="e.g., Morning Assembly, Principal's Address..."
                  disabled={isLive}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Camera */}
                <div>
                  <label className="block text-sm font-medium text-surface-300 mb-2 flex items-center gap-2">
                    <Video className="w-4 h-4 text-brand-400" /> Camera Source
                  </label>
                  <select
                    id="camera-select"
                    value={selectedCamera}
                    onChange={(e) => setSelectedCamera(e.target.value)}
                    className="select-field"
                    disabled={isLive}
                  >
                    <option value="">Auto Detect</option>
                    {devices.video?.map((d, i) => (
                      <option key={i} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>

                {/* Microphone */}
                <div>
                  <label className="block text-sm font-medium text-surface-300 mb-2 flex items-center gap-2">
                    <Mic className="w-4 h-4 text-brand-400" /> Audio Source
                  </label>
                  <select
                    id="mic-select"
                    value={selectedMic}
                    onChange={(e) => setSelectedMic(e.target.value)}
                    className="select-field"
                    disabled={isLive}
                  >
                    <option value="">Auto Detect</option>
                    {devices.audio?.map((d, i) => (
                      <option key={i} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>

                {/* Resolution */}
                <div>
                  <label className="block text-sm font-medium text-surface-300 mb-2">Resolution</label>
                  <select
                    id="resolution-select"
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                    className="select-field"
                    disabled={isLive}
                  >
                    <option value="640x360">360p (640×360)</option>
                    <option value="854x480">480p (854×480)</option>
                    <option value="1280x720">720p (1280×720)</option>
                    <option value="1920x1080">1080p (1920×1080)</option>
                  </select>
                </div>

                {/* Bitrate */}
                <div>
                  <label className="block text-sm font-medium text-surface-300 mb-2">Bitrate</label>
                  <select
                    id="bitrate-select"
                    value={bitrate}
                    onChange={(e) => setBitrate(e.target.value)}
                    className="select-field"
                    disabled={isLive}
                  >
                    <option value="600k">600k (Low)</option>
                    <option value="1200k">1200k (Medium)</option>
                    <option value="2500k">2500k (High)</option>
                    <option value="4500k">4500k (Ultra)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => loadDevices()}
                  className="btn-ghost btn-sm flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" /> Refresh Devices
                </button>
              </div>
            </div>
          </motion.div>

          {/* Start/Stop Button */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            {isLive ? (
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={handleStop}
                disabled={loading}
                className="w-full py-5 rounded-2xl font-bold text-xl text-white gradient-bg-danger 
                  hover:shadow-neon-red transition-all duration-300 flex items-center justify-center gap-3
                  disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <Square className="w-6 h-6" fill="white" />
                    STOP BROADCAST
                  </>
                )}
              </motion.button>
            ) : (
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={handleStart}
                disabled={loading}
                className="w-full py-5 rounded-2xl font-bold text-xl text-white gradient-bg-success
                  hover:shadow-lg transition-all duration-300 flex items-center justify-center gap-3
                  disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <Play className="w-6 h-6" fill="white" />
                    START BROADCAST
                  </>
                )}
              </motion.button>
            )}
          </motion.div>
        </div>

        {/* Status Panel */}
        <div className="space-y-4">
          {/* FFmpeg Status */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="glass-card p-5">
            <h3 className="text-sm font-semibold text-surface-300 mb-3 flex items-center gap-2">
              <MonitorSpeaker className="w-4 h-4" /> FFmpeg Status
            </h3>
            <div className={`flex items-center gap-2 text-sm ${devices.ffmpeg?.installed ? 'text-emerald-400' : 'text-red-400'}`}>
              <div className={`w-2.5 h-2.5 rounded-full ${devices.ffmpeg?.installed ? 'bg-emerald-400' : 'bg-red-400'}`} />
              {devices.ffmpeg?.installed ? `Installed (${devices.ffmpeg?.version || 'unknown'})` : 'Not Detected'}
            </div>
          </motion.div>

          {/* Stream Health */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card p-5">
            <h3 className="text-sm font-semibold text-surface-300 mb-3 flex items-center gap-2">
              <Activity className="w-4 h-4" /> Stream Health
            </h3>
            <div className="space-y-3">
              <InfoRow label="Status" value={isLive ? 'LIVE' : 'Offline'} color={isLive ? 'text-red-400' : 'text-surface-500'} />
              <InfoRow label="FPS" value={status?.fps || '—'} />
              <InfoRow label="Bitrate" value={status?.bitrate || '—'} />
              <InfoRow label="Uptime" value={status?.uptime ? `${Math.floor(status.uptime / 60)}m ${status.uptime % 60}s` : '—'} />
              <InfoRow label="Errors" value={status?.errors || 0} color={status?.errors > 0 ? 'text-amber-400' : undefined} />
            </div>
          </motion.div>

          {/* Viewers */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="glass-card p-5">
            <h3 className="text-sm font-semibold text-surface-300 mb-3 flex items-center gap-2">
              <Wifi className="w-4 h-4" /> Connected Viewers
            </h3>
            <p className="text-3xl font-bold text-brand-400">{viewerCount}</p>
            <p className="text-xs text-surface-500 mt-1">classrooms connected</p>
          </motion.div>

          {/* Devices Found */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card p-5">
            <h3 className="text-sm font-semibold text-surface-300 mb-3">Detected Devices</h3>
            <div className="space-y-2">
              <InfoRow label="Video Devices" value={devices.video?.length || 0} />
              <InfoRow label="Audio Devices" value={devices.audio?.length || 0} />
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value, color }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-surface-500">{label}</span>
      <span className={`text-sm font-medium ${color || 'text-white'}`}>{value}</span>
    </div>
  );
}
