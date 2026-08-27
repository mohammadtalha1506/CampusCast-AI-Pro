const router = require('express').Router();
const broadcastController = require('../controllers/broadcastController');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { broadcastLimiter } = require('../middleware/rateLimiter');
const validators = require('../middleware/validator');

// Admin-only broadcast control
router.post('/start', authenticateToken, requireRole('super_admin', 'admin'), broadcastLimiter, validators.startBroadcast, broadcastController.startBroadcast);
router.post('/stop', authenticateToken, requireRole('super_admin', 'admin'), broadcastController.stopBroadcast);

// Status - accessible to all authenticated users
router.get('/status', authenticateToken, broadcastController.getBroadcastStatus);

// History - admin only
router.get('/history', authenticateToken, requireRole('super_admin', 'admin'), broadcastController.getBroadcastHistory);
router.get('/:id', authenticateToken, requireRole('super_admin', 'admin'), validators.idParam, broadcastController.getBroadcastById);
router.delete('/:id', authenticateToken, requireRole('super_admin'), validators.idParam, broadcastController.deleteBroadcast);

module.exports = router;
