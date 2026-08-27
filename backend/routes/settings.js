const router = require('express').Router();
const settingsController = require('../controllers/settingsController');
const { authenticateToken, requireRole, optionalAuth } = require('../middleware/auth');
const validators = require('../middleware/validator');

// Public settings (school name, branding)
router.get('/public', settingsController.getPublicSettings);

// Admin routes
router.get('/', authenticateToken, requireRole('super_admin', 'admin'), settingsController.getSettings);
router.put('/', authenticateToken, requireRole('super_admin', 'admin'), validators.updateSettings, settingsController.updateSettings);
router.get('/:key', authenticateToken, requireRole('super_admin', 'admin'), settingsController.getSettingByKey);

module.exports = router;
