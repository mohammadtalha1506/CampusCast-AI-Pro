const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const { getDatabase } = require('../database');
const logger = require('../utils/logger');

async function login(req, res) {
  const { username, password } = req.body;
  const db = getDatabase();

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);

  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Invalid username or password',
    });
  }

  if (!user.is_active) {
    return res.status(403).json({
      success: false,
      message: 'Account has been deactivated',
    });
  }

  const validPassword = bcrypt.compareSync(password, user.password_hash);
  if (!validPassword) {
    return res.status(401).json({
      success: false,
      message: 'Invalid username or password',
    });
  }

  // Update last login
  db.prepare("UPDATE users SET last_login = datetime('now') WHERE id = ?").run(user.id);

  const token = jwt.sign(
    { userId: user.id, role: user.role },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );

  const refreshToken = jwt.sign(
    { userId: user.id, type: 'refresh' },
    config.jwt.secret,
    { expiresIn: config.jwt.refreshExpiresIn }
  );

  logger.info(`User logged in: ${username} (${user.role})`);

  // Get classroom info if classroom user
  let classroom = null;
  if (user.classroom_id) {
    classroom = db.prepare('SELECT * FROM classrooms WHERE id = ?').get(user.classroom_id);
  }

  res.json({
    success: true,
    data: {
      token,
      refreshToken,
      user: {
        id: user.id,
        username: user.username,
        displayName: user.display_name,
        role: user.role,
        classroomId: user.classroom_id,
        classroom,
      },
    },
  });
}

async function refreshToken(req, res) {
  const { refreshToken: token } = req.body;

  if (!token) {
    return res.status(400).json({
      success: false,
      message: 'Refresh token is required',
    });
  }

  try {
    const decoded = jwt.verify(token, config.jwt.secret);

    if (decoded.type !== 'refresh') {
      return res.status(400).json({
        success: false,
        message: 'Invalid token type',
      });
    }

    const db = getDatabase();
    const user = db.prepare('SELECT id, role, is_active FROM users WHERE id = ?').get(decoded.userId);

    if (!user || !user.is_active) {
      return res.status(401).json({
        success: false,
        message: 'User not found or inactive',
      });
    }

    const newToken = jwt.sign(
      { userId: user.id, role: user.role },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    res.json({
      success: true,
      data: { token: newToken },
    });
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Invalid refresh token',
    });
  }
}

async function getProfile(req, res) {
  const db = getDatabase();
  const user = db.prepare(`
    SELECT u.id, u.username, u.display_name, u.role, u.classroom_id, u.last_login, u.created_at,
           c.name as classroom_name, c.room_number
    FROM users u
    LEFT JOIN classrooms c ON u.classroom_id = c.id
    WHERE u.id = ?
  `).get(req.user.id);

  res.json({
    success: true,
    data: user,
  });
}

async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  const db = getDatabase();

  const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);

  if (!bcrypt.compareSync(currentPassword, user.password_hash)) {
    return res.status(400).json({
      success: false,
      message: 'Current password is incorrect',
    });
  }

  const newHash = bcrypt.hashSync(newPassword, 12);
  db.prepare('UPDATE users SET password_hash = ?, updated_at = datetime(\'now\') WHERE id = ?').run(newHash, req.user.id);

  logger.info(`Password changed for user: ${req.user.username}`);

  res.json({
    success: true,
    message: 'Password changed successfully',
  });
}

async function createUser(req, res) {
  const { username, password, display_name, role, classroom_id } = req.body;
  const db = getDatabase();

  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existing) {
    return res.status(409).json({
      success: false,
      message: 'Username already exists',
    });
  }

  const passwordHash = bcrypt.hashSync(password, 12);

  const result = db.prepare(`
    INSERT INTO users (username, password_hash, display_name, role, classroom_id)
    VALUES (?, ?, ?, ?, ?)
  `).run(username, passwordHash, display_name, role, classroom_id || null);

  logger.info(`User created: ${username} (${role}) by ${req.user.username}`);

  res.status(201).json({
    success: true,
    data: {
      id: result.lastInsertRowid,
      username,
      display_name,
      role,
      classroom_id: classroom_id || null,
    },
  });
}

async function getUsers(req, res) {
  const db = getDatabase();
  const users = db.prepare(`
    SELECT u.id, u.username, u.display_name, u.role, u.classroom_id, u.is_active, u.last_login, u.created_at,
           c.name as classroom_name
    FROM users u
    LEFT JOIN classrooms c ON u.classroom_id = c.id
    ORDER BY u.created_at DESC
  `).all();

  res.json({
    success: true,
    data: users,
  });
}

async function deleteUser(req, res) {
  const { id } = req.params;
  const db = getDatabase();

  if (parseInt(id) === req.user.id) {
    return res.status(400).json({
      success: false,
      message: 'Cannot delete your own account',
    });
  }

  const user = db.prepare('SELECT username, role FROM users WHERE id = ?').get(id);
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found',
    });
  }

  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  logger.info(`User deleted: ${user.username} by ${req.user.username}`);

  res.json({
    success: true,
    message: 'User deleted successfully',
  });
}

module.exports = {
  login,
  refreshToken,
  getProfile,
  changePassword,
  createUser,
  getUsers,
  deleteUser,
};
