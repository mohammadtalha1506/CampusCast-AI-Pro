const router = require('express').Router();
const alertController = require('../controllers/alertController');
const { authenticateToken, requireRole, optionalAuth } = require('../middleware/auth');
const validators = require('../middleware/validator');

// Public - classroom viewers check for active alerts
router.get('/active', optionalAuth, alertController.getActiveAlert);

// Admin-only
router.post('/trigger', authenticateToken, requireRole('super_admin', 'admin'), validators.triggerAlert, alertController.triggerAlert);
router.post('/:id/deactivate', authenticateToken, requireRole('super_admin', 'admin'), validators.idParam, alertController.deactivateAlert);
router.post('/deactivate-all', authenticateToken, requireRole('super_admin', 'admin'), alertController.deactivateAllAlerts);
router.get('/history', authenticateToken, requireRole('super_admin', 'admin'), alertController.getAlertHistory);

module.exports = router;
