-- =============================================
-- CAMPUSCAST AI PRO - Database Schema
-- SQLite3 DDL
-- =============================================

-- Users table (admins and classroom accounts)
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    display_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('super_admin','admin','classroom')),
    classroom_id INTEGER REFERENCES classrooms(id) ON DELETE SET NULL,
    is_active INTEGER DEFAULT 1,
    last_login TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

-- Classrooms table
CREATE TABLE IF NOT EXISTS classrooms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    room_number TEXT NOT NULL UNIQUE,
    building TEXT DEFAULT '',
    floor TEXT DEFAULT '',
    device_type TEXT DEFAULT 'smart_board',
    is_online INTEGER DEFAULT 0,
    last_seen TEXT,
    ip_address TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

-- Broadcasts table
CREATE TABLE IF NOT EXISTS broadcasts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    started_by INTEGER REFERENCES users(id),
    status TEXT DEFAULT 'stopped' CHECK(status IN ('live','stopped','error')),
    camera_source TEXT,
    audio_source TEXT,
    resolution TEXT DEFAULT '1280x720',
    bitrate TEXT DEFAULT '2500k',
    recording_path TEXT,
    started_at TEXT,
    stopped_at TEXT,
    peak_viewers INTEGER DEFAULT 0,
    total_viewers INTEGER DEFAULT 0,
    summary TEXT,
    key_points TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT DEFAULT 'notice' CHECK(type IN ('notice','announcement','message','event')),
    priority TEXT DEFAULT 'normal' CHECK(priority IN ('low','normal','high','urgent')),
    sent_by INTEGER REFERENCES users(id),
    target_classrooms TEXT DEFAULT 'all',
    is_active INTEGER DEFAULT 1,
    expires_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

-- Emergency Alerts table
CREATE TABLE IF NOT EXISTS alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL CHECK(type IN ('fire','earthquake','lockdown','custom')),
    title TEXT NOT NULL,
    message TEXT,
    severity TEXT DEFAULT 'critical',
    triggered_by INTEGER REFERENCES users(id),
    is_active INTEGER DEFAULT 0,
    activated_at TEXT,
    deactivated_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

-- School Settings table
CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key TEXT NOT NULL UNIQUE,
    value TEXT,
    category TEXT DEFAULT 'general',
    updated_at TEXT DEFAULT (datetime('now'))
);

-- Viewer Logs table
CREATE TABLE IF NOT EXISTS viewer_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    broadcast_id INTEGER REFERENCES broadcasts(id) ON DELETE CASCADE,
    classroom_id INTEGER REFERENCES classrooms(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id),
    action TEXT CHECK(action IN ('joined','left','reconnected')),
    duration_seconds INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
);

-- AI Logs table
CREATE TABLE IF NOT EXISTS ai_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    feature TEXT NOT NULL,
    input_text TEXT,
    output_text TEXT,
    language TEXT DEFAULT 'en',
    user_id INTEGER REFERENCES users(id),
    created_at TEXT DEFAULT (datetime('now'))
);

-- Overlays table
CREATE TABLE IF NOT EXISTS overlays (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT CHECK(type IN ('text','ticker','banner')),
    content TEXT NOT NULL,
    style TEXT DEFAULT '{}',
    is_active INTEGER DEFAULT 0,
    created_by INTEGER REFERENCES users(id),
    created_at TEXT DEFAULT (datetime('now'))
);

-- Recordings table
CREATE TABLE IF NOT EXISTS recordings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    broadcast_id INTEGER REFERENCES broadcasts(id) ON DELETE CASCADE,
    filename TEXT NOT NULL,
    filepath TEXT NOT NULL,
    file_size INTEGER DEFAULT 0,
    duration_seconds INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_classrooms_room_number ON classrooms(room_number);
CREATE INDEX IF NOT EXISTS idx_broadcasts_status ON broadcasts(status);
CREATE INDEX IF NOT EXISTS idx_broadcasts_started_at ON broadcasts(started_at);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);
CREATE INDEX IF NOT EXISTS idx_notifications_is_active ON notifications(is_active);
CREATE INDEX IF NOT EXISTS idx_alerts_is_active ON alerts(is_active);
CREATE INDEX IF NOT EXISTS idx_alerts_type ON alerts(type);
CREATE INDEX IF NOT EXISTS idx_viewer_logs_broadcast_id ON viewer_logs(broadcast_id);
CREATE INDEX IF NOT EXISTS idx_viewer_logs_classroom_id ON viewer_logs(classroom_id);
CREATE INDEX IF NOT EXISTS idx_settings_key ON settings(key);
CREATE INDEX IF NOT EXISTS idx_overlays_is_active ON overlays(is_active);
