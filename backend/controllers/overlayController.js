const { getDatabase } = require('../database');
const socketService = require('../services/socketService');
const logger = require('../utils/logger');

async function getOverlays(req, res) {
  const db = getDatabase();
  const overlays = db.prepare(`
    SELECT o.*, u.display_name as created_by_name
    FROM overlays o
    LEFT JOIN users u ON o.created_by = u.id
    ORDER BY o.created_at DESC
  `).all();

  res.json({ success: true, data: overlays });
}

async function createOverlay(req, res) {
  const { type, content, style } = req.body;
  const db = getDatabase();

  const result = db.prepare(`
    INSERT INTO overlays (type, content, style, is_active, created_by)
    VALUES (?, ?, ?, 0, ?)
  `).run(type, content, JSON.stringify(style || {}), req.user.id);

  const overlay = db.prepare('SELECT * FROM overlays WHERE id = ?').get(result.lastInsertRowid);

  logger.info(`Overlay created: ${type} by ${req.user.username}`);

  res.status(201).json({ success: true, data: overlay });
}

async function activateOverlay(req, res) {
  const { id } = req.params;
  const db = getDatabase();

  const overlay = db.prepare('SELECT * FROM overlays WHERE id = ?').get(id);
  if (!overlay) {
    return res.status(404).json({ success: false, message: 'Overlay not found' });
  }

  // Deactivate other overlays of the same type
  db.prepare('UPDATE overlays SET is_active = 0 WHERE type = ?').run(overlay.type);

  // Activate this one
  db.prepare('UPDATE overlays SET is_active = 1 WHERE id = ?').run(id);

  // Get all active overlays
  const activeOverlays = db.prepare('SELECT * FROM overlays WHERE is_active = 1').all();
  socketService.emitOverlayUpdate(activeOverlays);

  res.json({ success: true, message: 'Overlay activated' });
}

async function deactivateOverlay(req, res) {
  const { id } = req.params;
  const db = getDatabase();

  db.prepare('UPDATE overlays SET is_active = 0 WHERE id = ?').run(id);

  socketService.emitOverlayRemove(id);

  const activeOverlays = db.prepare('SELECT * FROM overlays WHERE is_active = 1').all();
  socketService.emitOverlayUpdate(activeOverlays);

  res.json({ success: true, message: 'Overlay deactivated' });
}

async function deleteOverlay(req, res) {
  const { id } = req.params;
  const db = getDatabase();

  const overlay = db.prepare('SELECT is_active FROM overlays WHERE id = ?').get(id);
  if (overlay?.is_active) {
    socketService.emitOverlayRemove(id);
  }

  db.prepare('DELETE FROM overlays WHERE id = ?').run(id);

  res.json({ success: true, message: 'Overlay deleted' });
}

async function getActiveOverlays(req, res) {
  const db = getDatabase();
  const overlays = db.prepare('SELECT * FROM overlays WHERE is_active = 1').all();

  res.json({ success: true, data: overlays });
}

module.exports = {
  getOverlays,
  createOverlay,
  activateOverlay,
  deactivateOverlay,
  deleteOverlay,
  getActiveOverlays,
};
