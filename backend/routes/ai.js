const router = require('express').Router();
const aiController = require('../controllers/aiController');
const { authenticateToken, requireRole } = require('../middleware/auth');
const validators = require('../middleware/validator');

// Device detection
router.get('/devices', authenticateToken, requireRole('super_admin', 'admin'), aiController.getDevices);

// AI Announcement Generator
router.post('/generate-announcement', authenticateToken, requireRole('super_admin', 'admin'), validators.aiGenerate, aiController.generateAnnouncement);

// Text-to-Speech
router.post('/tts', authenticateToken, requireRole('super_admin', 'admin'), aiController.textToSpeech);
router.get('/voices', authenticateToken, aiController.getAvailableVoices);

// Translation
router.post('/translate', authenticateToken, requireRole('super_admin', 'admin'), validators.aiTranslate, aiController.translate);
router.get('/languages', authenticateToken, aiController.getSupportedLanguages);

// Voice Assistant
router.post('/voice-command', authenticateToken, requireRole('super_admin', 'admin'), aiController.processVoiceCommand);

// Broadcast Summary
router.post('/broadcast-summary', authenticateToken, requireRole('super_admin', 'admin'), aiController.generateBroadcastSummary);

// Live Captions
router.post('/captions', authenticateToken, requireRole('super_admin', 'admin'), aiController.sendCaption);

// AI Logs
router.get('/logs', authenticateToken, requireRole('super_admin', 'admin'), aiController.getAILogs);

module.exports = router;
