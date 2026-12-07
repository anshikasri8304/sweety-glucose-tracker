// Creates a demo user with readings for last month and this month.
// Safe to run again: it only replaces the demo user's data.
import bcrypt from 'bcrypt';
import { config } from './config.js';
import { reportRange, today } from './dates.js';
import { migrate, pool } from './db.js';
import { SLOTS } from './slots.js';

const DEMO = { name: 'Demo Patient', email: 'demo@sweety.app', password: 'Demo@1234' };
const TYPICAL = { fasting: 105, after_breakfast: 150, after_lunch: 160, after_dinner: 155 };

await migrate();
await pool.query('DELETE FROM users WHERE email = $1', [DEMO.email]);
const { rows } = await pool.query(
  'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
  [DEMO.name, DEMO.email, await bcrypt.hash(DEMO.password, 10)],
);

const end = today(config.timeZone);
const date = new Date(`${reportRange('monthly', end).from}T00:00:00Z`);
let count = 0;

for (let day = 0; date.toISOString().slice(0, 10) <= end; day += 1) {
  const readingDate = date.toISOString().slice(0, 10);
  for (const [index, slot] of Object.keys(SLOTS).entries()) {
    // Today keeps two slots free so you can try adding readings.
    if (readingDate === end && index > 1) continue;
    // Skip the odd reading, like a real patient would.
    if (readingDate !== end && (day + index * 3) % 11 === 0) continue;

    // A repeatable "random looking" variation of up to 30 mg/dl either way.
    const value = TYPICAL[slot] + ((day * 37 + index * 17) % 61) - 30;
    await pool.query(
      'INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)',
      [rows[0].id, readingDate, slot, value],
    );
    count += 1;
  }
  date.setUTCDate(date.getUTCDate() + 1);
}

await pool.end();
console.log(`Added ${count} readings. Log in with ${DEMO.email} / ${DEMO.password}`);
