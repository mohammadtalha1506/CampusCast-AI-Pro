const router = require('express').Router();
const recordingController = require('../controllers/recordingController');
const { authenticateToken, requireRole } = require('../middleware/auth');
const validators = require('../middleware/validator');

router.get('/', authenticateToken, requireRole('super_admin', 'admin'), recordingController.getRecordings);
router.get('/:id', authenticateToken, requireRole('super_admin', 'admin'), validators.idParam, recordingController.getRecordingById);
router.get('/:id/download', authenticateToken, requireRole('super_admin', 'admin'), validators.idParam, recordingController.downloadRecording);
router.delete('/:id', authenticateToken, requireRole('super_admin'), validators.idParam, recordingController.deleteRecording);

module.exports = router;
