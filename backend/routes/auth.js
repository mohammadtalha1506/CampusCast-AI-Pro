const router = require('express').Router();
const authController = require('../controllers/authController');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');
const validators = require('../middleware/validator');

// Public routes
router.post('/login', authLimiter, validators.login, authController.login);
router.post('/refresh', authController.refreshToken);

// Protected routes
router.get('/profile', authenticateToken, authController.getProfile);
router.put('/change-password', authenticateToken, authController.changePassword);

// Admin-only routes
router.get('/users', authenticateToken, requireRole('super_admin', 'admin'), authController.getUsers);
router.post('/users', authenticateToken, requireRole('super_admin'), validators.createUser, authController.createUser);
router.delete('/users/:id', authenticateToken, requireRole('super_admin'), validators.idParam, authController.deleteUser);

module.exports = router;
