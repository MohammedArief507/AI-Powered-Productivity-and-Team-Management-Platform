import express from 'express';
import { query } from 'express-validator';
import { getAnalytics } from '../controllers/analyticsController.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = express.Router();

// Every route in this file needs a logged-in user
router.use(protect);

const rules = [
  query('today')
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('today must look like 2026-11-29')
    .bail()
    .isISO8601({ strict: true })
    .withMessage('today is not a real date'),
  query('tzOffset').optional().isInt({ min: -840, max: 840 }).withMessage('Invalid time zone offset'),
];

router.get('/', rules, validate, getAnalytics);

export default router;
