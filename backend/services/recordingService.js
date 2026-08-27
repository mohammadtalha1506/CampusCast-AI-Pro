const fs = require('fs');
const path = require('path');
const config = require('../config');
const { getDatabase } = require('../database');
const logger = require('../utils/logger');
const { formatFileSize } = require('../utils/fileUtils');

function getRecordings(limit = 50, offset = 0) {
  const db = getDatabase();
  const recordings = db.prepare(`
    SELECT r.*, b.title as broadcast_title, b.started_at as broadcast_started_at
    FROM recordings r
    LEFT JOIN broadcasts b ON r.broadcast_id = b.id
    ORDER BY r.created_at DESC
    LIMIT ? OFFSET ?
  `).all(limit, offset);

  const total = db.prepare('SELECT COUNT(*) as count FROM recordings').get().count;

  return {
    recordings: recordings.map(r => ({
      ...r,
      file_size_formatted: formatFileSize(r.file_size),
      duration_formatted: formatDuration(r.duration_seconds),
      exists: fs.existsSync(r.filepath),
    })),
    total,
    limit,
    offset,
  };
}

function getRecordingById(id) {
  const db = getDatabase();
  const recording = db.prepare(`
    SELECT r.*, b.title as broadcast_title
    FROM recordings r
    LEFT JOIN broadcasts b ON r.broadcast_id = b.id
    WHERE r.id = ?
  `).get(id);

  if (recording) {
    recording.exists = fs.existsSync(recording.filepath);
    recording.file_size_formatted = formatFileSize(recording.file_size);
    recording.duration_formatted = formatDuration(recording.duration_seconds);
  }

  return recording;
}

function saveRecording(broadcastId, filename, filepath) {
  const db = getDatabase();

  let fileSize = 0;
  try {
    if (fs.existsSync(filepath)) {
      fileSize = fs.statSync(filepath).size;
    }
  } catch {}

  const result = db.prepare(`
    INSERT INTO recordings (broadcast_id, filename, filepath, file_size)
    VALUES (?, ?, ?, ?)
  `).run(broadcastId, filename, filepath, fileSize);

  logger.info(`Recording saved: ${filename} (${formatFileSize(fileSize)})`);
  return result.lastInsertRowid;
}

function updateRecordingSize(id) {
  const db = getDatabase();
  const recording = db.prepare('SELECT filepath FROM recordings WHERE id = ?').get(id);

  if (recording && fs.existsSync(recording.filepath)) {
    const fileSize = fs.statSync(recording.filepath).size;
    db.prepare('UPDATE recordings SET file_size = ? WHERE id = ?').run(fileSize, id);
    return fileSize;
  }
  return 0;
}

function deleteRecording(id) {
  const db = getDatabase();
  const recording = db.prepare('SELECT filepath FROM recordings WHERE id = ?').get(id);

  if (recording) {
    // Delete file if it exists
    if (fs.existsSync(recording.filepath)) {
      try {
        fs.unlinkSync(recording.filepath);
        logger.info(`Recording file deleted: ${recording.filepath}`);
      } catch (err) {
        logger.error(`Failed to delete recording file: ${err.message}`);
      }
    }

    db.prepare('DELETE FROM recordings WHERE id = ?').run(id);
    return true;
  }
  return false;
}

function formatDuration(seconds) {
  if (!seconds) return '0:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

module.exports = {
  getRecordings,
  getRecordingById,
  saveRecording,
  updateRecordingSize,
  deleteRecording,
};
