const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

// Load config
const config = require('./config');
const logger = require('./utils/logger');
const { initializeDatabase, closeDatabase } = require('./database');
const { initializeStorageDirectories } = require('./utils/fileUtils');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const { generalLimiter } = require('./middleware/rateLimiter');
const { initializeSocket } = require('./services/socketService');
const { checkFFmpegInstalled } = require('./utils/ffmpegUtils');

// Initialize Express
const app = express();
const server = http.createServer(app);

// Initialize Socket.IO
const io = new Server(server, {
  cors: {
    origin: config.cors.origins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingTimeout: 60000,
  pingInterval: 25000,
  maxHttpBufferSize: 1e7,
});

// ==========================================
// Middleware Stack
// ==========================================

// Security headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false,
}));

// CORS
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);
    // Allow all origins on LAN
    if (config.nodeEnv === 'development' || origin.includes('localhost') || origin.match(/^https?:\/\/192\.168\./)) {
      return callback(null, true);
    }
    if (config.cors.origins.includes(origin)) {
      return callback(null, true);
    }
    callback(null, true); // Allow all for LAN deployment
  },
  credentials: true,
}));

// Rate limiting
app.use('/api/', generalLimiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ==========================================
// Static File Serving
// ==========================================

// HLS stream files (with proper MIME types and no-cache headers for live streaming)
app.use('/streams', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  if (req.path.endsWith('.m3u8')) {
    res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
  } else if (req.path.endsWith('.ts')) {
    res.setHeader('Content-Type', 'video/mp2t');
  }

  next();
}, express.static(config.storage.streams, { maxAge: 0 }));

// Uploaded files
app.use('/uploads', express.static(config.storage.uploads));

// Serve frontend build in production
const frontendDist = path.resolve(__dirname, '../frontend/dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
}

// ==========================================
// API Routes
// ==========================================

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'CampusCast AI Pro is running',
    version: '1.0.0',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Route registrations
app.use('/api/auth', require('./routes/auth'));
app.use('/api/broadcast', require('./routes/broadcast'));
app.use('/api/classrooms', require('./routes/classrooms'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/alerts', require('./routes/alerts'));
app.use('/api/overlays', require('./routes/overlays'));
app.use('/api/recordings', require('./routes/recordings'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/settings', require('./routes/settings'));
app.use('/api/ai', require('./routes/ai'));

// Serve frontend for all non-API routes (SPA support)
if (fs.existsSync(frontendDist)) {
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api/') && !req.path.startsWith('/streams/')) {
      res.sendFile(path.join(frontendDist, 'index.html'));
    }
  });
}

// Error handlers
app.use(notFoundHandler);
app.use(errorHandler);

// ==========================================
// Server Startup
// ==========================================

async function startServer() {
  logger.info('═══════════════════════════════════════════');
  logger.info('  CAMPUSCAST AI PRO - Starting Server');
  logger.info('═══════════════════════════════════════════');

  // Initialize storage directories
  initializeStorageDirectories(config);

  // Ensure logs directory exists
  const logsDir = path.resolve(__dirname, 'logs');
  if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
  }

  // Initialize database
  await initializeDatabase();
  logger.info('✅ Database initialized');

  // Check FFmpeg
  const ffmpegStatus = checkFFmpegInstalled();
  if (ffmpegStatus.installed) {
    logger.info(`✅ FFmpeg detected: ${ffmpegStatus.version}`);
  } else {
    logger.warn('⚠️  FFmpeg not found - broadcasting features will be unavailable');
    logger.warn('   Install FFmpeg: https://ffmpeg.org/download.html');
    logger.warn(`   Set FFMPEG_PATH in .env (current: ${config.ffmpeg.path})`);
  }

  // Initialize Socket.IO
  initializeSocket(io);
  logger.info('✅ Socket.IO initialized');

  // Start listening
  server.listen(config.port, config.host, () => {
    logger.info('═══════════════════════════════════════════');
    logger.info(`  🎬 CampusCast AI Pro is LIVE!`);
    logger.info(`  🌐 Server:  http://${config.host}:${config.port}`);
    logger.info(`  📡 API:     http://localhost:${config.port}/api`);
    logger.info(`  🔌 Socket:  ws://localhost:${config.port}`);
    logger.info(`  📺 Streams: http://localhost:${config.port}/streams`);
    logger.info(`  🔧 Mode:    ${config.nodeEnv}`);
    logger.info('═══════════════════════════════════════════');
  });
}

// ==========================================
// Graceful Shutdown
// ==========================================

function gracefulShutdown(signal) {
  logger.info(`${signal} received. Shutting down gracefully...`);

  server.close(() => {
    logger.info('HTTP server closed');
    closeDatabase();
    logger.info('Database connection closed');
    process.exit(0);
  });

  // Force exit after 10 seconds
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception:', err);
  gracefulShutdown('UNCAUGHT_EXCEPTION');
});
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Rejection:', reason);
});

// Start
startServer().catch(err => {
  logger.error('Failed to start server:', err);
  process.exit(1);
});
