const { getDatabase } = require('../database');
const socketService = require('../services/socketService');
const logger = require('../utils/logger');

async function triggerAlert(req, res) {
  const { type, title, message } = req.body;
  const db = getDatabase();

  // Deactivate any existing active alerts
  db.prepare("UPDATE alerts SET is_active = 0, deactivated_at = datetime('now') WHERE is_active = 1").run();

  // Create and activate new alert
  const result = db.prepare(`
    INSERT INTO alerts (type, title, message, severity, triggered_by, is_active, activated_at)
    VALUES (?, ?, ?, 'critical', ?, 1, datetime('now'))
  `).run(type, title || getDefaultTitle(type), message || getDefaultMessage(type), req.user.id);

  const alert = db.prepare('SELECT * FROM alerts WHERE id = ?').get(result.lastInsertRowid);

  // IMMEDIATELY broadcast to ALL connected clients
  socketService.emitAlert(alert);

  logger.warn(`🚨 EMERGENCY ALERT TRIGGERED: ${type} by ${req.user.username}`);

  res.status(201).json({
    success: true,
    data: alert,
  });
}

async function deactivateAlert(req, res) {
  const { id } = req.params;
  const db = getDatabase();

  const alert = db.prepare('SELECT * FROM alerts WHERE id = ?').get(id);
  if (!alert) {
    return res.status(404).json({ success: false, message: 'Alert not found' });
  }

  db.prepare("UPDATE alerts SET is_active = 0, deactivated_at = datetime('now') WHERE id = ?").run(id);

  socketService.emitAlertDeactivate({ id, type: alert.type });

  logger.info(`Alert deactivated: ${alert.type} by ${req.user.username}`);

  res.json({
    success: true,
    message: 'Alert deactivated',
  });
}

async function deactivateAllAlerts(req, res) {
  const db = getDatabase();

  db.prepare("UPDATE alerts SET is_active = 0, deactivated_at = datetime('now') WHERE is_active = 1").run();

  socketService.emitAlertDeactivate({ id: null, type: 'all' });

  logger.info(`All alerts deactivated by ${req.user.username}`);

  res.json({
    success: true,
    message: 'All alerts deactivated',
  });
}

async function getActiveAlert(req, res) {
  const db = getDatabase();
  const alert = db.prepare('SELECT * FROM alerts WHERE is_active = 1 ORDER BY activated_at DESC LIMIT 1').get();

  res.json({
    success: true,
    data: alert || null,
  });
}

async function getAlertHistory(req, res) {
  const { limit = 50 } = req.query;
  const db = getDatabase();

  const alerts = db.prepare(`
    SELECT a.*, u.display_name as triggered_by_name
    FROM alerts a
    LEFT JOIN users u ON a.triggered_by = u.id
    ORDER BY a.created_at DESC
    LIMIT ?
  `).all(parseInt(limit));

  res.json({
    success: true,
    data: alerts,
  });
}

function getDefaultTitle(type) {
  const titles = {
    fire: '🔥 FIRE ALERT',
    earthquake: '🌍 EARTHQUAKE ALERT',
    lockdown: '🔒 EMERGENCY LOCKDOWN',
    custom: '⚠️ EMERGENCY ALERT',
  };
  return titles[type] || titles.custom;
}

function getDefaultMessage(type) {
  const messages = {
    fire: 'FIRE EMERGENCY! Evacuate the building immediately through the nearest exit. Do not use elevators. Proceed to the designated assembly point.',
    earthquake: 'EARTHQUAKE! Drop, Cover, and Hold On! Get under a sturdy desk or table. Stay away from windows and heavy objects. Wait for further instructions.',
    lockdown: 'EMERGENCY LOCKDOWN IN EFFECT! Lock all doors and windows. Turn off lights. Stay silent and away from doors and windows. Wait for all-clear signal.',
    custom: 'Emergency alert has been activated. Please follow instructions from your teacher and school administration.',
  };
  return messages[type] || messages.custom;
}

module.exports = {
  triggerAlert,
  deactivateAlert,
  deactivateAllAlerts,
  getActiveAlert,
  getAlertHistory,
};
