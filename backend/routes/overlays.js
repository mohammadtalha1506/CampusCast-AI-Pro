const router = require('express').Router();
const overlayController = require('../controllers/overlayController');
const { authenticateToken, requireRole, optionalAuth } = require('../middleware/auth');
const validators = require('../middleware/validator');

// Public - classroom viewers get active overlays
router.get('/active', optionalAuth, overlayController.getActiveOverlays);

// Admin-only
router.get('/', authenticateToken, requireRole('super_admin', 'admin'), overlayController.getOverlays);
router.post('/', authenticateToken, requireRole('super_admin', 'admin'), validators.createOverlay, overlayController.createOverlay);
router.post('/:id/activate', authenticateToken, requireRole('super_admin', 'admin'), validators.idParam, overlayController.activateOverlay);
router.post('/:id/deactivate', authenticateToken, requireRole('super_admin', 'admin'), validators.idParam, overlayController.deactivateOverlay);
router.delete('/:id', authenticateToken, requireRole('super_admin', 'admin'), validators.idParam, overlayController.deleteOverlay);

module.exports = router;
