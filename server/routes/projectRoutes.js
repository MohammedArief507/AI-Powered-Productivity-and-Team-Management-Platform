import express from 'express';
import { body, param } from 'express-validator';
import {
  getProjects,
  createProject,
  getProject,
  updateProject,
  deleteProject,
  getProjectTasks,
  addMember,
  changeMemberRole,
  removeMember,
} from '../controllers/projectController.js';
import { protect } from '../middleware/auth.js';
import projectAccess from '../middleware/projectAccess.js';
import validate from '../middleware/validate.js';

const router = express.Router();

// Every route in this file needs a logged-in user
router.use(protect);

const idRule = param('id').isMongoId().withMessage('Invalid project id');
const userIdRule = param('userId').isMongoId().withMessage('Invalid user id');

const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

const nameRule = (rule) =>
  rule.trim().isLength({ min: 2, max: 100 }).withMessage('Project name must be 2 to 100 characters');

const descriptionRule = body('description')
  .optional()
  .trim()
  .isLength({ max: 1000 })
  .withMessage('Description must be at most 1000 characters');

// Used for both start and end date
const dateRule = (rule, label) =>
  rule
    .matches(DATE_FORMAT)
    .withMessage(`${label} must look like 2026-11-29`)
    .bail()
    .isISO8601({ strict: true })
    .withMessage(`${label} is not a real date`);

const createRules = [
  nameRule(body('projectName')),
  descriptionRule,
  dateRule(body('startDate').notEmpty().withMessage('Start date is required').bail(), 'Start date'),
  dateRule(body('endDate').notEmpty().withMessage('End date is required').bail(), 'End date'),
];

const updateRules = [
  idRule,
  nameRule(body('projectName').optional()),
  descriptionRule,
  dateRule(body('startDate').optional(), 'Start date'),
  dateRule(body('endDate').optional(), 'End date'),
];

const addMemberRules = [
  idRule,
  body('identifier')
    .isString()
    .withMessage('Enter a User ID or email')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Enter a User ID or email')
    .isLength({ max: 100 })
    .withMessage('That User ID or email is too long'),
  body('role').optional().isIn(['manager', 'member']).withMessage('Role must be manager or member'),
];

const roleRules = [
  idRule,
  userIdRule,
  body('role').isIn(['manager', 'member']).withMessage('Role must be manager or member'),
];

// ----- Projects -----
router.get('/', getProjects);
router.post('/', createRules, validate, createProject);
router.get('/:id', idRule, validate, projectAccess(), getProject);
router.put('/:id', updateRules, validate, projectAccess('owner', 'manager'), updateProject);
router.delete('/:id', idRule, validate, projectAccess('owner'), deleteProject);
router.get('/:id/tasks', idRule, validate, projectAccess(), getProjectTasks);

// ----- Members -----
router.post('/:id/members', addMemberRules, validate, projectAccess('owner', 'manager'), addMember);
router.patch('/:id/members/:userId', roleRules, validate, projectAccess('owner'), changeMemberRole);
router.delete('/:id/members/:userId', [idRule, userIdRule], validate, projectAccess(), removeMember);

export default router;
