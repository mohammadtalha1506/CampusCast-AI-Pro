const { authenticateSocket } = require('../middleware/auth');
const { getDatabase } = require('../database');
const { SOCKET_EVENTS, ROLES } = require('../utils/constants');
const logger = require('../utils/logger');

let io = null;
const connectedViewers = new Map(); // socketId -> { userId, classroomId, roomNumber, joinedAt }
const connectedAdmins = new Set();

function initializeSocket(socketIo) {
  io = socketIo;

  io.use(authenticateSocket);

  io.on(SOCKET_EVENTS.CONNECTION, (socket) => {
    const user = socket.user;
    logger.info(`Socket connected: ${user.username} (${user.role}) [${socket.id}]`);

    if (user.role === ROLES.CLASSROOM) {
      handleClassroomConnect(socket, user);
    } else {
      handleAdminConnect(socket, user);
    }

    socket.on(SOCKET_EVENTS.DISCONNECT, () => {
      logger.info(`Socket disconnected: ${user.username} [${socket.id}]`);

      if (user.role === ROLES.CLASSROOM) {
        handleClassroomDisconnect(socket, user);
      } else {
        connectedAdmins.delete(socket.id);
      }

      broadcastViewerCount();
    });

    // Viewer join event
    socket.on(SOCKET_EVENTS.VIEWER_JOIN, (data) => {
      handleViewerJoin(socket, user, data);
    });

    // Viewer leave event
    socket.on(SOCKET_EVENTS.VIEWER_LEAVE, () => {
      handleViewerLeave(socket, user);
    });
  });

  logger.info('Socket.IO initialized');
}

function handleClassroomConnect(socket, user) {
  socket.join('classrooms');

  if (user.classroom_id) {
    socket.join(`classroom:${user.classroom_id}`);

    // Mark classroom as online
    const db = getDatabase();
    db.prepare(`
      UPDATE classrooms SET is_online = 1, last_seen = datetime('now'), ip_address = ?
      WHERE id = ?
    `).run(socket.handshake.address, user.classroom_id);

    connectedViewers.set(socket.id, {
      userId: user.id,
      classroomId: user.classroom_id,
      username: user.username,
      displayName: user.display_name,
      joinedAt: new Date().toISOString(),
    });

    // Notify admins
    io.to('admins').emit(SOCKET_EVENTS.CLASSROOM_ONLINE, {
      classroomId: user.classroom_id,
      displayName: user.display_name,
    });
  }

  broadcastViewerCount();

  // Send any active alerts
  const db = getDatabase();
  const activeAlert = db.prepare('SELECT * FROM alerts WHERE is_active = 1 ORDER BY activated_at DESC LIMIT 1').get();
  if (activeAlert) {
    socket.emit(SOCKET_EVENTS.ALERT_TRIGGER, activeAlert);
  }

  // Send active overlays
  const activeOverlays = db.prepare('SELECT * FROM overlays WHERE is_active = 1').all();
  if (activeOverlays.length > 0) {
    socket.emit(SOCKET_EVENTS.OVERLAY_UPDATE, activeOverlays);
  }
}

function handleClassroomDisconnect(socket, user) {
  const viewer = connectedViewers.get(socket.id);
  connectedViewers.delete(socket.id);

  if (user.classroom_id) {
    const db = getDatabase();
    db.prepare(`
      UPDATE classrooms SET is_online = 0, last_seen = datetime('now')
      WHERE id = ?
    `).run(user.classroom_id);

    // Log viewer duration
    if (viewer) {
      const duration = Math.floor((Date.now() - new Date(viewer.joinedAt).getTime()) / 1000);
      logViewerAction(null, user.classroom_id, user.id, 'left', duration);
    }

    // Notify admins
    io.to('admins').emit(SOCKET_EVENTS.CLASSROOM_OFFLINE, {
      classroomId: user.classroom_id,
      displayName: user.display_name,
    });
  }
}

function handleAdminConnect(socket, user) {
  socket.join('admins');
  connectedAdmins.add(socket.id);
  broadcastViewerCount();
}

function handleViewerJoin(socket, user, data) {
  const broadcastId = data?.broadcastId;
  if (broadcastId && user.classroom_id) {
    logViewerAction(broadcastId, user.classroom_id, user.id, 'joined');
  }
  broadcastViewerCount();
}

