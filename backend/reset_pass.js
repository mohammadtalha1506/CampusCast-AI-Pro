const bcrypt = require('bcryptjs');
const { initializeDatabase, closeDatabase } = require('./database/index.js');

async function run() {
  const db = await initializeDatabase();
  const classrooms = db.prepare('SELECT id, username FROM users WHERE role = ?').all('classroom');
  const updateStmt = db.prepare('UPDATE users SET password_hash = ? WHERE id = ?');
  
  let updated = 0;
  for (const cls of classrooms) {
    const roomNumber = cls.username.replace('classroom_', '');
    const newPassword = `class${roomNumber}`;
    const hash = bcrypt.hashSync(newPassword, 12);
    updateStmt.run(hash, cls.id);
    updated++;
    console.log(`Reset ${cls.username} to password: ${newPassword}`);
  }
  
  console.log(`Successfully reset passwords for ${updated} classrooms.`);
  
  // CRITICAL: closeDatabase forces the in-memory db to flush to disk!
  closeDatabase();
}

run();
