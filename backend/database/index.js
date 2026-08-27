const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const config = require('../config');
const logger = require('../utils/logger');

let db = null;
let dbPath = null;
let saveTimer = null;

/**
 * Wrapper around sql.js Statement to mimic better-sqlite3's API:
 *   db.prepare(sql).run(params...)
 *   db.prepare(sql).get(params...)
 *   db.prepare(sql).all(params...)
 */
class StatementWrapper {
  constructor(database, sql) {
    this.database = database;
    this.sql = sql;
  }

  run(...params) {
    try {
      this.database.run(this.sql, params);
      const changes = this.database.getRowsModified();
      // Get last insert rowid
      const lastIdResult = this.database.exec('SELECT last_insert_rowid() as id');
      const lastInsertRowid = lastIdResult.length > 0 ? lastIdResult[0].values[0][0] : 0;
      scheduleSave();
      return { changes, lastInsertRowid };
    } catch (err) {
      logger.error(`SQL run error: ${err.message}`);
      logger.error(`SQL: ${this.sql.substring(0, 200)}`);
      throw err;
    }
  }

  get(...params) {
    try {
      const stmt = this.database.prepare(this.sql);
      if (params.length > 0) stmt.bind(params);
      if (stmt.step()) {
        const columns = stmt.getColumnNames();
        const values = stmt.get();
        stmt.free();
        const row = {};
        columns.forEach((col, i) => { row[col] = values[i]; });
        return row;
      }
      stmt.free();
      return undefined;
    } catch (err) {
      logger.error(`SQL get error: ${err.message}`);
      logger.error(`SQL: ${this.sql.substring(0, 200)}`);
      throw err;
    }
  }

  all(...params) {
    try {
      const stmt = this.database.prepare(this.sql);
      if (params.length > 0) stmt.bind(params);
      const rows = [];
      while (stmt.step()) {
        const columns = stmt.getColumnNames();
        const values = stmt.get();
        const row = {};
        columns.forEach((col, i) => { row[col] = values[i]; });
        rows.push(row);
      }
      stmt.free();
      return rows;
    } catch (err) {
      logger.error(`SQL all error: ${err.message}`);
      logger.error(`SQL: ${this.sql.substring(0, 200)}`);
      throw err;
    }
  }
}

/**
 * Database wrapper providing better-sqlite3 compatible API on top of sql.js
 */
class DatabaseWrapper {
  constructor(sqlJsDb, filePath) {
    this._db = sqlJsDb;
    this._path = filePath;
  }

  prepare(sql) {
    return new StatementWrapper(this._db, sql);
  }

  exec(sql) {
    this._db.run(sql);
    scheduleSave();
  }

  pragma(pragmaStr) {
    try {
      this._db.run(`PRAGMA ${pragmaStr}`);
    } catch (err) {
      // Some pragmas like WAL aren't supported in sql.js (in-memory), ignore gracefully
      logger.warn(`Pragma ${pragmaStr} not applied: ${err.message}`);
    }
  }

  transaction(fn) {
    return (...args) => {
      this._db.run('BEGIN TRANSACTION');
      try {
        const result = fn(...args);
        this._db.run('COMMIT');
        scheduleSave();
        return result;
      } catch (err) {
        this._db.run('ROLLBACK');
        throw err;
      }
    };
  }

  close() {
    saveToDisk();
    this._db.close();
  }

  saveToDisk() {
    saveToDisk();
  }
}

function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveToDisk();
    saveTimer = null;
  }, 1000); // Debounce: save at most once per second
}

function saveToDisk() {
  if (!db || !dbPath) return;
  try {
    const data = db._db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbPath, buffer);
  } catch (err) {
    logger.error(`Failed to save database to disk: ${err.message}`);
  }
}

let initPromise = null;

function getDatabase() {
  if (db) return db;
  throw new Error('Database not initialized. Call initializeDatabase() first and await it.');
}

/**
 * Auto-seed the database with default data if users table is empty.
 * This ensures the app works immediately on first launch without needing `npm run seed`.
 */
