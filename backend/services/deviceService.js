const { listDevices: ffmpegListDevices, checkFFmpegInstalled } = require('../utils/ffmpegUtils');
const logger = require('../utils/logger');

let cachedDevices = null;
let lastScanTime = 0;
const CACHE_DURATION = 30000; // 30 seconds

async function getDevices(forceRefresh = false) {
  const now = Date.now();

  if (!forceRefresh && cachedDevices && (now - lastScanTime) < CACHE_DURATION) {
    return cachedDevices;
  }

  try {
    const devices = await ffmpegListDevices();
    cachedDevices = devices;
    lastScanTime = now;
    logger.info(`Device scan complete: ${devices.video.length} video, ${devices.audio.length} audio devices found`);
    return devices;
  } catch (err) {
    logger.error('Device scan failed:', err.message);
    return cachedDevices || { video: [], audio: [] };
  }
}

async function getVideoDevices() {
  const devices = await getDevices();
  return devices.video;
}

async function getAudioDevices() {
  const devices = await getDevices();
  return devices.audio;
}

function getFFmpegStatus() {
  return checkFFmpegInstalled();
}

function clearDeviceCache() {
  cachedDevices = null;
  lastScanTime = 0;
}

module.exports = {
  getDevices,
  getVideoDevices,
  getAudioDevices,
  getFFmpegStatus,
  clearDeviceCache,
};
