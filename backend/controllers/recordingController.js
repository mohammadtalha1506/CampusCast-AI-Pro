const recordingService = require('../services/recordingService');
const path = require('path');
const fs = require('fs');

async function getRecordings(req, res) {
  const { limit = 50, offset = 0 } = req.query;
  const data = recordingService.getRecordings(parseInt(limit), parseInt(offset));

  res.json({ success: true, data });
}

async function getRecordingById(req, res) {
  const recording = recordingService.getRecordingById(parseInt(req.params.id));

  if (!recording) {
    return res.status(404).json({ success: false, message: 'Recording not found' });
  }

  res.json({ success: true, data: recording });
}

async function downloadRecording(req, res) {
  const recording = recordingService.getRecordingById(parseInt(req.params.id));

  if (!recording) {
    return res.status(404).json({ success: false, message: 'Recording not found' });
  }

  if (!fs.existsSync(recording.filepath)) {
    return res.status(404).json({ success: false, message: 'Recording file not found on disk' });
  }

  res.download(recording.filepath, recording.filename);
}

async function deleteRecording(req, res) {
  const deleted = recordingService.deleteRecording(parseInt(req.params.id));

  if (!deleted) {
    return res.status(404).json({ success: false, message: 'Recording not found' });
  }

  res.json({ success: true, message: 'Recording deleted' });
}

module.exports = {
  getRecordings,
  getRecordingById,
  downloadRecording,
  deleteRecording,
};
