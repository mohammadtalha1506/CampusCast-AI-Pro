const router = require('express').Router();
const notificationController = require('../controllers/notificationController');
const { authenticateToken, requireRole, optionalAuth } = require('../middleware/auth');
const validators = require('../middleware/validator');

// Public endpoint for classroom viewers to get active notices
router.get('/active', optionalAuth, notificationController.getActiveNotices);

// Admin routes
router.get('/', authenticateToken, requireRole('super_admin', 'admin'), notificationController.getNotifications);
router.post('/', authenticateToken, requireRole('super_admin', 'admin'), validators.createNotification, notificationController.createNotification);
router.put('/:id', authenticateToken, requireRole('super_admin', 'admin'), validators.idParam, notificationController.updateNotification);
router.delete('/:id', authenticateToken, requireRole('super_admin', 'admin'), validators.idParam, notificationController.deleteNotification);

module.exports = router;
