import express from 'express';
import { body, param, query } from 'express-validator';
import {
  getTasks,
  getTask,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
} from '../controllers/taskController.js';
import { protect } from '../middleware/auth.js';
import taskAccess from '../middleware/taskAccess.js';
import validate from '../middleware/validate.js';

const router = express.Router();

// Every route in this file needs a logged-in user
router.use(protect);

const idRule = param('id').isMongoId().withMessage('Invalid task id');
const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

const listRules = [
  query('view').optional().isIn(['all', 'received', 'assigned']).withMessage('Invalid view'),
  query('projectId').optional().isMongoId().withMessage('Invalid project id'),
  query('assignedTo')
    .optional()
    .custom((value) => value === 'unassigned' || OBJECT_ID.test(value))
    .withMessage('Invalid member filter'),
  query('status').optional().isIn(['todo', 'in_progress', 'completed']).withMessage('Invalid status filter'),
  query('priority').optional().isIn(['high', 'medium', 'low']).withMessage('Invalid priority filter'),
  query('sort').optional().isIn(['newest', 'due', 'priority']).withMessage('Invalid sort option'),
  query('search').optional().isString().isLength({ max: 100 }).withMessage('Search is too long'),
];

const descriptionRule = body('description')
  .optional()
  .trim()
  .isLength({ max: 1000 })
  .withMessage('Description must be at most 1000 characters');

const priorityRule = body('priority')
  .optional()
  .isIn(['high', 'medium', 'low'])
  .withMessage('Priority must be high, medium or low');

// Empty text or null means "no date" / "nobody"
const dueDateRule = body('dueDate')
  .optional({ values: 'falsy' })
  .matches(/^\d{4}-\d{2}-\d{2}$/)
  .withMessage('Due date must look like 2026-11-29')
  .bail()
  .isISO8601({ strict: true })
  .withMessage('Due date is not a real date');

const assigneeRule = body('assignedTo')
  .optional({ values: 'falsy' })
  .isMongoId()
  .withMessage('Invalid person');

const createRules = [
  body('projectId').isMongoId().withMessage('Choose a project'),
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ max: 120 })
    .withMessage('Title must be at most 120 characters'),
  descriptionRule,
  priorityRule,
  dueDateRule,
  assigneeRule,
];

const updateRules = [
  idRule,
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Title cannot be empty')
    .isLength({ max: 120 })
    .withMessage('Title must be at most 120 characters'),
  descriptionRule,
  priorityRule,
  dueDateRule,
  assigneeRule,
];

const statusRules = [
  idRule,
  body('status').isIn(['todo', 'in_progress', 'completed']).withMessage('Status must be todo, in_progress or completed'),
];

router.get('/', listRules, validate, getTasks);
router.post('/', createRules, validate, createTask);
router.get('/:id', idRule, validate, taskAccess, getTask);
router.put('/:id', updateRules, validate, taskAccess, updateTask);
router.patch('/:id/status', statusRules, validate, taskAccess, updateTaskStatus);
router.delete('/:id', idRule, validate, taskAccess, deleteTask);

export default router;
