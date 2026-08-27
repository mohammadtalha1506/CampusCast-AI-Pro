const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const config = require('../config');
const logger = require('../utils/logger');
const { buildHLSArgs, generateMasterPlaylist } = require('../utils/ffmpegUtils');
const { ensureDirectory, cleanDirectory } = require('../utils/fileUtils');

let currentProcess = null;
let currentRecordingProcess = null;
let currentBroadcastId = null;
let streamHealth = {
  isLive: false,
  fps: 0,
  bitrate: '0k',
  uptime: 0,
  errors: 0,
  lastError: null,
  startedAt: null,
  frames: 0,
};
let healthCheckInterval = null;
let restartAttempts = 0;
const MAX_RESTART_ATTEMPTS = 5;

function getStreamStatus() {
  return {
    ...streamHealth,
    isLive: currentProcess !== null && streamHealth.isLive,
    broadcastId: currentBroadcastId,
    pid: currentProcess?.pid || null,
  };
}

async function startStream(options = {}) {
  if (currentProcess) {
    throw new Error('A broadcast is already running. Stop it first.');
  }

  const {
    cameraSource,
    audioSource,
    resolution = config.streaming.defaultResolution,
    bitrate = config.streaming.defaultBitrate,
    framerate = config.streaming.defaultFramerate,
    broadcastId,
  } = options;

  const outputDir = path.join(config.streaming.outputDir, 'live');
  ensureDirectory(outputDir);
  cleanDirectory(outputDir);

  currentBroadcastId = broadcastId;
  restartAttempts = 0;

  const inputArgs = await buildInputArgs(cameraSource, audioSource);

  const hlsArgs = buildHLSArgs(inputArgs, outputDir, {
    resolution,
    bitrate,
    framerate,
  });

  // Write master playlist for ABR support
  const masterPlaylist = [
    '#EXTM3U',
    '#EXT-X-VERSION:3',
    '',
    `#EXT-X-STREAM-INF:BANDWIDTH=${parseInt(bitrate) * 1000 || 2500000},RESOLUTION=${resolution}`,
    'stream.m3u8',
    '',
  ].join('\n');

  fs.writeFileSync(path.join(outputDir, 'master.m3u8'), masterPlaylist);

  return new Promise((resolve, reject) => {
    try {
      logger.info(`Starting FFmpeg stream with camera: ${cameraSource}, audio: ${audioSource}`);
      logger.debug(`FFmpeg args: ${config.ffmpeg.path} ${hlsArgs.join(' ')}`);

      currentProcess = spawn(config.ffmpeg.path, hlsArgs, {
        windowsHide: true,
      });

      let startupTimeout = setTimeout(() => {
        if (!streamHealth.isLive) {
          logger.warn('Stream startup timeout - checking if segments are being created...');
        }
      }, 10000);

      currentProcess.stderr.on('data', (data) => {
        const output = data.toString();

        // Parse FFmpeg progress output
        const fpsMatch = output.match(/fps=\s*(\d+)/);
        const bitrateMatch = output.match(/bitrate=\s*([\d.]+kbits\/s)/);
        const frameMatch = output.match(/frame=\s*(\d+)/);

        if (fpsMatch) streamHealth.fps = parseInt(fpsMatch[1]);
        if (bitrateMatch) streamHealth.bitrate = bitrateMatch[1];
        if (frameMatch) streamHealth.frames = parseInt(frameMatch[1]);

        if (!streamHealth.isLive && (streamHealth.frames > 0 || output.includes('Output #0'))) {
          streamHealth.isLive = true;
          streamHealth.startedAt = new Date().toISOString();
          clearTimeout(startupTimeout);
          logger.info('Stream is now live');
          resolve({ success: true, message: 'Stream started successfully' });
        }

        if (output.includes('Error') || output.includes('error')) {
          const errorLine = output.trim().split('\n').find(l => l.toLowerCase().includes('error'));
          if (errorLine && !errorLine.includes('error hiding')) {
            streamHealth.errors++;
            streamHealth.lastError = errorLine.trim();
            logger.warn(`FFmpeg warning: ${errorLine.trim()}`);
          }
        }
      });

      currentProcess.on('close', (code) => {
        logger.info(`FFmpeg process exited with code ${code}`);
        clearTimeout(startupTimeout);

        if (code !== 0 && streamHealth.isLive && restartAttempts < MAX_RESTART_ATTEMPTS) {
          logger.warn(`Stream crashed, attempting restart (${restartAttempts + 1}/${MAX_RESTART_ATTEMPTS})`);
          handleStreamRestart(options);
        } else {
          cleanupStream();
          if (!streamHealth.isLive) {
            reject(new Error(`FFmpeg exited with code ${code}. Check camera/microphone connection.`));
          }
        }
      });

      currentProcess.on('error', (err) => {
        clearTimeout(startupTimeout);
        logger.error(`FFmpeg process error: ${err.message}`);
        cleanupStream();
        reject(new Error(`Failed to start FFmpeg: ${err.message}`));
      });

      // Start health monitoring
      startHealthCheck();

      // Set a fallback resolve timeout - if we get segments but no stderr indication
      setTimeout(() => {
        const m3u8Path = path.join(outputDir, 'stream.m3u8');
        if (!streamHealth.isLive && fs.existsSync(m3u8Path)) {
          streamHealth.isLive = true;
          streamHealth.startedAt = new Date().toISOString();
          clearTimeout(startupTimeout);
          logger.info('Stream detected via m3u8 file creation');
          resolve({ success: true, message: 'Stream started successfully' });
        }
      }, 8000);

    } catch (err) {
      cleanupStream();
      reject(err);
    }
  });
}

