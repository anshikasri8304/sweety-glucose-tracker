import { Router } from 'express';
import { config } from '../config.js';
import { today } from '../dates.js';
import { pool } from '../db.js';
import { HttpError } from '../errors.js';
import { requireAuth } from '../middleware/auth.js';
import { SLOTS } from '../slots.js';
import { validateReading } from '../validation.js';

const MAX_PER_DAY = Object.keys(SLOTS).length;
const UNIQUE_VIOLATION = '23505';
const COLUMNS = 'id, reading_date AS date, slot, value';

const router = Router();
router.use(requireAuth);

function parseInput(body) {
  const { data, errors } = validateReading(body, today(config.timeZone));
  if (errors) throw new HttpError(400, Object.values(errors)[0], errors);
  return data;
}

function parseId(raw) {
  // PostgreSQL integers have at most 10 digits; 9 is plenty and cannot overflow.
  if (!/^\d{1,9}$/.test(raw)) throw new HttpError(404, 'Reading not found.');
  return Number(raw);
}

function slotTaken(slot) {
  const article = slot === 'fasting' ? 'a' : 'an';
  return new HttpError(409, `You already have ${article} ${SLOTS[slot]} reading for this date.`);
}

// Checks the per-day rules. excludeId is the reading being edited, if any.
async function checkDayRules(userId, { date, slot }, excludeId = 0) {
  const { rows } = await pool.query(
    'SELECT slot FROM readings WHERE user_id = $1 AND reading_date = $2 AND id <> $3',
    [userId, date, excludeId],
  );
  if (rows.length >= MAX_PER_DAY) {
    throw new HttpError(409, `You can add only ${MAX_PER_DAY} readings per day.`);
  }
  if (rows.some((row) => row.slot === slot)) throw slotTaken(slot);
}

// The unique constraint catches two identical requests racing past the check above.
async function write(sql, params, slot) {
  try {
    return await pool.query(sql, params);
  } catch (err) {
    if (err.code === UNIQUE_VIOLATION) throw slotTaken(slot);
    throw err;
  }
}

router.get('/', async (req, res) => {
  const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), 100000);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);

  const [list, count] = await Promise.all([
    pool.query(
      `SELECT ${COLUMNS} FROM readings WHERE user_id = $1
       ORDER BY reading_date DESC, array_position($2::text[], slot)
       LIMIT $3 OFFSET $4`,
      [req.userId, Object.keys(SLOTS), limit, (page - 1) * limit],
    ),
    pool.query('SELECT COUNT(*)::int AS total FROM readings WHERE user_id = $1', [req.userId]),
  ]);

  const { total } = count.rows[0];
  res.json({ data: list.rows, page, limit, total, totalPages: Math.max(Math.ceil(total / limit), 1) });
});

router.post('/', async (req, res) => {
  const input = parseInput(req.body);
  await checkDayRules(req.userId, input);
  const { rows } = await write(
    `INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)
     RETURNING ${COLUMNS}`,
    [req.userId, input.date, input.slot, input.value],
    input.slot,
  );
  res.status(201).json(rows[0]);
});

router.put('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  const input = parseInput(req.body);

  // Filtering by user_id means another user's reading looks like it does not exist.
  const owned = await pool.query('SELECT 1 FROM readings WHERE id = $1 AND user_id = $2', [id, req.userId]);
  if (owned.rowCount === 0) throw new HttpError(404, 'Reading not found.');

  await checkDayRules(req.userId, input, id);
  const { rows } = await write(
    `UPDATE readings SET reading_date = $1, slot = $2, value = $3, updated_at = now()
     WHERE id = $4 AND user_id = $5 RETURNING ${COLUMNS}`,
    [input.date, input.slot, input.value, id, req.userId],
    input.slot,
  );
  if (rows.length === 0) throw new HttpError(404, 'Reading not found.');
  res.json(rows[0]);
});

router.delete('/:id', async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM readings WHERE id = $1 AND user_id = $2', [
    parseId(req.params.id),
    req.userId,
  ]);
  if (rowCount === 0) throw new HttpError(404, 'Reading not found.');
  res.status(204).end();
});

export default router;
