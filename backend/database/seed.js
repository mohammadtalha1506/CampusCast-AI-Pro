const bcrypt = require('bcryptjs');
const path = require('path');
const { initializeDatabase, getDatabase } = require('./index');

async function seed() {
  console.log('🌱 Seeding CampusCast AI Pro database...\n');

  const db = await initializeDatabase();

  // Seed default super admin
  const existingAdmin = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
  if (!existingAdmin) {
    const passwordHash = bcrypt.hashSync('admin123', 12);
    db.prepare(`
      INSERT INTO users (username, password_hash, display_name, role)
      VALUES (?, ?, ?, ?)
    `).run('admin', passwordHash, 'School Admin', 'super_admin');
    console.log('✅ Default super admin created (admin / admin123)');
  } else {
    console.log('⏭️  Super admin already exists, skipping');
  }

  // Seed sample classrooms
  const classrooms = [
    { name: 'Class 1-A', room_number: '101', building: 'Main Block', floor: 'Ground Floor' },
    { name: 'Class 1-B', room_number: '102', building: 'Main Block', floor: 'Ground Floor' },
    { name: 'Class 2-A', room_number: '201', building: 'Main Block', floor: 'First Floor' },
    { name: 'Class 2-B', room_number: '202', building: 'Main Block', floor: 'First Floor' },
    { name: 'Class 3-A', room_number: '301', building: 'Main Block', floor: 'Second Floor' },
    { name: 'Class 3-B', room_number: '302', building: 'Main Block', floor: 'Second Floor' },
    { name: 'Computer Lab', room_number: 'CL-01', building: 'Science Block', floor: 'Ground Floor' },
    { name: 'Science Lab', room_number: 'SL-01', building: 'Science Block', floor: 'First Floor' },
    { name: 'Library Hall', room_number: 'LH-01', building: 'Library Block', floor: 'Ground Floor' },
    { name: 'Assembly Hall', room_number: 'AH-01', building: 'Main Block', floor: 'Ground Floor' },
  ];

  const insertClassroom = db.prepare(`
    INSERT OR IGNORE INTO classrooms (name, room_number, building, floor)
    VALUES (?, ?, ?, ?)
  `);

  const insertClassroomUser = db.prepare(`
    INSERT OR IGNORE INTO users (username, password_hash, display_name, role, classroom_id)
    VALUES (?, ?, ?, 'classroom', ?)
  `);

  let classroomsCreated = 0;
  for (const cls of classrooms) {
    const result = insertClassroom.run(cls.name, cls.room_number, cls.building, cls.floor);
    if (result.changes > 0) {
      classroomsCreated++;
      const classroomId = result.lastInsertRowid;
      const username = `classroom_${cls.room_number.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
      const passwordHash = bcrypt.hashSync(`class${cls.room_number}`, 12);
      insertClassroomUser.run(username, passwordHash, cls.name, classroomId);
    }
  }
  console.log(`✅ ${classroomsCreated} classrooms created with login credentials`);

  // Seed default settings
  const defaultSettings = [
    { key: 'school_name', value: 'CampusCast Academy', category: 'branding' },
    { key: 'school_tagline', value: 'Excellence in Education', category: 'branding' },
    { key: 'school_logo', value: '', category: 'branding' },
    { key: 'primary_color', value: '#3b82f6', category: 'branding' },
    { key: 'default_resolution', value: '1280x720', category: 'streaming' },
    { key: 'default_bitrate', value: '2500k', category: 'streaming' },
    { key: 'default_framerate', value: '30', category: 'streaming' },
    { key: 'low_latency_mode', value: 'true', category: 'streaming' },
    { key: 'auto_record', value: 'true', category: 'recording' },
    { key: 'recording_format', value: 'mp4', category: 'recording' },
    { key: 'enable_ai_announcements', value: 'true', category: 'ai' },
    { key: 'enable_tts', value: 'true', category: 'ai' },
    { key: 'enable_live_captions', value: 'true', category: 'ai' },
    { key: 'default_language', value: 'en', category: 'ai' },
    { key: 'notice_rotation_interval', value: '10', category: 'notice_board' },
    { key: 'show_weather', value: 'true', category: 'notice_board' },
    { key: 'show_quote_of_day', value: 'true', category: 'notice_board' },
    { key: 'session_timeout', value: '86400', category: 'security' },
    { key: 'max_login_attempts', value: '5', category: 'security' },
  ];

  const insertSetting = db.prepare(`
    INSERT OR IGNORE INTO settings (key, value, category)
    VALUES (?, ?, ?)
  `);

  let settingsCreated = 0;
  for (const setting of defaultSettings) {
    const result = insertSetting.run(setting.key, setting.value, setting.category);
    if (result.changes > 0) settingsCreated++;
  }
  console.log(`✅ ${settingsCreated} default settings configured`);

  // Seed sample notifications for the notice board
  const sampleNotifications = [
    {
      title: 'Welcome to CampusCast AI Pro',
      message: 'Your school broadcasting system is now live! All classrooms are connected and ready to receive broadcasts, announcements, and alerts.',
      type: 'announcement',
      priority: 'high',
    },
    {
      title: 'Annual Sports Day',
      message: 'The Annual Sports Day will be held on Friday. All students are requested to report to the Assembly Hall at 8:00 AM in their respective house uniforms.',
      type: 'event',
      priority: 'normal',
    },
    {
      title: 'Mid-Term Examination Schedule',
      message: 'Mid-term examinations will commence from next Monday. The detailed timetable has been shared with all class teachers. Students are advised to prepare accordingly.',
      type: 'notice',
      priority: 'high',
    },
  ];

  const adminUser = db.prepare('SELECT id FROM users WHERE role = ?').get('super_admin');
  const insertNotification = db.prepare(`
    INSERT INTO notifications (title, message, type, priority, sent_by)
    VALUES (?, ?, ?, ?, ?)
  `);

  for (const notif of sampleNotifications) {
    insertNotification.run(notif.title, notif.message, notif.type, notif.priority, adminUser?.id || 1);
  }
  console.log(`✅ ${sampleNotifications.length} sample notifications created`);

  console.log('\n🎉 Database seeding complete!');
  console.log('\n📋 Default Login Credentials:');
  console.log('   Admin:  admin / admin123');
  console.log('   Classrooms: classroom_101 / class101, classroom_102 / class102, etc.\n');

  process.exit(0);
}

seed().catch(err => {
  console.error('❌ Seeding failed:', err.message);
  process.exit(1);
});
