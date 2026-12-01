import express from 'express';
import { query } from 'express-validator';
import { getCalendar } from '../controllers/calendarController.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = express.Router();

// Every route in this file needs a logged-in user
router.use(protect);

const MAX_DAYS = 62; // a month grid is 42 days; this leaves some room

const dateRule = (rule, label) =>
  rule
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage(`${label} must look like 2026-11-29`)
    .bail()
    .isISO8601({ strict: true })
    .withMessage(`${label} is not a real date`);

const rules = [
  dateRule(query('from').notEmpty().withMessage('from is required').bail(), 'from'),
  dateRule(query('to').notEmpty().withMessage('to is required').bail(), 'to')
    .bail()
    .custom((to, { req }) => {
      const days = (Date.parse(to) - Date.parse(req.query.from)) / 86400000;
      if (Number.isNaN(days) || days < 0) throw new Error('to must not be before from');
      if (days > MAX_DAYS) throw new Error(`The date range can be at most ${MAX_DAYS} days`);
      return true;
    }),
  dateRule(query('today').optional(), 'today'),
];

router.get('/', rules, validate, getCalendar);

export default router;
