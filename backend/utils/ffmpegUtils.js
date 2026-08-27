const { execSync, spawn } = require('child_process');
const config = require('../config');
const logger = require('./logger');

function checkFFmpegInstalled() {
  try {
    const output = execSync(`"${config.ffmpeg.path}" -version`, {
      encoding: 'utf8',
      timeout: 10000,
      windowsHide: true,
    });
    const versionMatch = output.match(/ffmpeg version ([^\s]+)/);
    const version = versionMatch ? versionMatch[1] : 'unknown';
    logger.info(`FFmpeg found: version ${version}`);
    return { installed: true, version, path: config.ffmpeg.path };
  } catch (err) {
    logger.error('FFmpeg not found. Please install FFmpeg and set FFMPEG_PATH in .env');
    return { installed: false, version: null, path: config.ffmpeg.path };
  }
}

function listDevices() {
  return new Promise((resolve) => {
    const devices = { video: [], audio: [] };

    try {
      // Use 2>&1 to redirect stderr to stdout so it gets captured natively
      const output = execSync(
        `"${config.ffmpeg.path}" -list_devices true -f dshow -i dummy 2>&1`,
        {
          encoding: 'utf8',
          timeout: 15000,
          windowsHide: true,
          shell: true,
        }
      );
      parseDeviceOutput(output, devices);
    } catch (err) {
      const output = err.stdout || err.stderr || err.message || '';
      parseDeviceOutput(output, devices);
    }

    resolve(devices);
  });
}

function parseDeviceOutput(output, devices) {
  const lines = output.split('\n');
  let currentType = null;

  for (const line of lines) {
    // Detect section headers (Old format)
    if (line.includes('DirectShow video devices') || line.includes('video devices')) {
      currentType = 'video';
      continue;
    }
    if (line.includes('DirectShow audio devices') || line.includes('audio devices')) {
      currentType = 'audio';
      continue;
    }

    // Skip lines with "Alternative name" or @device_pnp
    if (line.includes('Alternative name') || line.includes('@device_')) {
      continue;
    }

    // Extract device name from quoted strings like: "HP TrueVision HD Camera" (video)
    const nameMatch = line.match(/"([^"]+)"/);
    if (nameMatch) {
      const deviceName = nameMatch[1];
      
      // For newer FFmpeg formats, the type might be at the end of the line: (video) or (audio)
      let type = currentType;
      if (line.includes('(video)')) type = 'video';
      if (line.includes('(audio)')) type = 'audio';

      // Skip alternative names that look like device PNP paths
      if (type && !deviceName.startsWith('@device') && !deviceName.includes('\\\\?\\')) {
        devices[type].push({
          name: deviceName,
          type: type,
          id: deviceName,
        });
      }
    }
  }
}

function buildHLSArgs(inputArgs, outputDir, options = {}) {
  const {
    resolution = '1280x720',
    bitrate = '2500k',
    framerate = 30,
    segmentDuration = config.streaming.hlsSegmentDuration,
    listSize = config.streaming.hlsListSize,
  } = options;

  const [width, height] = resolution.split('x').map(Number);

  const args = [
    ...inputArgs,
    '-fflags', 'nobuffer',
    '-flags', 'low_delay',
    '-c:v', 'libx264',
    '-preset', 'ultrafast',
    '-tune', 'zerolatency',
    '-b:v', bitrate,
    '-s', `${width}x${height}`,
    '-r', String(framerate),
    '-fps_mode', 'cfr',
    '-g', String(framerate * 2),
    '-keyint_min', String(framerate),
    '-sc_threshold', '0',
    '-force_key_frames', `expr:gte(t,n_forced*${segmentDuration})`,
    '-c:a', 'aac',
    '-b:a', '128k',
    '-ar', '44100',
    '-af', 'aresample=async=1',
    '-f', 'hls',
    '-hls_time', String(segmentDuration),
    '-hls_list_size', String(listSize),
    '-hls_flags', 'delete_segments+independent_segments+omit_endlist',
    '-hls_segment_type', 'mpegts',
    '-hls_segment_filename', `${outputDir}/segment_%03d.ts`,
    `${outputDir}/stream.m3u8`,
  ];

  return args;
}

function buildMultiBitrateArgs(inputArgs, outputDir, options = {}) {
  const {
    framerate = 30,
    segmentDuration = config.streaming.hlsSegmentDuration,
    listSize = config.streaming.hlsListSize,
  } = options;

  const variants = [
    { suffix: '720p', width: 1280, height: 720, bitrate: '2500k', audioBitrate: '128k' },
    { suffix: '480p', width: 854, height: 480, bitrate: '1200k', audioBitrate: '96k' },
    { suffix: '360p', width: 640, height: 360, bitrate: '600k', audioBitrate: '64k' },
  ];

  const args = [
    ...inputArgs,
    '-filter_complex', `[0:v]split=${variants.length}${variants.map((_, i) => `[v${i}]`).join('')}`,
  ];

  variants.forEach((v, i) => {
    args.push(
      '-map', `[v${i}]`,
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-tune', 'zerolatency',
      '-b:v', v.bitrate,
      '-s', `${v.width}x${v.height}`,
      '-r', String(framerate),
      '-fps_mode', 'cfr',
      '-g', String(framerate * 2),
      '-keyint_min', String(framerate),
      '-sc_threshold', '0',
      '-force_key_frames', `expr:gte(t,n_forced*${segmentDuration})`,
      '-map', '0:a',
      '-c:a', 'aac',
      '-b:a', v.audioBitrate,
      '-ar', '44100',
      '-af', 'aresample=async=1',
      '-f', 'hls',
      '-hls_time', String(segmentDuration),
      '-hls_list_size', String(listSize),
      '-hls_flags', 'delete_segments+independent_segments+omit_endlist',
      '-hls_segment_type', 'mpegts',
      '-hls_segment_filename', `${outputDir}/stream_${v.suffix}_%03d.ts`,
      `${outputDir}/stream_${v.suffix}.m3u8`
    );
  });

  return { args, variants };
}

function generateMasterPlaylist(outputDir, variants) {
  const lines = ['#EXTM3U', '#EXT-X-VERSION:3', ''];

  const bandwidthMap = {
    '720p': { bandwidth: 2628000, resolution: '1280x720' },
    '480p': { bandwidth: 1296000, resolution: '854x480' },
    '360p': { bandwidth: 664000, resolution: '640x360' },
  };

  for (const v of variants) {
    const bw = bandwidthMap[v.suffix] || { bandwidth: 2628000, resolution: `${v.width}x${v.height}` };
    lines.push(`#EXT-X-STREAM-INF:BANDWIDTH=${bw.bandwidth},RESOLUTION=${bw.resolution}`);
    lines.push(`stream_${v.suffix}.m3u8`);
    lines.push('');
  }

  return lines.join('\n');
}

function buildRecordingArgs(inputArgs, outputPath) {
  return [
    ...inputArgs,
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-movflags', '+faststart',
    '-y',
    outputPath,
  ];
}

module.exports = {
  checkFFmpegInstalled,
  listDevices,
  buildHLSArgs,
  buildMultiBitrateArgs,
  generateMasterPlaylist,
  buildRecordingArgs,
};
