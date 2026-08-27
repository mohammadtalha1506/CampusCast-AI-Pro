const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const config = {
  port: parseInt(process.env.PORT, 10) || 3001,
  host: process.env.HOST || '0.0.0.0',
  nodeEnv: process.env.NODE_ENV || 'development',

  jwt: {
    secret: process.env.JWT_SECRET || 'campuscast-default-secret-change-me',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },

  db: {
    path: process.env.DB_PATH || path.resolve(__dirname, '../storage/database/campuscast.db'),
  },

  ffmpeg: {
    path: process.env.FFMPEG_PATH || 'ffmpeg',
  },

  streaming: {
    hlsSegmentDuration: parseInt(process.env.HLS_SEGMENT_DURATION, 10) || 2,
    hlsListSize: parseInt(process.env.HLS_LIST_SIZE, 10) || 6,
    outputDir: process.env.STREAM_OUTPUT_DIR || path.resolve(__dirname, '../storage/streams'),
    recordingDir: process.env.RECORDING_OUTPUT_DIR || path.resolve(__dirname, '../storage/recordings'),
    defaultResolution: process.env.DEFAULT_RESOLUTION || '1280x720',
    defaultBitrate: process.env.DEFAULT_BITRATE || '2500k',
    defaultFramerate: parseInt(process.env.DEFAULT_FRAMERATE, 10) || 30,
  },

  cors: {
    origins: (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:3001').split(',').map(s => s.trim()),
  },

  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 900000,
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 100,
    authMax: parseInt(process.env.AUTH_RATE_LIMIT_MAX, 10) || 10,
  },

  ai: {
    openaiApiKey: process.env.OPENAI_API_KEY || '',
    libreTranslateUrl: process.env.LIBRETRANSLATE_URL || '',
  },

  school: {
    name: process.env.SCHOOL_NAME || 'My School',
    tagline: process.env.SCHOOL_TAGLINE || 'Excellence in Education',
  },

  storage: {
    streams: path.resolve(__dirname, '../storage/streams'),
    recordings: path.resolve(__dirname, '../storage/recordings'),
    uploads: path.resolve(__dirname, '../storage/uploads'),
    database: path.resolve(__dirname, '../storage/database'),
  },
};

module.exports = config;
