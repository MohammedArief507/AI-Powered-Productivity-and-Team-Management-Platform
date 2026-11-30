import express from 'express';
import { param, query } from 'express-validator';
import { getTeam, getTeamMember } from '../controllers/teamController.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = express.Router();

// Every route in this file needs a logged-in user
router.use(protect);

const listRules = [
  query('projectId').optional().isMongoId().withMessage('Invalid project id'),
  query('search').optional().isString().isLength({ max: 100 }).withMessage('Search is too long'),
];

router.get('/', listRules, validate, getTeam);
router.get('/:userId', param('userId').isMongoId().withMessage('Invalid user id'), validate, getTeamMember);

export default router;
