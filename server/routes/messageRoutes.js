import express from 'express';
import { body, param, query } from 'express-validator';
import {
  getConversations,
  getDirectMessages,
  sendDirectMessage,
  getProjectMessages,
  sendProjectMessage,
} from '../controllers/messageController.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = express.Router();

// Every route in this file needs a logged-in user
router.use(protect);

const userIdRule = param('userId').isMongoId().withMessage('Invalid user id');
const projectIdRule = param('projectId').isMongoId().withMessage('Invalid project id');

const historyRules = [
  query('before').optional().isMongoId().withMessage('Invalid message id'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100'),
];

const textRule = body('text')
  .isString()
  .withMessage('Type a message')
  .bail()
  .trim()
  .notEmpty()
  .withMessage('Type a message')
  .isLength({ max: 2000 })
  .withMessage('Message must be at most 2000 characters');

router.get('/conversations', getConversations);

router.get('/direct/:userId', [userIdRule, ...historyRules], validate, getDirectMessages);
router.post('/direct/:userId', [userIdRule, textRule], validate, sendDirectMessage);

router.get('/project/:projectId', [projectIdRule, ...historyRules], validate, getProjectMessages);
router.post('/project/:projectId', [projectIdRule, textRule], validate, sendProjectMessage);

export default router;
