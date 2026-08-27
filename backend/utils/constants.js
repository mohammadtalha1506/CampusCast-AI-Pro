module.exports = {
  ROLES: {
    SUPER_ADMIN: 'super_admin',
    ADMIN: 'admin',
    CLASSROOM: 'classroom',
  },

  BROADCAST_STATUS: {
    LIVE: 'live',
    STOPPED: 'stopped',
    ERROR: 'error',
  },

  NOTIFICATION_TYPES: {
    NOTICE: 'notice',
    ANNOUNCEMENT: 'announcement',
    MESSAGE: 'message',
    EVENT: 'event',
  },

  PRIORITY_LEVELS: {
    LOW: 'low',
    NORMAL: 'normal',
    HIGH: 'high',
    URGENT: 'urgent',
  },

  ALERT_TYPES: {
    FIRE: 'fire',
    EARTHQUAKE: 'earthquake',
    LOCKDOWN: 'lockdown',
    CUSTOM: 'custom',
  },

  OVERLAY_TYPES: {
    TEXT: 'text',
    TICKER: 'ticker',
    BANNER: 'banner',
  },

  VIEWER_ACTIONS: {
    JOINED: 'joined',
    LEFT: 'left',
    RECONNECTED: 'reconnected',
  },

  RESOLUTIONS: {
    '360p': { width: 640, height: 360, bitrate: '600k', audioBitrate: '64k' },
    '480p': { width: 854, height: 480, bitrate: '1200k', audioBitrate: '96k' },
    '720p': { width: 1280, height: 720, bitrate: '2500k', audioBitrate: '128k' },
    '1080p': { width: 1920, height: 1080, bitrate: '4500k', audioBitrate: '192k' },
  },

  SOCKET_EVENTS: {
    CONNECTION: 'connection',
    DISCONNECT: 'disconnect',
    BROADCAST_START: 'broadcast:start',
    BROADCAST_STOP: 'broadcast:stop',
    BROADCAST_STATUS: 'broadcast:status',
    BROADCAST_HEALTH: 'broadcast:health',
    VIEWER_JOIN: 'viewer:join',
    VIEWER_LEAVE: 'viewer:leave',
    VIEWER_COUNT: 'viewer:count',
    NOTIFICATION_NEW: 'notification:new',
    NOTIFICATION_READ: 'notification:read',
    ALERT_TRIGGER: 'alert:trigger',
    ALERT_DEACTIVATE: 'alert:deactivate',
    OVERLAY_UPDATE: 'overlay:update',
    OVERLAY_REMOVE: 'overlay:remove',
    CLASSROOM_ONLINE: 'classroom:online',
    CLASSROOM_OFFLINE: 'classroom:offline',
    TTS_PLAY: 'tts:play',
    CAPTION_UPDATE: 'caption:update',
  },

  DEFAULT_QUOTES: [
    'Education is the most powerful weapon which you can use to change the world. — Nelson Mandela',
    'The beautiful thing about learning is that nobody can take it away from you. — B.B. King',
    'An investment in knowledge pays the best interest. — Benjamin Franklin',
    'The mind is not a vessel to be filled, but a fire to be kindled. — Plutarch',
    'Education is not the filling of a pail, but the lighting of a fire. — W.B. Yeats',
    'The only person who is educated is the one who has learned how to learn and change. — Carl Rogers',
    'Live as if you were to die tomorrow. Learn as if you were to live forever. — Mahatma Gandhi',
    'The roots of education are bitter, but the fruit is sweet. — Aristotle',
    'Intelligence plus character — that is the goal of true education. — Martin Luther King Jr.',
    'The purpose of education is to replace an empty mind with an open one. — Malcolm Forbes',
  ],
};
