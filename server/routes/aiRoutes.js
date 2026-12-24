import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { body, param } from 'express-validator';
import {
  getStatus,
  getConversation,
  clearConversation,
  chat,
  chatStream,
  confirmAction,
  cancelAction,
} from '../controllers/aiController.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = express.Router();

// Every route in this file needs a logged-in user
router.use(protect);

// Each message can cost AI quota, so each USER may send 20 per minute
// (AI_RATE_LIMIT in .env can change this number, it is optional)
const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: Number(process.env.AI_RATE_LIMIT) || 20,
  keyGenerator: (req) => String(req.user._id),
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) =>
    res.status(429).json({ success: false, message: 'You are sending messages too fast. Please wait a moment.' }),
});

const chatRules = [
  body('message')
    .isString()
    .withMessage('Type a message')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Type a message')
    .isLength({ max: 1000 })
    .withMessage('Message must be at most 1000 characters'),
  body('today')
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('today must look like 2026-11-29')
    .bail()
    .isISO8601({ strict: true })
    .withMessage('today is not a real date'),
  body('tzOffset').optional().isInt({ min: -840, max: 840 }).withMessage('Invalid time zone offset'),
];

const actionRules = [param('actionId').isMongoId().withMessage('Invalid request id')];

router.get('/status', getStatus);
router.get('/conversation', getConversation);
router.delete('/conversation', clearConversation);
router.post('/chat', chatLimiter, chatRules, validate, chat);
router.post('/chat/stream', chatLimiter, chatRules, validate, chatStream);
router.post('/actions/:actionId/confirm', actionRules, validate, confirmAction);
router.post('/actions/:actionId/cancel', actionRules, validate, cancelAction);

export default router;
