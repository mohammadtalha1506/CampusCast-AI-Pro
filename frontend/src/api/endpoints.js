import api from './axios';

// Auth
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  refreshToken: (data) => api.post('/auth/refresh', data),
  getProfile: () => api.get('/auth/profile'),
  changePassword: (data) => api.put('/auth/change-password', data),
  getUsers: () => api.get('/auth/users'),
  createUser: (data) => api.post('/auth/users', data),
  deleteUser: (id) => api.delete(`/auth/users/${id}`),
};

// Broadcast
export const broadcastAPI = {
  start: (data) => api.post('/broadcast/start', data),
  stop: () => api.post('/broadcast/stop'),
  getStatus: () => api.get('/broadcast/status'),
  getHistory: (params) => api.get('/broadcast/history', { params }),
  getById: (id) => api.get(`/broadcast/${id}`),
  delete: (id) => api.delete(`/broadcast/${id}`),
};

// Classrooms
export const classroomAPI = {
  getAll: () => api.get('/classrooms'),
  getById: (id) => api.get(`/classrooms/${id}`),
  create: (data) => api.post('/classrooms', data),
  update: (id, data) => api.put(`/classrooms/${id}`, data),
  delete: (id) => api.delete(`/classrooms/${id}`),
  resetCredentials: (id) => api.post(`/classrooms/${id}/reset-credentials`),
};

// Notifications
export const notificationAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  create: (data) => api.post('/notifications', data),
  update: (id, data) => api.put(`/notifications/${id}`, data),
  delete: (id) => api.delete(`/notifications/${id}`),
  getActive: () => api.get('/notifications/active'),
};

// Alerts
export const alertAPI = {
  trigger: (data) => api.post('/alerts/trigger', data),
  deactivate: (id) => api.post(`/alerts/${id}/deactivate`),
  deactivateAll: () => api.post('/alerts/deactivate-all'),
  getActive: () => api.get('/alerts/active'),
  getHistory: () => api.get('/alerts/history'),
};

// Overlays
export const overlayAPI = {
  getAll: () => api.get('/overlays'),
  create: (data) => api.post('/overlays', data),
  activate: (id) => api.post(`/overlays/${id}/activate`),
  deactivate: (id) => api.post(`/overlays/${id}/deactivate`),
  delete: (id) => api.delete(`/overlays/${id}`),
  getActive: () => api.get('/overlays/active'),
};

// Recordings
export const recordingAPI = {
  getAll: (params) => api.get('/recordings', { params }),
  getById: (id) => api.get(`/recordings/${id}`),
  delete: (id) => api.delete(`/recordings/${id}`),
  getDownloadUrl: (id) => `/api/recordings/${id}/download`,
};

// Analytics
export const analyticsAPI = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getViewers: (params) => api.get('/analytics/viewers', { params }),
  getConnections: (params) => api.get('/analytics/connections', { params }),
};

// Settings
export const settingsAPI = {
  getAll: () => api.get('/settings'),
  update: (data) => api.put('/settings', data),
  getPublic: () => api.get('/settings/public'),
};

// AI
export const aiAPI = {
  getDevices: (refresh) => api.get('/ai/devices', { params: { refresh } }),
  generateAnnouncement: (data) => api.post('/ai/generate-announcement', data),
  textToSpeech: (data) => api.post('/ai/tts', data),
  translate: (data) => api.post('/ai/translate', data),
  getLanguages: () => api.get('/ai/languages'),
  voiceCommand: (data) => api.post('/ai/voice-command', data),
  broadcastSummary: (data) => api.post('/ai/broadcast-summary', data),
  sendCaption: (data) => api.post('/ai/captions', data),
  getLogs: (params) => api.get('/ai/logs', { params }),
  getVoices: () => api.get('/ai/voices'),
};
