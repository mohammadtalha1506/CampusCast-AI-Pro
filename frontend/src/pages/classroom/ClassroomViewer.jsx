import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Hls from 'hls.js';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { settingsAPI, notificationAPI, alertAPI } from '../../api/endpoints';
import { ALERT_CONFIG } from '../../utils/constants';
import { generateAlertSound, stopAlertSound, playNotificationSound, formatDate } from '../../utils/helpers';
import { Maximize, Volume2, VolumeX, Wifi, WifiOff, X } from 'lucide-react';

export default function ClassroomViewer() {
  const { user, logout } = useAuth();
  const { broadcastStatus, activeAlert, notifications, overlays, captions, ttsPayload, connected } = useSocket();
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const alertSoundRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [autoplayFailed, setAutoplayFailed] = useState(false);
  const [schoolSettings, setSchoolSettings] = useState({});
  const [activeNotices, setActiveNotices] = useState([]);
  const [currentNoticeIndex, setCurrentNoticeIndex] = useState(0);
  const [showNotification, setShowNotification] = useState(null);
  const controlsTimerRef = useRef(null);

  const isLive = broadcastStatus?.isLive;

  // Load school settings and notices
  useEffect(() => {
    loadSettings();
    loadNotices();
    const interval = setInterval(loadNotices, 60000);
    return () => clearInterval(interval);
  }, []);

  async function loadSettings() {
    try { const { data } = await settingsAPI.getPublic(); if (data.success) setSchoolSettings(data.data); } catch {}
  }

  async function loadNotices() {
    try { const { data } = await notificationAPI.getActive(); if (data.success) setActiveNotices(data.data); } catch {}
  }

  // Auto-rotate notices
  useEffect(() => {
    if (activeNotices.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentNoticeIndex(prev => (prev + 1) % activeNotices.length);
    }, (parseInt(schoolSettings.notice_rotation_interval) || 10) * 1000);
    return () => clearInterval(interval);
  }, [activeNotices, schoolSettings.notice_rotation_interval]);

  // HLS Player
  useEffect(() => {
    if (!isLive || !broadcastStatus?.streamUrl) {
      destroyHls();
      return;
    }

    const streamUrl = broadcastStatus.streamUrl;
    const video = videoRef.current;
    if (!video) return;

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        liveSyncDurationCount: 3,
        liveMaxLatencyDurationCount: 10,
        liveDurationInfinity: true,
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
      });

      hls.loadSource(streamUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch((err) => {
          console.warn('Autoplay prevented:', err);
          setAutoplayFailed(true);
        });
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            setTimeout(() => hls.startLoad(), 3000);
          } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            hls.recoverMediaError();
          }
        }
      });

      hlsRef.current = hls;
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = streamUrl;
      video.play().catch((err) => {
        console.warn('Autoplay prevented:', err);
        setAutoplayFailed(true);
      });
    }

    return () => destroyHls();
  }, [isLive, broadcastStatus?.streamUrl]);

  function destroyHls() {
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
  }

  // Alert sound management
  useEffect(() => {
    if (activeAlert) {
      const config = ALERT_CONFIG[activeAlert.type] || ALERT_CONFIG.custom;
      alertSoundRef.current = generateAlertSound(activeAlert.type);
    } else {
      stopAlertSound(alertSoundRef.current);
      alertSoundRef.current = null;
    }
    return () => stopAlertSound(alertSoundRef.current);
  }, [activeAlert]);

  // TTS playback
  useEffect(() => {
    if (ttsPayload && 'speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(ttsPayload.text);
      utterance.rate = ttsPayload.rate || 0.9;
      utterance.pitch = ttsPayload.pitch || 1;
      utterance.volume = ttsPayload.volume || 1;
      window.speechSynthesis.speak(utterance);
    }
  }, [ttsPayload]);

  // Notification popup
  useEffect(() => {
    if (notifications.length > 0) {
      const latest = notifications[0];
      setShowNotification(latest);
      playNotificationSound();
      const timer = setTimeout(() => setShowNotification(null), 10000);
      return () => clearTimeout(timer);
    }
  }, [notifications]);

  // Auto fullscreen on mount
  useEffect(() => {
    if (user?.role === 'classroom') {
      setTimeout(() => {
        document.documentElement.requestFullscreen?.().catch(() => {});
      }, 1000);
    }
  }, []);

  // Fullscreen change listener
  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

  // Mouse movement for controls
  const handleMouseMove = useCallback(() => {
    setShowControls(true);
    if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
    controlsTimerRef.current = setTimeout(() => setShowControls(false), 3000);
  }, []);

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  }

  function toggleMute() {
    if (videoRef.current) {
      videoRef.current.muted = !videoRef.current.muted;
      setMuted(!muted);
    }
  }

  const alertConfig = activeAlert ? (ALERT_CONFIG[activeAlert.type] || ALERT_CONFIG.custom) : null;
  const currentNotice = activeNotices[currentNoticeIndex];
  const schoolName = schoolSettings.school_name || 'CampusCast Academy';

  // Get current time info for notice board
  const now = new Date();
  const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  return (
    <div className="fixed inset-0 bg-black overflow-hidden cursor-none" onMouseMove={handleMouseMove} onClick={handleMouseMove}>

      {/* === EMERGENCY ALERT OVERLAY === */}
      <AnimatePresence>
        {activeAlert && alertConfig && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={`fixed inset-0 z-50 flex items-center justify-center ${alertConfig.bgClass}`}
          >
            <div className="text-center">
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 1.5 }}
                className="text-8xl mb-8"
              >
                {alertConfig.icon}
              </motion.div>
              <h1 className="text-6xl md:text-8xl font-black text-white mb-4 tracking-wider">
                {alertConfig.title}
              </h1>
              <p className="text-2xl md:text-4xl text-white/90 font-bold mb-6">
                {alertConfig.message}
              </p>
              <p className="text-xl text-white/70 max-w-xl mx-auto">
                {activeAlert.message}
              </p>
              <motion.div
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="mt-8 text-white/50 text-lg"
              >
                FOLLOW ALL SAFETY PROCEDURES
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* === LIVE BROADCAST VIEW === */}
      {isLive && !activeAlert && (
        <div className="relative w-full h-full">
          {autoplayFailed && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
              <button 
                onClick={() => {
                  videoRef.current?.play();
                  setAutoplayFailed(false);
                }}
                className="btn-primary py-4 px-8 text-xl font-bold flex items-center gap-3 animate-pulse-slow"
              >
                <Volume2 className="w-6 h-6" />
                CLICK TO START BROADCAST
              </button>
            </div>
          )}
          
          <video
            ref={videoRef}
            className="w-full h-full object-contain bg-black"
            autoPlay
            playsInline
            muted={muted}
          />

          {/* Live badge */}
          <div className="absolute top-4 left-4 z-20">
            <span className="live-badge text-sm px-4 py-1.5">LIVE</span>
          </div>

          {/* Captions */}
          <AnimatePresence>
            {captions && captions.text && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="absolute bottom-20 left-1/2 -translate-x-1/2 z-20 max-w-3xl"
              >
                <div className="bg-black/80 rounded-xl px-6 py-3 backdrop-blur-md">
                  <p className="text-lg text-white text-center">{captions.text}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Overlays */}
          {overlays.map(o => {
            if (o.type === 'ticker') {
              return (
                <div key={o.id} className="ticker-bar">
                  <div className="overflow-hidden">
                    <p className="whitespace-nowrap animate-ticker text-sm font-medium">
                      📢 {o.content} &nbsp;&nbsp;&nbsp; 📢 {o.content}
                    </p>
                  </div>
                </div>
              );
            }
            if (o.type === 'banner') {
              return (
                <div key={o.id} className="fixed top-0 left-0 right-0 z-30 bg-gradient-to-r from-brand-600/90 to-violet-600/90 backdrop-blur-md py-3 px-6 text-center">
                  <p className="text-lg font-bold text-white">{o.content}</p>
                </div>
              );
            }
            if (o.type === 'text') {
              return (
                <div key={o.id} className="absolute bottom-4 right-4 z-20 max-w-sm">
                  <div className="glass rounded-xl px-4 py-3">
                    <p className="text-sm text-white">{o.content}</p>
                  </div>
                </div>
              );
            }
            return null;
          })}
        </div>
      )}

      {/* === DIGITAL NOTICE BOARD (when not broadcasting) === */}
      {!isLive && !activeAlert && (
        <div className="relative w-full h-full flex flex-col items-center justify-center p-8">
          {/* Animated background */}
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl animate-pulse-slow" />
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-violet-600/5 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '2s' }} />
            <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(rgba(51,129,255,0.03) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
          </div>

          <div className="relative z-10 text-center max-w-4xl w-full">
            {/* School Header */}
            <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
              <h1 className="text-4xl md:text-5xl font-black gradient-text mb-2">{schoolName}</h1>
              <p className="text-surface-400 text-lg">{schoolSettings.school_tagline || 'Excellence in Education'}</p>
            </motion.div>

            {/* Date & Time */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mb-8">
              <p className="text-5xl md:text-7xl font-bold text-white mb-2">{timeStr}</p>
              <p className="text-lg text-surface-400">{dateStr}</p>
            </motion.div>

            {/* Notice Card */}
            <AnimatePresence mode="wait">
              {currentNotice && (
                <motion.div
                  key={currentNotice.id}
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -20, scale: 0.95 }}
                  transition={{ duration: 0.5 }}
                  className="glass-card p-8 max-w-2xl mx-auto mb-6"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-bold uppercase ${
                      currentNotice.priority === 'urgent' ? 'bg-red-500/20 text-red-400' :
                      currentNotice.priority === 'high' ? 'bg-amber-500/20 text-amber-400' :
                      'bg-brand-500/20 text-brand-400'
                    }`}>{currentNotice.type}</span>
                  </div>
                  <h2 className="text-2xl font-bold text-white mb-3">{currentNotice.title}</h2>
                  <p className="text-surface-300 text-lg leading-relaxed">{currentNotice.message}</p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Notice dots */}
            {activeNotices.length > 1 && (
              <div className="flex items-center justify-center gap-2 mb-6">
                {activeNotices.map((_, i) => (
                  <div key={i} className={`w-2 h-2 rounded-full transition-all ${i === currentNoticeIndex ? 'bg-brand-400 w-6' : 'bg-surface-700'}`} />
                ))}
              </div>
            )}

            {/* Connection Status */}
            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm ${
              connected ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
            }`}>
              {connected ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
              {connected ? 'Connected — Waiting for broadcast' : 'Disconnected — Reconnecting...'}
            </div>
          </div>
        </div>
      )}

      {/* === NOTIFICATION POPUP === */}
      <AnimatePresence>
        {showNotification && !activeAlert && (
          <motion.div
            initial={{ opacity: 0, x: 300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 300 }}
            className="fixed top-4 right-4 z-40 max-w-sm"
          >
            <div className="glass-card p-4 shadow-glass">
              <div className="flex items-start justify-between mb-2">
                <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                  showNotification.priority === 'urgent' ? 'bg-red-500/20 text-red-400' : 'bg-brand-500/20 text-brand-400'
                }`}>{showNotification.type}</span>
                <button onClick={() => setShowNotification(null)} className="text-surface-500 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <h4 className="text-sm font-semibold text-white mb-1">{showNotification.title}</h4>
              <p className="text-xs text-surface-400 line-clamp-3">{showNotification.message}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* === CONTROLS (visible on mouse move) === */}
      <AnimatePresence>
        {showControls && !activeAlert && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30"
          >
            <div className="glass rounded-2xl px-6 py-3 flex items-center gap-4">
              <button onClick={toggleMute} className="p-2 rounded-lg hover:bg-surface-800/50 text-white transition-colors">
                {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
              <button onClick={toggleFullscreen} className="p-2 rounded-lg hover:bg-surface-800/50 text-white transition-colors">
                <Maximize className="w-5 h-5" />
              </button>
              <div className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-400' : 'bg-red-400'} animate-pulse`} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
