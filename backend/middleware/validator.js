const { body, param, query, validationResult } = require('express-validator');

function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(e => ({
        field: e.path,
        message: e.msg,
      })),
    });
  }
  next();
}

const validators = {
  login: [
    body('username')
      .trim()
      .notEmpty().withMessage('Username is required')
      .isLength({ min: 3, max: 50 }).withMessage('Username must be 3-50 characters'),
    body('password')
      .notEmpty().withMessage('Password is required')
      .isLength({ min: 6, max: 100 }).withMessage('Password must be at least 6 characters'),
    handleValidationErrors,
  ],

  createUser: [
    body('username')
      .trim()
      .notEmpty().withMessage('Username is required')
      .isLength({ min: 3, max: 50 }).withMessage('Username must be 3-50 characters')
      .matches(/^[a-zA-Z0-9_]+$/).withMessage('Username can only contain letters, numbers, and underscores'),
    body('password')
      .notEmpty().withMessage('Password is required')
      .isLength({ min: 6, max: 100 }).withMessage('Password must be at least 6 characters'),
    body('display_name')
      .trim()
      .notEmpty().withMessage('Display name is required')
      .isLength({ max: 100 }).withMessage('Display name cannot exceed 100 characters'),
    body('role')
      .isIn(['admin', 'classroom']).withMessage('Role must be admin or classroom'),
    handleValidationErrors,
  ],

  createClassroom: [
    body('name')
      .trim()
      .notEmpty().withMessage('Classroom name is required')
      .isLength({ max: 100 }).withMessage('Name cannot exceed 100 characters'),
    body('room_number')
      .trim()
      .notEmpty().withMessage('Room number is required')
      .isLength({ max: 20 }).withMessage('Room number cannot exceed 20 characters'),
    body('building')
      .optional()
      .trim()
      .isLength({ max: 100 }).withMessage('Building cannot exceed 100 characters'),
    body('floor')
      .optional()
      .trim()
      .isLength({ max: 50 }).withMessage('Floor cannot exceed 50 characters'),
    handleValidationErrors,
  ],

  updateClassroom: [
    param('id').isInt({ min: 1 }).withMessage('Valid classroom ID required'),
    body('name')
      .optional()
      .trim()
      .isLength({ max: 100 }).withMessage('Name cannot exceed 100 characters'),
    body('room_number')
      .optional()
      .trim()
      .isLength({ max: 20 }).withMessage('Room number cannot exceed 20 characters'),
    handleValidationErrors,
  ],

  createNotification: [
    body('title')
      .trim()
      .notEmpty().withMessage('Title is required')
      .isLength({ max: 200 }).withMessage('Title cannot exceed 200 characters'),
    body('message')
      .trim()
      .notEmpty().withMessage('Message is required')
      .isLength({ max: 5000 }).withMessage('Message cannot exceed 5000 characters'),
    body('type')
      .optional()
      .isIn(['notice', 'announcement', 'message', 'event']).withMessage('Invalid notification type'),
    body('priority')
      .optional()
      .isIn(['low', 'normal', 'high', 'urgent']).withMessage('Invalid priority level'),
    handleValidationErrors,
  ],

  triggerAlert: [
    body('type')
      .isIn(['fire', 'earthquake', 'lockdown', 'custom']).withMessage('Invalid alert type'),
    body('title')
      .trim()
      .notEmpty().withMessage('Title is required'),
    body('message')
      .optional()
      .trim()
      .isLength({ max: 1000 }).withMessage('Message cannot exceed 1000 characters'),
    handleValidationErrors,
  ],

  createOverlay: [
    body('type')
      .isIn(['text', 'ticker', 'banner']).withMessage('Invalid overlay type'),
    body('content')
      .trim()
      .notEmpty().withMessage('Content is required')
      .isLength({ max: 1000 }).withMessage('Content cannot exceed 1000 characters'),
    handleValidationErrors,
  ],

  startBroadcast: [
    body('title')
      .trim()
      .notEmpty().withMessage('Broadcast title is required')
      .isLength({ max: 200 }).withMessage('Title cannot exceed 200 characters'),
    body('camera_source')
      .optional()
      .trim(),
    body('audio_source')
      .optional()
      .trim(),
    body('resolution')
      .optional()
      .matches(/^\d{3,4}x\d{3,4}$/).withMessage('Resolution must be in WxH format'),
    body('bitrate')
      .optional()
      .matches(/^\d+k$/).withMessage('Bitrate must be in format like 2500k'),
    handleValidationErrors,
  ],

  updateSettings: [
    body('settings')
      .isArray({ min: 1 }).withMessage('Settings must be a non-empty array'),
    body('settings.*.key')
      .trim()
      .notEmpty().withMessage('Setting key is required'),
    body('settings.*.value')
      .exists().withMessage('Setting value is required'),
    handleValidationErrors,
  ],

  idParam: [
    param('id').isInt({ min: 1 }).withMessage('Valid ID required'),
    handleValidationErrors,
  ],

  aiGenerate: [
    body('text')
      .trim()
      .notEmpty().withMessage('Text is required')
      .isLength({ max: 5000 }).withMessage('Text cannot exceed 5000 characters'),
    body('type')
      .optional()
      .isIn(['announcement', 'notice', 'message']).withMessage('Invalid generation type'),
    handleValidationErrors,
  ],

  aiTranslate: [
    body('text')
      .trim()
      .notEmpty().withMessage('Text is required'),
    body('target_language')
      .isIn(['en', 'ur', 'hi', 'ks']).withMessage('Supported languages: en, ur, hi, ks'),
    handleValidationErrors,
  ],
};

module.exports = validators;