async function autoSeedIfEmpty(dbInstance) {
  const users = dbInstance.prepare('SELECT COUNT(*) as count FROM users').get();
  if (users.count > 0) return; // Already seeded

  logger.info('No users found — auto-seeding default data...');

  // 1. Create default super admin
  const adminHash = bcrypt.hashSync('admin123', 12);
  dbInstance.prepare(
    'INSERT INTO users (username, password_hash, display_name, role) VALUES (?, ?, ?, ?)'
  ).run('admin', adminHash, 'Super Administrator', 'super_admin');
  logger.info('✅ Default super admin created (admin / admin123)');

  // 2. Seed sample classrooms + classroom users
  const classrooms = [
    { name: 'Class 1-A', room_number: '101', building: 'Main Block', floor: 'Ground Floor' },
    { name: 'Class 1-B', room_number: '102', building: 'Main Block', floor: 'Ground Floor' },
    { name: 'Class 2-A', room_number: '201', building: 'Main Block', floor: 'First Floor' },
    { name: 'Class 2-B', room_number: '202', building: 'Main Block', floor: 'First Floor' },
    { name: 'Class 3-A', room_number: '301', building: 'Main Block', floor: 'Second Floor' },
    { name: 'Class 3-B', room_number: '302', building: 'Main Block', floor: 'Second Floor' },
    { name: 'Computer Lab', room_number: 'CL-01', building: 'Science Block', floor: 'Ground Floor' },
    { name: 'Science Lab', room_number: 'SL-01', building: 'Science Block', floor: 'First Floor' },
    { name: 'Library Hall', room_number: 'LH-01', building: 'Library Block', floor: 'Ground Floor' },
    { name: 'Assembly Hall', room_number: 'AH-01', building: 'Main Block', floor: 'Ground Floor' },
  ];

  for (const cls of classrooms) {
    try {
      const result = dbInstance.prepare(
        'INSERT OR IGNORE INTO classrooms (name, room_number, building, floor) VALUES (?, ?, ?, ?)'
      ).run(cls.name, cls.room_number, cls.building, cls.floor);
      if (result.changes > 0) {
        const classroomId = result.lastInsertRowid;
        const username = `classroom_${cls.room_number.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
        const passwordHash = bcrypt.hashSync(`class${cls.room_number}`, 12);
        dbInstance.prepare(
          "INSERT OR IGNORE INTO users (username, password_hash, display_name, role, classroom_id) VALUES (?, ?, ?, 'classroom', ?)"
        ).run(username, passwordHash, cls.name, classroomId);
      }
    } catch (err) {
      logger.warn(`Skipping classroom ${cls.name}: ${err.message}`);
    }
  }
  logger.info('✅ Sample classrooms created');

  // 3. Seed default settings
  const defaultSettings = [
    { key: 'school_name', value: 'CampusCast Academy', category: 'branding' },
    { key: 'school_tagline', value: 'Excellence in Education', category: 'branding' },
    { key: 'school_logo', value: '', category: 'branding' },
    { key: 'primary_color', value: '#3b82f6', category: 'branding' },
    { key: 'default_resolution', value: '1280x720', category: 'streaming' },
    { key: 'default_bitrate', value: '2500k', category: 'streaming' },
    { key: 'default_framerate', value: '30', category: 'streaming' },
    { key: 'low_latency_mode', value: 'true', category: 'streaming' },
    { key: 'auto_record', value: 'true', category: 'recording' },
    { key: 'recording_format', value: 'mp4', category: 'recording' },
    { key: 'enable_ai_announcements', value: 'true', category: 'ai' },
    { key: 'enable_tts', value: 'true', category: 'ai' },
    { key: 'enable_live_captions', value: 'true', category: 'ai' },
    { key: 'default_language', value: 'en', category: 'ai' },
    { key: 'notice_rotation_interval', value: '10', category: 'notice_board' },
    { key: 'show_weather', value: 'true', category: 'notice_board' },
    { key: 'show_quote_of_day', value: 'true', category: 'notice_board' },
    { key: 'session_timeout', value: '86400', category: 'security' },
    { key: 'max_login_attempts', value: '5', category: 'security' },
  ];

  for (const setting of defaultSettings) {
    try {
      dbInstance.prepare('INSERT OR IGNORE INTO settings (key, value, category) VALUES (?, ?, ?)').run(
        setting.key, setting.value, setting.category
      );
    } catch (err) {
      // Ignore duplicates
    }
  }
  logger.info('✅ Default settings configured');

  // 4. Seed sample notifications
  const adminUser = dbInstance.prepare("SELECT id FROM users WHERE role = ?").get('super_admin');
  const sampleNotifications = [
    { title: 'Welcome to CampusCast AI Pro', message: 'Your school broadcasting system is now live! All classrooms are connected and ready to receive broadcasts, announcements, and alerts.', type: 'announcement', priority: 'high' },
    { title: 'Annual Sports Day', message: 'The Annual Sports Day will be held on Friday. All students are requested to report to the Assembly Hall at 8:00 AM in their respective house uniforms.', type: 'event', priority: 'normal' },
    { title: 'Mid-Term Examination Schedule', message: 'Mid-term examinations will commence from next Monday. The detailed timetable has been shared with all class teachers.', type: 'notice', priority: 'high' },
  ];
  for (const notif of sampleNotifications) {
    try {
      dbInstance.prepare('INSERT INTO notifications (title, message, type, priority, sent_by) VALUES (?, ?, ?, ?, ?)').run(
        notif.title, notif.message, notif.type, notif.priority, adminUser?.id || 1
      );
    } catch (err) {
      // Ignore
    }
  }
  logger.info('✅ Sample notifications created');

  // Force save after seeding
  saveToDisk();
  logger.info('🎉 Database auto-seed complete!');
}

async function initializeDatabase() {
  if (db) return db;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const SQL = await initSqlJs();

    dbPath = config.db.path;
    const dbDir = path.dirname(dbPath);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }

    let sqlJsDb;
    if (fs.existsSync(dbPath)) {
      const fileBuffer = fs.readFileSync(dbPath);
      sqlJsDb = new SQL.Database(fileBuffer);
      logger.info(`Database loaded from: ${dbPath}`);
    } else {
      sqlJsDb = new SQL.Database();
      logger.info(`New database created at: ${dbPath}`);
    }

    db = new DatabaseWrapper(sqlJsDb, dbPath);

    // Apply pragmas (some won't work in sql.js but that's fine)
    db.pragma('foreign_keys = ON');

    // Run schema
    const schemaPath = path.resolve(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    const statements = schema
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    for (const statement of statements) {
      try {
        db.exec(statement + ';');
      } catch (err) {
        // Ignore "table already exists" errors
        if (!err.message.includes('already exists')) {
          logger.error(`Schema execution error: ${err.message}`);
          logger.error(`Statement: ${statement.substring(0, 100)}...`);
        }
      }
    }

    // Save initial state
    saveToDisk();
    logger.info('Database schema initialized successfully');

    // Auto-seed if no users exist
    await autoSeedIfEmpty(db);

    return db;
  })();

  return initPromise;
}

function closeDatabase() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  if (db) {
    db.close();
    db = null;
    initPromise = null;
    logger.info('Database connection closed');
  }
}

module.exports = {
  getDatabase,
  initializeDatabase,
  closeDatabase,
};
