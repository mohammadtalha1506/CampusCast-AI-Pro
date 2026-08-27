const bcrypt = require('bcryptjs');
const { getDatabase } = require('../database');
const logger = require('../utils/logger');

async function getClassrooms(req, res) {
  const db = getDatabase();
  const classrooms = db.prepare(`
    SELECT c.*, u.username as login_username
    FROM classrooms c
    LEFT JOIN users u ON u.classroom_id = c.id AND u.role = 'classroom'
    ORDER BY c.room_number ASC
  `).all();

  res.json({
    success: true,
    data: classrooms,
  });
}

async function getClassroomById(req, res) {
  const { id } = req.params;
  const db = getDatabase();

  const classroom = db.prepare(`
    SELECT c.*, u.username as login_username, u.id as user_id
    FROM classrooms c
    LEFT JOIN users u ON u.classroom_id = c.id AND u.role = 'classroom'
    WHERE c.id = ?
  `).get(id);

  if (!classroom) {
    return res.status(404).json({ success: false, message: 'Classroom not found' });
  }

  // Get recent viewer logs
  const recentLogs = db.prepare(`
    SELECT vl.*, b.title as broadcast_title
    FROM viewer_logs vl
    LEFT JOIN broadcasts b ON vl.broadcast_id = b.id
    WHERE vl.classroom_id = ?
    ORDER BY vl.created_at DESC
    LIMIT 20
  `).all(id);

  res.json({
    success: true,
    data: { ...classroom, recentLogs },
  });
}

async function createClassroom(req, res) {
  const { name, room_number, building, floor, device_type } = req.body;
  const db = getDatabase();

  // Check if room number already exists
  const existing = db.prepare('SELECT id FROM classrooms WHERE room_number = ?').get(room_number);
  if (existing) {
    return res.status(409).json({
      success: false,
      message: 'A classroom with this room number already exists',
    });
  }

  const result = db.prepare(`
    INSERT INTO classrooms (name, room_number, building, floor, device_type)
    VALUES (?, ?, ?, ?, ?)
  `).run(name, room_number, building || '', floor || '', device_type || 'smart_board');

  const classroomId = result.lastInsertRowid;

  // Auto-create classroom login account
  const username = `classroom_${room_number.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
  const password = `class${room_number}`;
  const passwordHash = bcrypt.hashSync(password, 12);

  db.prepare(`
    INSERT INTO users (username, password_hash, display_name, role, classroom_id)
    VALUES (?, ?, ?, 'classroom', ?)
  `).run(username, passwordHash, name, classroomId);

  logger.info(`Classroom created: ${name} (${room_number}) by ${req.user.username}`);

  res.status(201).json({
    success: true,
    data: {
      id: classroomId,
      name,
      room_number,
      building: building || '',
      floor: floor || '',
      credentials: { username, password },
    },
  });
}

async function updateClassroom(req, res) {
  const { id } = req.params;
  const { name, room_number, building, floor, device_type } = req.body;
  const db = getDatabase();

  const classroom = db.prepare('SELECT * FROM classrooms WHERE id = ?').get(id);
  if (!classroom) {
    return res.status(404).json({ success: false, message: 'Classroom not found' });
  }

  // Check room number uniqueness if changed
  if (room_number && room_number !== classroom.room_number) {
    const existing = db.prepare('SELECT id FROM classrooms WHERE room_number = ? AND id != ?').get(room_number, id);
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A classroom with this room number already exists',
      });
    }
  }

  db.prepare(`
    UPDATE classrooms
    SET name = ?, room_number = ?, building = ?, floor = ?, device_type = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    name || classroom.name,
    room_number || classroom.room_number,
    building !== undefined ? building : classroom.building,
    floor !== undefined ? floor : classroom.floor,
    device_type || classroom.device_type,
    id
  );

  // Update user display name if name changed
  if (name && name !== classroom.name) {
    db.prepare("UPDATE users SET display_name = ? WHERE classroom_id = ? AND role = 'classroom'").run(name, id);
  }

  logger.info(`Classroom updated: ${name || classroom.name} by ${req.user.username}`);

  res.json({
    success: true,
    message: 'Classroom updated successfully',
  });
}

async function deleteClassroom(req, res) {
  const { id } = req.params;
  const db = getDatabase();

  const classroom = db.prepare('SELECT name FROM classrooms WHERE id = ?').get(id);
  if (!classroom) {
    return res.status(404).json({ success: false, message: 'Classroom not found' });
  }

  // Delete associated user
  db.prepare("DELETE FROM users WHERE classroom_id = ? AND role = 'classroom'").run(id);

  // Delete classroom
  db.prepare('DELETE FROM classrooms WHERE id = ?').run(id);

  logger.info(`Classroom deleted: ${classroom.name} by ${req.user.username}`);

  res.json({
    success: true,
    message: 'Classroom deleted successfully',
  });
}

async function resetClassroomCredentials(req, res) {
  const { id } = req.params;
  const db = getDatabase();

  const classroom = db.prepare('SELECT * FROM classrooms WHERE id = ?').get(id);
  if (!classroom) {
    return res.status(404).json({ success: false, message: 'Classroom not found' });
  }

  const username = `classroom_${classroom.room_number.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
  const password = `class${classroom.room_number}_${Date.now().toString(36).slice(-4)}`;
  const passwordHash = bcrypt.hashSync(password, 12);

  const existingUser = db.prepare("SELECT id FROM users WHERE classroom_id = ? AND role = 'classroom'").get(id);

  if (existingUser) {
    db.prepare('UPDATE users SET username = ?, password_hash = ? WHERE id = ?').run(username, passwordHash, existingUser.id);
  } else {
    db.prepare(`
      INSERT INTO users (username, password_hash, display_name, role, classroom_id)
      VALUES (?, ?, ?, 'classroom', ?)
    `).run(username, passwordHash, classroom.name, id);
  }

  res.json({
    success: true,
    data: { username, password },
  });
}

module.exports = {
  getClassrooms,
  getClassroomById,
  createClassroom,
  updateClassroom,
  deleteClassroom,
  resetClassroomCredentials,
};
