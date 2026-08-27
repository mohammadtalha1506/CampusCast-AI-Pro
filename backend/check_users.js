const { initializeDatabase } = require('./database/index.js');
async function run() {
  const db = await initializeDatabase();
  const users = db.prepare('SELECT username, role, classroom_id FROM users').all();
  console.log(JSON.stringify(users, null, 2));
}
run();
