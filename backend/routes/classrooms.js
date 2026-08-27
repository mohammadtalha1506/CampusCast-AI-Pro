const router = require('express').Router();
const classroomController = require('../controllers/classroomController');
const { authenticateToken, requireRole } = require('../middleware/auth');
const validators = require('../middleware/validator');

router.get('/', authenticateToken, classroomController.getClassrooms);
router.get('/:id', authenticateToken, validators.idParam, classroomController.getClassroomById);

// Admin-only management
router.post('/', authenticateToken, requireRole('super_admin', 'admin'), validators.createClassroom, classroomController.createClassroom);
router.put('/:id', authenticateToken, requireRole('super_admin', 'admin'), validators.updateClassroom, classroomController.updateClassroom);
router.delete('/:id', authenticateToken, requireRole('super_admin'), validators.idParam, classroomController.deleteClassroom);
router.post('/:id/reset-credentials', authenticateToken, requireRole('super_admin', 'admin'), validators.idParam, classroomController.resetClassroomCredentials);

module.exports = router;
