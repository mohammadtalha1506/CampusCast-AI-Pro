const { initializeDatabase, closeDatabase } = require('./database/index.js');
async function run() {
  const db = await initializeDatabase();
  const alerts = db.prepare('SELECT id, type, title, is_active FROM alerts WHERE is_active = 1').all();
  console.log("Active alerts before clear:", JSON.stringify(alerts, null, 2));
  
  if (alerts.length > 0) {
    db.prepare('UPDATE alerts SET is_active = 0, deactivated_at = datetime(\'now\')').run();
    console.log("Deactivated all alerts in DB.");
  }
  
  // CRITICAL: closeDatabase forces flush to disk!
  closeDatabase();
}
run();
