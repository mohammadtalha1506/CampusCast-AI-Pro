const { getDatabase } = require('../database');
const streamingService = require('../services/streamingService');
const hlsService = require('../services/hlsService');
const socketService = require('../services/socketService');
const { saveRecording } = require('../services/recordingService');
const logger = require('../utils/logger');

async function startBroadcast(req, res) {
  const { title, camera_source, audio_source, resolution, bitrate } = req.body;
  const db = getDatabase();

  // Check if already broadcasting
  if (streamingService.isLive()) {
    return res.status(409).json({
      success: false,
      message: 'A broadcast is already in progress',
    });
  }

  // Create broadcast record
  const result = db.prepare(`
    INSERT INTO broadcasts (title, started_by, status, camera_source, audio_source, resolution, bitrate, started_at)
    VALUES (?, ?, 'live', ?, ?, ?, ?, datetime('now'))
  `).run(title, req.user.id, camera_source || '', audio_source || '', resolution || '1280x720', bitrate || '2500k');

  const broadcastId = result.lastInsertRowid;

  try {
    // Start FFmpeg stream
    await streamingService.startStream({
      cameraSource: camera_source,
      audioSource: audio_source,
      resolution: resolution || '1280x720',
      bitrate: bitrate || '2500k',
      broadcastId,
    });

    // Start recording
    const autoRecord = db.prepare("SELECT value FROM settings WHERE key = 'auto_record'").get();
    let recordingInfo = null;
    if (!autoRecord || autoRecord.value === 'true') {
      recordingInfo = streamingService.startRecording(broadcastId);
      if (recordingInfo) {
        db.prepare('UPDATE broadcasts SET recording_path = ? WHERE id = ?').run(recordingInfo.filepath, broadcastId);
      }
    }

    // Notify all classrooms
    socketService.emitBroadcastStart({
      broadcastId,
      title,
      streamUrl: hlsService.getStreamUrl(),
      startedAt: new Date().toISOString(),
    });

    logger.info(`Broadcast started: "${title}" by ${req.user.username}`);

    res.json({
      success: true,
      data: {
        broadcastId,
        title,
        streamUrl: hlsService.getStreamUrl(),
        recording: recordingInfo ? true : false,
        status: 'live',
      },
    });
  } catch (err) {
    // Update broadcast status to error
    db.prepare("UPDATE broadcasts SET status = 'error', stopped_at = datetime('now') WHERE id = ?").run(broadcastId);
    logger.error(`Failed to start broadcast: ${err.message}`);

    res.status(500).json({
      success: false,
      message: `Failed to start broadcast: ${err.message}`,
    });
  }
}

async function stopBroadcast(req, res) {
  const db = getDatabase();

  if (!streamingService.isLive()) {
    return res.status(400).json({
      success: false,
      message: 'No active broadcast to stop',
    });
  }

  const streamStatus = streamingService.getStreamStatus();
  const broadcastId = streamStatus.broadcastId;

  // Stop recording first
  streamingService.stopRecording();

  // Stop stream
  await streamingService.stopStream();

  // Update broadcast record
  if (broadcastId) {
    const viewerCount = socketService.getViewerCount();
    db.prepare(`
      UPDATE broadcasts
      SET status = 'stopped', stopped_at = datetime('now'), total_viewers = ?
      WHERE id = ?
    `).run(viewerCount, broadcastId);

    // Update recording file size
    const broadcast = db.prepare('SELECT recording_path FROM broadcasts WHERE id = ?').get(broadcastId);
    if (broadcast?.recording_path) {
      const fs = require('fs');
      try {
        if (fs.existsSync(broadcast.recording_path)) {
          const stat = fs.statSync(broadcast.recording_path);
          saveRecording(broadcastId, require('path').basename(broadcast.recording_path), broadcast.recording_path);
        }
      } catch {}
    }
  }

  // Notify all classrooms
  socketService.emitBroadcastStop({
    broadcastId,
    stoppedAt: new Date().toISOString(),
  });

  logger.info(`Broadcast stopped by ${req.user.username}`);

  res.json({
    success: true,
    message: 'Broadcast stopped successfully',
  });
}

async function getBroadcastStatus(req, res) {
  const status = streamingService.getStreamStatus();
  const viewerCount = socketService.getViewerCount();
  const onlineClassrooms = socketService.getOnlineClassrooms();
  const playlistInfo = hlsService.getPlaylistInfo();

  res.json({
    success: true,
    data: {
      ...status,
      viewerCount,
      onlineClassrooms,
      playlistInfo,
      streamUrl: status.isLive ? hlsService.getStreamUrl() : null,
    },
  });
}

async function getBroadcastHistory(req, res) {
  const { limit = 50, offset = 0 } = req.query;
  const db = getDatabase();

  const broadcasts = db.prepare(`
    SELECT b.*, u.display_name as started_by_name
    FROM broadcasts b
    LEFT JOIN users u ON b.started_by = u.id
    ORDER BY b.created_at DESC
    LIMIT ? OFFSET ?
  `).all(parseInt(limit), parseInt(offset));

  const total = db.prepare('SELECT COUNT(*) as count FROM broadcasts').get().count;

  res.json({
    success: true,
    data: { broadcasts, total, limit: parseInt(limit), offset: parseInt(offset) },
  });
}

async function getBroadcastById(req, res) {
  const { id } = req.params;
  const db = getDatabase();

  const broadcast = db.prepare(`
    SELECT b.*, u.display_name as started_by_name
    FROM broadcasts b
    LEFT JOIN users u ON b.started_by = u.id
    WHERE b.id = ?
  `).get(id);

  if (!broadcast) {
    return res.status(404).json({
      success: false,
      message: 'Broadcast not found',
    });
  }

  // Get viewer logs for this broadcast
  const viewerLogs = db.prepare(`
    SELECT vl.*, c.name as classroom_name, c.room_number
    FROM viewer_logs vl
    LEFT JOIN classrooms c ON vl.classroom_id = c.id
    WHERE vl.broadcast_id = ?
    ORDER BY vl.created_at DESC
  `).all(id);

  res.json({
    success: true,
    data: { ...broadcast, viewerLogs },
  });
}

async function deleteBroadcast(req, res) {
  const { id } = req.params;
  const db = getDatabase();

  const broadcast = db.prepare('SELECT id FROM broadcasts WHERE id = ?').get(id);
  if (!broadcast) {
    return res.status(404).json({ success: false, message: 'Broadcast not found' });
  }

  db.prepare('DELETE FROM broadcasts WHERE id = ?').run(id);

  res.json({
    success: true,
    message: 'Broadcast record deleted',
  });
}

module.exports = {
  startBroadcast,
  stopBroadcast,
  getBroadcastStatus,
  getBroadcastHistory,
  getBroadcastById,
  deleteBroadcast,
};