async function buildInputArgs(cameraSource, audioSource) {
  const args = [];

  if (cameraSource && cameraSource.startsWith('rtsp://')) {
    // RTSP/IP Camera input
    args.push(
      '-rtsp_transport', 'tcp',
      '-i', cameraSource
    );
  } else {
    // DirectShow input (USB webcam, capture card)
    // If no devices specified, auto-detect the first available ones
    let videoDevice = cameraSource;
    let audioDevice = audioSource;

    if (!videoDevice || !audioDevice) {
      try {
        const { listDevices } = require('../utils/ffmpegUtils');
        const detected = await listDevices();
        if (!videoDevice && detected.video.length > 0) {
          videoDevice = detected.video[0].name;
          logger.info(`Auto-detected video device: "${videoDevice}"`);
        }
        if (!audioDevice && detected.audio.length > 0) {
          audioDevice = detected.audio[0].name;
          logger.info(`Auto-detected audio device: "${audioDevice}"`);
        }
      } catch (err) {
        logger.warn(`Device auto-detection failed: ${err.message}`);
      }
    }

    if (!videoDevice) {
      throw new Error('No video device found. Please connect a webcam or select a camera source.');
    }

    let inputDevice = '';
    if (videoDevice && audioDevice) {
      inputDevice = `video=${videoDevice}:audio=${audioDevice}`;
    } else {
      inputDevice = `video=${videoDevice}`;
    }

    args.push(
      '-use_wallclock_as_timestamps', '1',
      '-f', 'dshow',
      '-rtbufsize', '256M',
      '-video_size', config.streaming.defaultResolution,
      '-framerate', String(config.streaming.defaultFramerate),
      '-i', inputDevice
    );
  }

  return args;
}

async function stopStream() {
  if (!currentProcess) {
    return { success: true, message: 'No active broadcast' };
  }

  return new Promise((resolve) => {
    logger.info('Stopping FFmpeg stream...');

    const killTimeout = setTimeout(() => {
      if (currentProcess) {
        currentProcess.kill('SIGKILL');
        logger.warn('FFmpeg force killed after timeout');
      }
      cleanupStream();
      resolve({ success: true, message: 'Stream force stopped' });
    }, 5000);

    currentProcess.on('close', () => {
      clearTimeout(killTimeout);
      cleanupStream();
      resolve({ success: true, message: 'Stream stopped successfully' });
    });

    // Send quit command to FFmpeg
    try {
      currentProcess.stdin.write('q');
    } catch {
      currentProcess.kill('SIGTERM');
    }
  });
}

function startRecording(broadcastId) {
  const recordingDir = config.streaming.recordingDir;
  ensureDirectory(recordingDir);

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `broadcast_${broadcastId}_${timestamp}.mp4`;
  const filepath = path.join(recordingDir, filename);

  const outputDir = path.join(config.streaming.outputDir, 'live');
  const m3u8Path = path.join(outputDir, 'stream.m3u8');

  // Wait for m3u8 to exist before starting recording
  const checkInterval = setInterval(() => {
    if (fs.existsSync(m3u8Path)) {
      clearInterval(checkInterval);

      currentRecordingProcess = spawn(config.ffmpeg.path, [
        '-i', m3u8Path,
        '-c', 'copy',
        '-movflags', '+faststart',
        '-y',
        filepath,
      ], { windowsHide: true });

      currentRecordingProcess.on('close', (code) => {
        logger.info(`Recording process exited with code ${code}`);
        currentRecordingProcess = null;
      });

      currentRecordingProcess.on('error', (err) => {
        logger.error(`Recording error: ${err.message}`);
        currentRecordingProcess = null;
      });

      logger.info(`Recording started: ${filename}`);
    }
  }, 1000);

  // Clear check after 30s if m3u8 never appears
  setTimeout(() => clearInterval(checkInterval), 30000);

  return { filename, filepath };
}

function stopRecording() {
  if (currentRecordingProcess) {
    try {
      currentRecordingProcess.stdin.write('q');
    } catch {
      currentRecordingProcess.kill('SIGTERM');
    }
    currentRecordingProcess = null;
    logger.info('Recording stopped');
  }
}

function handleStreamRestart(options) {
  restartAttempts++;
  cleanupStream();

  const delay = Math.min(1000 * Math.pow(2, restartAttempts), 30000);
  logger.info(`Restarting stream in ${delay}ms...`);

  setTimeout(async () => {
    try {
      await startStream(options);
    } catch (err) {
      logger.error(`Stream restart failed: ${err.message}`);
    }
  }, delay);
}

function startHealthCheck() {
  stopHealthCheck();
  healthCheckInterval = setInterval(() => {
    if (currentProcess && streamHealth.isLive) {
      streamHealth.uptime = Math.floor(
        (Date.now() - new Date(streamHealth.startedAt).getTime()) / 1000
      );

      // Check if segments are being generated
      const outputDir = path.join(config.streaming.outputDir, 'live');
      const m3u8Path = path.join(outputDir, 'stream.m3u8');
      if (!fs.existsSync(m3u8Path)) {
        streamHealth.errors++;
        logger.warn('HLS playlist not found - stream may have stalled');
      }
    }
  }, 5000);
}

function stopHealthCheck() {
  if (healthCheckInterval) {
    clearInterval(healthCheckInterval);
    healthCheckInterval = null;
  }
}

function cleanupStream() {
  stopHealthCheck();
  currentProcess = null;
  currentBroadcastId = null;
  streamHealth = {
    isLive: false,
    fps: 0,
    bitrate: '0k',
    uptime: 0,
    errors: 0,
    lastError: null,
    startedAt: null,
    frames: 0,
  };
}

function isLive() {
  return currentProcess !== null && streamHealth.isLive;
}

module.exports = {
  startStream,
  stopStream,
  getStreamStatus,
  startRecording,
  stopRecording,
  isLive,
};
