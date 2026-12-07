import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { today } from '../src/dates.js';
import { migrate, pool } from '../src/db.js';

const DATE = '2026-10-15';
let asha;
let ravi;

async function register(name) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email: `${name}@test.com`, password: 'password123' });
  return { Authorization: `Bearer ${res.body.token}` };
}

const add = (user, slot, value, date = DATE) =>
  request(app).post('/api/readings').set(user).send({ date, slot, value });

beforeAll(migrate);
beforeEach(async () => {
  await pool.query('TRUNCATE users, readings RESTART IDENTITY');
  asha = await register('asha');
  ravi = await register('ravi');
});
afterAll(() => pool.end());

describe('auth', () => {
  it('stores a bcrypt hash, never the plain password', async () => {
    const { rows } = await pool.query('SELECT password_hash FROM users');
    expect(rows[0].password_hash).toMatch(/^\$2b\$/);
  });

  it('logs in with the right password only', async () => {
    const login = (password) =>
      request(app).post('/api/auth/login').send({ email: 'ASHA@test.com', password });
    expect((await login('password123')).status).toBe(200);
    expect((await login('wrong-password')).status).toBe(401);
  });

  it('rejects a duplicate email and requests without a token', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'x', email: 'asha@test.com', password: 'password123' });
    expect(res.status).toBe(409);
    expect((await request(app).get('/api/readings')).status).toBe(401);
  });
});

describe('readings', () => {
  it('allows one reading per slot per day', async () => {
    await add(asha, 'after_lunch', 140);
    const res = await add(asha, 'after_lunch', 150);
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('You already have an After lunch reading for this date.');
  });

  it('allows at most 4 readings per day', async () => {
    for (const slot of ['fasting', 'after_breakfast', 'after_lunch', 'after_dinner']) {
      expect((await add(asha, slot, 120)).status).toBe(201);
    }
    const res = await add(asha, 'fasting', 120);
    expect(res.body.error).toBe('You can add only 4 readings per day.');
  });

  it('saves only one of two identical requests sent together', async () => {
    const results = await Promise.all([add(asha, 'fasting', 100), add(asha, 'fasting', 100)]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  it('rejects a future date', async () => {
    const tomorrow = today('Asia/Kolkata', new Date(Date.now() + 24 * 60 * 60 * 1000));
    const res = await add(asha, 'fasting', 100, tomorrow);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Date cannot be in the future.');
  });

  it('edits a reading without clashing with itself', async () => {
    const { body } = await add(asha, 'fasting', 100);
    const res = await request(app)
      .put(`/api/readings/${body.id}`)
      .set(asha)
      .send({ date: DATE, slot: 'fasting', value: 105 });
    expect(res.body).toMatchObject({ value: 105, date: DATE });
  });

  it("hides one user's readings from another", async () => {
    const { body } = await add(asha, 'fasting', 100);
    const url = `/api/readings/${body.id}`;

    expect((await request(app).get('/api/readings').set(ravi)).body.total).toBe(0);
    const edit = await request(app).put(url).set(ravi).send({ date: DATE, slot: 'fasting', value: 200 });
    expect(edit.status).toBe(404);
    expect((await request(app).delete(url).set(ravi)).status).toBe(404);
    expect((await request(app).delete(url).set(asha)).status).toBe(204);
  });

  it('paginates the list', async () => {
    await add(asha, 'fasting', 100);
    await add(asha, 'after_lunch', 130);
    await add(asha, 'after_dinner', 150);
    const res = await request(app).get('/api/readings?page=2&limit=2').set(asha);
    expect(res.body).toMatchObject({ page: 2, total: 3, totalPages: 2 });
    expect(res.body.data).toHaveLength(1);
  });
});

describe('reports', () => {
  const report = (type) => request(app).get(`/api/reports/${type}?date=${DATE}`).set(asha);

  it('uses the correct date range for each report', async () => {
    await add(asha, 'fasting', 90, '2026-09-30');
    await add(asha, 'fasting', 100, '2026-10-01');
    await add(asha, 'fasting', 101, DATE);
    await add(asha, 'after_lunch', 101, DATE);
    await add(asha, 'fasting', 500, '2026-10-16');
    await add(ravi, 'after_dinner', 400, DATE);

    expect((await report('daily')).body).toMatchObject({ count: 2, highest: 101, lowest: 101, average: 101 });
    expect((await report('month-to-date')).body).toMatchObject({ count: 3, lowest: 100, average: 100.7 });
    expect((await report('monthly')).body).toMatchObject({ count: 1, highest: 90, from: '2026-09-01' });
  });

  it('returns an empty report when there are no readings', async () => {
    expect((await report('daily')).body).toMatchObject({ count: 0, average: null, readings: [] });
  });
});
