const { getDatabase } = require('../database');

async function getDashboardStats(req, res) {
  const db = getDatabase();

  const totalClassrooms = db.prepare('SELECT COUNT(*) as count FROM classrooms').get().count;
  const onlineClassrooms = db.prepare('SELECT COUNT(*) as count FROM classrooms WHERE is_online = 1').get().count;
  const totalBroadcasts = db.prepare('SELECT COUNT(*) as count FROM broadcasts').get().count;
  const liveBroadcast = db.prepare("SELECT * FROM broadcasts WHERE status = 'live' ORDER BY started_at DESC LIMIT 1").get();
  const totalViewerLogs = db.prepare('SELECT COUNT(*) as count FROM viewer_logs').get().count;

  // Today's stats
  const todayBroadcasts = db.prepare(`
    SELECT COUNT(*) as count FROM broadcasts
    WHERE date(started_at) = date('now')
  `).get().count;

  const todayNotifications = db.prepare(`
    SELECT COUNT(*) as count FROM notifications
    WHERE date(created_at) = date('now')
  `).get().count;

  // Peak viewers
  const peakViewers = db.prepare('SELECT MAX(peak_viewers) as peak FROM broadcasts').get().peak || 0;

  // Recent activity
  const recentBroadcasts = db.prepare(`
    SELECT b.id, b.title, b.status, b.started_at, b.stopped_at, b.total_viewers,
           u.display_name as started_by_name
    FROM broadcasts b
    LEFT JOIN users u ON b.started_by = u.id
    ORDER BY b.created_at DESC LIMIT 5
  `).all();

  const recentNotifications = db.prepare(`
    SELECT n.id, n.title, n.type, n.priority, n.created_at,
           u.display_name as sent_by_name
    FROM notifications n
    LEFT JOIN users u ON n.sent_by = u.id
    ORDER BY n.created_at DESC LIMIT 5
  `).all();

  const recentAlerts = db.prepare(`
    SELECT a.*, u.display_name as triggered_by_name
    FROM alerts a
    LEFT JOIN users u ON a.triggered_by = u.id
    ORDER BY a.created_at DESC LIMIT 5
  `).all();

  res.json({
    success: true,
    data: {
      stats: {
        totalClassrooms,
        onlineClassrooms,
        totalBroadcasts,
        todayBroadcasts,
        todayNotifications,
        totalViewerLogs,
        peakViewers,
        isLive: !!liveBroadcast,
      },
      liveBroadcast,
      recentBroadcasts,
      recentNotifications,
      recentAlerts,
    },
  });
}

async function getViewerAnalytics(req, res) {
  const { days = 7 } = req.query;
  const db = getDatabase();

  // Viewer logs per day
  const dailyViewers = db.prepare(`
    SELECT date(created_at) as date, COUNT(DISTINCT classroom_id) as unique_classrooms,
           COUNT(*) as total_events
    FROM viewer_logs
    WHERE created_at >= datetime('now', '-${parseInt(days)} days')
    GROUP BY date(created_at)
    ORDER BY date ASC
  `).all();

  // Most active classrooms
  const topClassrooms = db.prepare(`
    SELECT c.name, c.room_number, COUNT(vl.id) as view_count,
           SUM(vl.duration_seconds) as total_duration
    FROM viewer_logs vl
    JOIN classrooms c ON vl.classroom_id = c.id
    WHERE vl.created_at >= datetime('now', '-${parseInt(days)} days')
    GROUP BY vl.classroom_id
    ORDER BY view_count DESC
    LIMIT 10
  `).all();

  // Most viewed broadcasts
  const topBroadcasts = db.prepare(`
    SELECT b.title, b.started_at, b.total_viewers, b.peak_viewers
    FROM broadcasts b
    WHERE b.started_at >= datetime('now', '-${parseInt(days)} days')
    ORDER BY b.total_viewers DESC
    LIMIT 10
  `).all();

  // Broadcast duration stats
  const broadcastStats = db.prepare(`
    SELECT 
      COUNT(*) as total_broadcasts,
      AVG(CAST((julianday(stopped_at) - julianday(started_at)) * 86400 AS INTEGER)) as avg_duration,
      MAX(CAST((julianday(stopped_at) - julianday(started_at)) * 86400 AS INTEGER)) as max_duration,
      SUM(total_viewers) as total_all_viewers,
      MAX(peak_viewers) as peak_all_viewers
    FROM broadcasts
    WHERE started_at >= datetime('now', '-${parseInt(days)} days')
    AND stopped_at IS NOT NULL
  `).get();

  // Hourly distribution
  const hourlyDistribution = db.prepare(`
    SELECT strftime('%H', created_at) as hour, COUNT(*) as count
    FROM viewer_logs
    WHERE created_at >= datetime('now', '-${parseInt(days)} days')
    GROUP BY hour
    ORDER BY hour ASC
  `).all();

  res.json({
    success: true,
    data: {
      dailyViewers,
      topClassrooms,
      topBroadcasts,
      broadcastStats,
      hourlyDistribution,
      period: `${days} days`,
    },
  });
}

async function getConnectionLogs(req, res) {
  const { limit = 100, offset = 0 } = req.query;
  const db = getDatabase();

  const logs = db.prepare(`
    SELECT vl.*, c.name as classroom_name, c.room_number,
           b.title as broadcast_title, u.display_name as user_name
    FROM viewer_logs vl
    LEFT JOIN classrooms c ON vl.classroom_id = c.id
    LEFT JOIN broadcasts b ON vl.broadcast_id = b.id
    LEFT JOIN users u ON vl.user_id = u.id
    ORDER BY vl.created_at DESC
    LIMIT ? OFFSET ?
  `).all(parseInt(limit), parseInt(offset));

  const total = db.prepare('SELECT COUNT(*) as count FROM viewer_logs').get().count;

  res.json({
    success: true,
    data: { logs, total },
  });
}

module.exports = {
  getDashboardStats,
  getViewerAnalytics,
  getConnectionLogs,
};
