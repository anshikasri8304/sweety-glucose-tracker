import { Router } from 'express';
import { isValidDate, reportRange } from '../dates.js';
import { pool } from '../db.js';
import { HttpError } from '../errors.js';
import { requireAuth } from '../middleware/auth.js';
import { SLOTS } from '../slots.js';
import { summarise } from '../stats.js';

const router = Router();
router.use(requireAuth);

// GET /api/reports/daily | month-to-date | monthly ?date=YYYY-MM-DD
router.get('/:type', async (req, res) => {
  const { type } = req.params;
  const { date } = req.query;
  if (!isValidDate(date)) throw new HttpError(400, 'Please enter a valid date.');

  const range = reportRange(type, date);
  if (!range) throw new HttpError(404, 'Unknown report type.');

  const { rows } = await pool.query(
    `SELECT id, reading_date AS date, slot, value FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
     ORDER BY reading_date, array_position($4::text[], slot)`,
    [req.userId, range.from, range.to, Object.keys(SLOTS)],
  );

  res.json({ type, ...range, ...summarise(rows.map((row) => row.value)), readings: rows });
});

export default router;
