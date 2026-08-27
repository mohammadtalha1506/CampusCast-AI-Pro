const jwt = require('jsonwebtoken');
const config = require('../config');
const { getDatabase } = require('../database');
const logger = require('../utils/logger');

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access token required',
    });
  }

  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    const db = getDatabase();
    const user = db.prepare('SELECT id, username, display_name, role, classroom_id, is_active FROM users WHERE id = ?').get(decoded.userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found',
      });
    }

    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        message: 'Account deactivated',
      });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired',
        code: 'TOKEN_EXPIRED',
      });
    }
    return res.status(403).json({
      success: false,
      message: 'Invalid token',
    });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    if (!roles.includes(req.user.role)) {
      logger.warn(`Access denied: User ${req.user.username} (${req.user.role}) attempted to access resource requiring ${roles.join('/')}`);
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions',
      });
    }

    next();
  };
}

function optionalAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    const db = getDatabase();
    const user = db.prepare('SELECT id, username, display_name, role, classroom_id, is_active FROM users WHERE id = ?').get(decoded.userId);
    if (user && user.is_active) {
      req.user = user;
    }
  } catch {
    // Token invalid, continue without auth
  }

  next();
}

function authenticateSocket(socket, next) {
  const token = socket.handshake.auth?.token || socket.handshake.query?.token;

  if (!token) {
    return next(new Error('Authentication required'));
  }

  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    const db = getDatabase();
    const user = db.prepare('SELECT id, username, display_name, role, classroom_id, is_active FROM users WHERE id = ?').get(decoded.userId);

    if (!user || !user.is_active) {
      return next(new Error('User not found or inactive'));
    }

    socket.user = user;
    next();
  } catch (err) {
    next(new Error('Invalid token'));
  }
}

module.exports = {
  authenticateToken,
  requireRole,
  optionalAuth,
  authenticateSocket,
};