function handleViewerLeave(socket, user) {
  if (user.classroom_id) {
    logViewerAction(null, user.classroom_id, user.id, 'left');
  }
}

function logViewerAction(broadcastId, classroomId, userId, action, duration = 0) {
  try {
    const db = getDatabase();
    db.prepare(`
      INSERT INTO viewer_logs (broadcast_id, classroom_id, user_id, action, duration_seconds)
      VALUES (?, ?, ?, ?, ?)
    `).run(broadcastId, classroomId, userId, action, duration);
  } catch (err) {
    logger.error(`Failed to log viewer action: ${err.message}`);
  }
}

// Broadcast functions
function broadcastViewerCount() {
  if (!io) return;
  const count = connectedViewers.size;
  io.to('admins').emit(SOCKET_EVENTS.VIEWER_COUNT, {
    totalViewers: count,
    classrooms: Array.from(connectedViewers.values()).map(v => ({
      classroomId: v.classroomId,
      displayName: v.displayName,
      joinedAt: v.joinedAt,
    })),
  });
}

function emitBroadcastStart(broadcastData) {
  if (!io) return;
  io.to('classrooms').emit(SOCKET_EVENTS.BROADCAST_START, broadcastData);
  io.to('admins').emit(SOCKET_EVENTS.BROADCAST_START, broadcastData);
  logger.info('Broadcast start event emitted to all classrooms');
}

function emitBroadcastStop(broadcastData) {
  if (!io) return;
  io.to('classrooms').emit(SOCKET_EVENTS.BROADCAST_STOP, broadcastData);
  io.to('admins').emit(SOCKET_EVENTS.BROADCAST_STOP, broadcastData);
  logger.info('Broadcast stop event emitted to all classrooms');
}

function emitBroadcastHealth(healthData) {
  if (!io) return;
  io.to('admins').emit(SOCKET_EVENTS.BROADCAST_HEALTH, healthData);
}

function emitNotification(notification) {
  if (!io) return;
  const target = notification.target_classrooms;

  if (target === 'all') {
    io.to('classrooms').emit(SOCKET_EVENTS.NOTIFICATION_NEW, notification);
  } else {
    const classroomIds = target.split(',').map(id => id.trim());
    for (const id of classroomIds) {
      io.to(`classroom:${id}`).emit(SOCKET_EVENTS.NOTIFICATION_NEW, notification);
    }
  }
  io.to('admins').emit(SOCKET_EVENTS.NOTIFICATION_NEW, notification);
  logger.info(`Notification sent: ${notification.title}`);
}

function emitAlert(alert) {
  if (!io) return;
  io.emit(SOCKET_EVENTS.ALERT_TRIGGER, alert);
  logger.info(`EMERGENCY ALERT TRIGGERED: ${alert.type} - ${alert.title}`);
}

function emitAlertDeactivate(alert) {
  if (!io) return;
  io.emit(SOCKET_EVENTS.ALERT_DEACTIVATE, alert);
  logger.info(`Alert deactivated: ${alert.type}`);
}

function emitOverlayUpdate(overlays) {
  if (!io) return;
  io.to('classrooms').emit(SOCKET_EVENTS.OVERLAY_UPDATE, overlays);
  logger.info('Overlay update sent to classrooms');
}

function emitOverlayRemove(overlayId) {
  if (!io) return;
  io.to('classrooms').emit(SOCKET_EVENTS.OVERLAY_REMOVE, { id: overlayId });
}

function emitTTSPlay(audioData) {
  if (!io) return;
  io.to('classrooms').emit(SOCKET_EVENTS.TTS_PLAY, audioData);
  logger.info('TTS audio sent to classrooms');
}

function emitCaptionUpdate(caption) {
  if (!io) return;
  io.to('classrooms').emit(SOCKET_EVENTS.CAPTION_UPDATE, caption);
}

function getOnlineClassrooms() {
  return Array.from(connectedViewers.values());
}

function getViewerCount() {
  return connectedViewers.size;
}

function getIO() {
  return io;
}

module.exports = {
  initializeSocket,
  emitBroadcastStart,
  emitBroadcastStop,
  emitBroadcastHealth,
  emitNotification,
  emitAlert,
  emitAlertDeactivate,
  emitOverlayUpdate,
  emitOverlayRemove,
  emitTTSPlay,
  emitCaptionUpdate,
  getOnlineClassrooms,
  getViewerCount,
  getIO,
};
