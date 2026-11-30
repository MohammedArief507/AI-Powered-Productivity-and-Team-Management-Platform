import express from 'express';
import { body, param, query } from 'express-validator';
import {
  getTodos,
  createTodo,
  updateTodo,
  toggleTodo,
  deleteTodo,
} from '../controllers/todoController.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = express.Router();

// Every route in this file needs a logged-in user
router.use(protect);

const idRule = param('id').isMongoId().withMessage('Invalid task id');

const listRules = [
  query('status').optional().isIn(['all', 'pending', 'completed', 'overdue']).withMessage('Invalid status filter'),
  query('priority').optional().isIn(['all', 'high', 'medium', 'low']).withMessage('Invalid priority filter'),
  query('sort').optional().isIn(['newest', 'due', 'priority']).withMessage('Invalid sort option'),
  query('today').optional().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Invalid date'),
];

const dueDateRule = body('dueDate')
  .optional({ values: 'falsy' })
  .matches(/^\d{4}-\d{2}-\d{2}$/)
  .withMessage('Due date must look like 2026-11-29')
  .bail()
  .isISO8601({ strict: true })
  .withMessage('Due date is not a real date');

const descriptionRule = body('description')
  .optional()
  .trim()
  .isLength({ max: 1000 })
  .withMessage('Description must be at most 1000 characters');

const priorityRule = body('priority')
  .optional()
  .isIn(['high', 'medium', 'low'])
  .withMessage('Priority must be high, medium or low');

const createRules = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ max: 120 })
    .withMessage('Title must be at most 120 characters'),
  descriptionRule,
  priorityRule,
  dueDateRule,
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
  body('status').optional().isIn(['pending', 'completed']).withMessage('Status must be pending or completed'),
];

router.get('/', listRules, validate, getTodos);
router.post('/', createRules, validate, createTodo);
router.put('/:id', updateRules, validate, updateTodo);
router.patch('/:id/toggle', idRule, validate, toggleTodo);
router.delete('/:id', idRule, validate, deleteTodo);

export default router;
