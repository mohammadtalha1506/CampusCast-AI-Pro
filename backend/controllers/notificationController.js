const { getDatabase } = require('../database');
const socketService = require('../services/socketService');
const logger = require('../utils/logger');

async function getNotifications(req, res) {
  const { limit = 50, offset = 0, type, active } = req.query;
  const db = getDatabase();

  let query = `
    SELECT n.*, u.display_name as sent_by_name
    FROM notifications n
    LEFT JOIN users u ON n.sent_by = u.id
    WHERE 1=1
  `;
  const params = [];

  if (type) {
    query += ' AND n.type = ?';
    params.push(type);
  }
  if (active !== undefined) {
    query += ' AND n.is_active = ?';
    params.push(active === 'true' ? 1 : 0);
  }

  query += ' ORDER BY n.created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), parseInt(offset));

  const notifications = db.prepare(query).all(...params);
  const total = db.prepare('SELECT COUNT(*) as count FROM notifications').get().count;

  res.json({
    success: true,
    data: { notifications, total },
  });
}

async function createNotification(req, res) {
  const { title, message, type, priority, target_classrooms, expires_at } = req.body;
  const db = getDatabase();

  const result = db.prepare(`
    INSERT INTO notifications (title, message, type, priority, sent_by, target_classrooms, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    title,
    message,
    type || 'notice',
    priority || 'normal',
    req.user.id,
    target_classrooms || 'all',
    expires_at || null
  );

  const notification = db.prepare('SELECT * FROM notifications WHERE id = ?').get(result.lastInsertRowid);

  // Broadcast to classrooms via Socket.IO
  socketService.emitNotification(notification);

  logger.info(`Notification sent: "${title}" by ${req.user.username}`);

  res.status(201).json({
    success: true,
    data: notification,
  });
}

async function updateNotification(req, res) {
  const { id } = req.params;
  const { is_active } = req.body;
  const db = getDatabase();

  const notification = db.prepare('SELECT id FROM notifications WHERE id = ?').get(id);
  if (!notification) {
    return res.status(404).json({ success: false, message: 'Notification not found' });
  }

  if (is_active !== undefined) {
    db.prepare('UPDATE notifications SET is_active = ? WHERE id = ?').run(is_active ? 1 : 0, id);
  }

  res.json({ success: true, message: 'Notification updated' });
}

async function deleteNotification(req, res) {
  const { id } = req.params;
  const db = getDatabase();

  db.prepare('DELETE FROM notifications WHERE id = ?').run(id);

  res.json({ success: true, message: 'Notification deleted' });
}

async function getActiveNotices(req, res) {
  const db = getDatabase();

  const notices = db.prepare(`
    SELECT * FROM notifications
    WHERE is_active = 1
    AND (expires_at IS NULL OR expires_at > datetime('now'))
    ORDER BY priority DESC, created_at DESC
    LIMIT 20
  `).all();

  res.json({
    success: true,
    data: notices,
  });
}

module.exports = {
  getNotifications,
  createNotification,
  updateNotification,
  deleteNotification,
  getActiveNotices,
};
