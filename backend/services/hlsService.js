const fs = require('fs');
const path = require('path');
const config = require('../config');
const logger = require('../utils/logger');

function getStreamUrl() {
  return `/streams/live/master.m3u8`;
}

function getStreamDirectory() {
  return path.join(config.streaming.outputDir, 'live');
}

function isStreamAvailable() {
  const m3u8Path = path.join(getStreamDirectory(), 'stream.m3u8');
  return fs.existsSync(m3u8Path);
}

function getSegmentCount() {
  const dir = getStreamDirectory();
  if (!fs.existsSync(dir)) return 0;

  const files = fs.readdirSync(dir);
  return files.filter(f => f.endsWith('.ts')).length;
}

function getPlaylistInfo() {
  const m3u8Path = path.join(getStreamDirectory(), 'stream.m3u8');
  if (!fs.existsSync(m3u8Path)) return null;

  try {
    const content = fs.readFileSync(m3u8Path, 'utf8');
    const segments = content.split('\n').filter(l => l.endsWith('.ts'));
    const durations = content.match(/#EXTINF:([\d.]+)/g) || [];

    return {
      segmentCount: segments.length,
      totalDuration: durations.reduce((acc, d) => {
        const val = parseFloat(d.replace('#EXTINF:', ''));
        return acc + (isNaN(val) ? 0 : val);
      }, 0),
      lastModified: fs.statSync(m3u8Path).mtime,
    };
  } catch {
    return null;
  }
}

function cleanupOldSegments(maxAge = 60000) {
  const dir = getStreamDirectory();
  if (!fs.existsSync(dir)) return;

  const now = Date.now();
  const files = fs.readdirSync(dir);

  for (const file of files) {
    if (file.endsWith('.ts')) {
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);
      if (now - stat.mtimeMs > maxAge) {
        try {
          fs.unlinkSync(filePath);
        } catch {
          // File may be in use
        }
      }
    }
  }
}

module.exports = {
  getStreamUrl,
  getStreamDirectory,
  isStreamAvailable,
  getSegmentCount,
  getPlaylistInfo,
  cleanupOldSegments,
};
