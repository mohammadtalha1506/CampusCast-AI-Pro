const bcrypt = require('bcryptjs');
const { initializeDatabase, closeDatabase } = require('./database/index.js');
async function run() {
  const db = await initializeDatabase();
  const user = db.prepare('SELECT password_hash FROM users WHERE username = ?').get('classroom_101');
  const valid = bcrypt.compareSync('class101', user.password_hash);
  console.log("Is password valid?", valid);
  closeDatabase();
}
run();
