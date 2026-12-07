import bcrypt from 'bcrypt';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { pool } from '../db.js';
import { HttpError } from '../errors.js';

const SALT_ROUNDS = 10;
const router = Router();

const asText = (value) => (typeof value === 'string' ? value.trim() : '');

function session(user) {
  const token = jwt.sign({ userId: user.id }, config.jwtSecret, { expiresIn: '1d' });
  return { token, user: { id: user.id, name: user.name, email: user.email } };
}

router.post('/register', async (req, res) => {
  const name = asText(req.body?.name);
  const email = asText(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  const fields = {};
  if (!name) fields.name = 'Please enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fields.email = 'Please enter a valid email address.';
  if (password.length < 8) fields.password = 'Password must be at least 8 characters.';
  // bcrypt silently ignores everything after 72 bytes.
  else if (Buffer.byteLength(password) > 72) fields.password = 'Password is too long.';
  if (Object.keys(fields).length > 0) {
    throw new HttpError(400, Object.values(fields)[0], fields);
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
     ON CONFLICT (email) DO NOTHING
     RETURNING id, name, email`,
    [name, email, passwordHash],
  );
  if (rows.length === 0) {
    throw new HttpError(409, 'An account with this email already exists.');
  }
  res.status(201).json(session(rows[0]));
});

router.post('/login', async (req, res) => {
  const email = asText(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  const user = rows[0];
  // Same message for both cases, so nobody can find out which emails exist.
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new HttpError(401, 'Incorrect email or password.');
  }
  res.json(session(user));
});

export default router;
