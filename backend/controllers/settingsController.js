const { getDatabase } = require('../database');
const logger = require('../utils/logger');

async function getSettings(req, res) {
  const db = getDatabase();
  const { category } = req.query;

  let settings;
  if (category) {
    settings = db.prepare('SELECT * FROM settings WHERE category = ? ORDER BY key ASC').all(category);
  } else {
    settings = db.prepare('SELECT * FROM settings ORDER BY category, key ASC').all();
  }

  // Convert to key-value map grouped by category
  const grouped = {};
  for (const s of settings) {
    if (!grouped[s.category]) grouped[s.category] = {};
    grouped[s.category][s.key] = s.value;
  }

  res.json({ success: true, data: { settings, grouped } });
}

async function updateSettings(req, res) {
  const { settings: updates } = req.body;
  const db = getDatabase();

  const upsert = db.prepare(`
    INSERT INTO settings (key, value, category, updated_at)
    VALUES (?, ?, ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
  `);

  const transaction = db.transaction(() => {
    for (const { key, value, category } of updates) {
      upsert.run(key, String(value), category || 'general');
    }
  });

  transaction();

  logger.info(`Settings updated by ${req.user.username}: ${updates.map(u => u.key).join(', ')}`);

  res.json({ success: true, message: 'Settings updated successfully' });
}

async function getSettingByKey(req, res) {
  const { key } = req.params;
  const db = getDatabase();

  const setting = db.prepare('SELECT * FROM settings WHERE key = ?').get(key);

  if (!setting) {
    return res.status(404).json({ success: false, message: 'Setting not found' });
  }

  res.json({ success: true, data: setting });
}

async function getPublicSettings(req, res) {
  const db = getDatabase();

  const publicKeys = [
    'school_name', 'school_tagline', 'school_logo', 'primary_color',
    'show_weather', 'show_quote_of_day', 'notice_rotation_interval',
    'enable_live_captions',
  ];

  const placeholders = publicKeys.map(() => '?').join(',');
  const settings = db.prepare(`SELECT key, value FROM settings WHERE key IN (${placeholders})`).all(...publicKeys);

  const result = {};
  for (const s of settings) {
    result[s.key] = s.value;
  }

  res.json({ success: true, data: result });
}

module.exports = {
  getSettings,
  updateSettings,
  getSettingByKey,
  getPublicSettings,
};
