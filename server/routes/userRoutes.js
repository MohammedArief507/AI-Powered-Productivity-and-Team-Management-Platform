import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { body } from 'express-validator';
import { updateProfile, updatePreferences, changePassword } from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = express.Router();

// Every route in this file needs a logged-in user
router.use(protect);

// Guessing the current password is slowed down: 10 tries per 15 minutes per user
const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.PASSWORD_RATE_LIMIT) || 10,
  keyGenerator: (req) => String(req.user._id),
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) =>
    res.status(429).json({ success: false, message: 'Too many attempts. Please wait a few minutes and try again.' }),
});

const profileRules = [
  body('username')
    .optional()
    .isString()
    .withMessage('Username must be text')
    .bail()
    .trim()
    .isLength({ min: 3, max: 30 })
    .withMessage('Username must be 3 to 30 characters'),
  body('fullName')
    .optional()
    .isString()
    .withMessage('Full name must be text')
    .bail()
    .trim()
    .isLength({ max: 60 })
    .withMessage('Full name must be at most 60 characters'),
  body('bio')
    .optional()
    .isString()
    .withMessage('Bio must be text')
    .bail()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Bio must be at most 200 characters'),
  body('phone')
    .optional()
    .isString()
    .withMessage('Phone must be text')
    .bail()
    .trim()
    // empty, or digits with an optional leading + and spaces, dashes or brackets
    .matches(/^$|^\+?[0-9][0-9\s\-()]{5,18}$/)
    .withMessage('Enter a valid phone number, for example +91 98765 43210'),
];

const preferenceRules = [
  body('theme')
    .optional()
    .isIn(['light', 'dark'])
    .withMessage('Theme must be light or dark'),
  body('dashboardDesign')
    .optional()
    .isIn(['normal', 'modern'])
    .withMessage('Dashboard design must be normal or modern'),
  body().custom((_, { req }) => {
    if (req.body.theme === undefined && req.body.dashboardDesign === undefined) {
      throw new Error('Provide a preference to update');
    }
    return true;
  }),
];

const passwordRules = [
  body('currentPassword').isString().withMessage('Enter your current password').bail().notEmpty().withMessage('Enter your current password'),
  body('newPassword')
    .isString()
    .withMessage('Enter a new password')
    .bail()
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters')
    .isLength({ max: 72 })
    .withMessage('New password must be at most 72 characters'),
];

router.put('/me/profile', profileRules, validate, updateProfile);
router.put('/me/preferences', preferenceRules, validate, updatePreferences);
router.put('/me/password', passwordLimiter, passwordRules, validate, changePassword);

export default router;
