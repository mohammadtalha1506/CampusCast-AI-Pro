const router = require('express').Router();
const analyticsController = require('../controllers/analyticsController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.get('/dashboard', authenticateToken, requireRole('super_admin', 'admin'), analyticsController.getDashboardStats);
router.get('/viewers', authenticateToken, requireRole('super_admin', 'admin'), analyticsController.getViewerAnalytics);
router.get('/connections', authenticateToken, requireRole('super_admin', 'admin'), analyticsController.getConnectionLogs);

module.exports = router;
