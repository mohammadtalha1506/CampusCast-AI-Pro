export const API_BASE = '/api';

export const SOCKET_EVENTS = {
  BROADCAST_START: 'broadcast:start',
  BROADCAST_STOP: 'broadcast:stop',
  BROADCAST_STATUS: 'broadcast:status',
  BROADCAST_HEALTH: 'broadcast:health',
  VIEWER_JOIN: 'viewer:join',
  VIEWER_LEAVE: 'viewer:leave',
  VIEWER_COUNT: 'viewer:count',
  NOTIFICATION_NEW: 'notification:new',
  ALERT_TRIGGER: 'alert:trigger',
  ALERT_DEACTIVATE: 'alert:deactivate',
  OVERLAY_UPDATE: 'overlay:update',
  OVERLAY_REMOVE: 'overlay:remove',
  CLASSROOM_ONLINE: 'classroom:online',
  CLASSROOM_OFFLINE: 'classroom:offline',
  TTS_PLAY: 'tts:play',
  CAPTION_UPDATE: 'caption:update',
};

export const ALERT_CONFIG = {
  fire: {
    icon: '🔥',
    title: 'FIRE ALERT',
    color: 'red',
    bgClass: 'alert-overlay-fire',
    message: 'EVACUATE IMMEDIATELY',
    sound: 'alert-fire',
  },
  earthquake: {
    icon: '🌍',
    title: 'EARTHQUAKE ALERT',
    color: 'orange',
    bgClass: 'alert-overlay-earthquake',
    message: 'DROP, COVER, HOLD ON',
    sound: 'alert-earthquake',
  },
  lockdown: {
    icon: '🔒',
    title: 'EMERGENCY LOCKDOWN',
    color: 'red',
    bgClass: 'alert-overlay-lockdown',
    message: 'LOCKDOWN IN EFFECT',
    sound: 'alert-lockdown',
  },
  custom: {
    icon: '⚠️',
    title: 'EMERGENCY ALERT',
    color: 'yellow',
    bgClass: 'alert-overlay-fire',
    message: 'FOLLOW INSTRUCTIONS',
    sound: 'alert-fire',
  },
};

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'LayoutDashboard', path: '/admin' },
  { id: 'broadcast', label: 'Broadcast Center', icon: 'Radio', path: '/admin/broadcast' },
  { id: 'classrooms', label: 'Classrooms', icon: 'Monitor', path: '/admin/classrooms' },
  { id: 'notifications', label: 'Notifications', icon: 'Bell', path: '/admin/notifications' },
  { id: 'alerts', label: 'Emergency Alerts', icon: 'ShieldAlert', path: '/admin/alerts' },
  { id: 'overlays', label: 'Overlay System', icon: 'Layers', path: '/admin/overlays' },
  { id: 'logs', label: 'Broadcast Logs', icon: 'FileText', path: '/admin/logs' },
  { id: 'analytics', label: 'Analytics', icon: 'BarChart3', path: '/admin/analytics' },
  { id: 'settings', label: 'Settings', icon: 'Settings', path: '/admin/settings' },
];
