# Sweety – Blood Glucose Tracker

A small web app where a diabetes patient records up to 4 blood glucose readings a day and views daily and monthly reports.

**Stack:** React (Vite), Node.js + Express, PostgreSQL. Tests use Vitest, Supertest and React Testing Library.

## Features

- Sign up and log in (bcrypt password hashes, JWT sessions). Users see only their own readings.
- Add, view, edit and delete readings, with clear validation messages.
- Daily, month-to-date and previous-month reports: highest, lowest, average and count.
- Bonus: pagination, monthly line chart, Docker Compose, frontend form tests.

## Install

You need Node.js 22.22.2 or newer (or 24.15+) and PostgreSQL 14 or newer (or Docker).

```bash
cd server && npm install
cd ../client && npm install
cd ..
cp .env.example .env      # then set JWT_SECRET
```

## Set up the database

**Option A: Docker**

```bash
docker compose up -d db   # creates the "sweety" and "sweety_test" databases
```

**Option B: your own PostgreSQL**

```bash
psql -U postgres -c "CREATE ROLE sweety LOGIN PASSWORD 'sweety';"
psql -U postgres -c "CREATE DATABASE sweety OWNER sweety;"
psql -U postgres -c "CREATE DATABASE sweety_test OWNER sweety;"
```

Then create the tables and the demo data:

```bash
cd server
npm run migrate
npm run seed
```

Demo login: `demo@sweety.app` / `Demo@1234`. The seed adds readings for last month and this month, and leaves two slots free today so you can try adding some.

## Run

In two terminals:

```bash
cd server && npm run dev   # API on http://localhost:4000
cd client && npm run dev   # App on http://localhost:5173
```

Or run everything in Docker (needs `.env` with `JWT_SECRET`):

```bash
docker compose up --build
docker compose exec app npm run seed
# open http://localhost:4000
```

## Test

```bash
cd server && npm test   # unit and API tests (needs the sweety_test database)
cd client && npm test   # reading form tests
```

The API tests empty the tables of `TEST_DATABASE_URL`, and refuse to start if it is the same as `DATABASE_URL`.

## API

All routes except register and login need `Authorization: Bearer <token>`.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/register` | `{ name, email, password }` |
| POST | `/api/auth/login` | `{ email, password }` |
| GET | `/api/readings?page=1&limit=20` | List readings, newest day first |
| POST | `/api/readings` | `{ date, slot, value }` |
| PUT | `/api/readings/:id` | Same body as POST |
| DELETE | `/api/readings/:id` | Delete a reading |
| GET | `/api/reports/daily?date=YYYY-MM-DD` | Also `month-to-date` and `monthly` |

`slot` is one of `fasting`, `after_breakfast`, `after_lunch`, `after_dinner`. Errors look like `{ "error": "message", "fields": { "value": "message" } }`.

## Project layout

```
server/src
  routes/        auth, readings, reports
  middleware/    token check
  validation.js  rules for a single reading
  dates.js       "today" and report date ranges
  stats.js       highest, lowest, average, count
  schema.sql     tables and constraints
client/src
  pages/         login, readings, reports
  components/    reading form, table, chart
```

## Screenshots

| Log in | Readings |
|---|---|
| ![Log in](screenshots/1-login.png) | ![Readings](screenshots/2-readings.png) |
| **Value validation** | **One reading per slot** |
| ![Validation](screenshots/3-validation.png) | ![Duplicate slot](screenshots/4-duplicate-slot.png) |
| **Daily report** | **Month-to-date** |
| ![Daily](screenshots/5-daily-report.png) | ![Month to date](screenshots/6-month-to-date.png) |
| **Previous month** | **Empty state** |
| ![Previous month](screenshots/7-previous-month.png) | ![Empty](screenshots/8-empty-state.png) |

## Notes

### Assumptions

- The brief says "MERN + PostgreSQL". PostgreSQL replaces MongoDB, so no MongoDB is used.
- "Today" is decided by `APP_TIMEZONE` (default `Asia/Kolkata`) on the server and by the browser's clock in the UI. This suits users in one time zone.
- "Monthly" means the whole calendar month before the selected date, as in the brief's example.
- Passwords need at least 8 characters.
- With 4 slots and one reading per slot, a 5th reading is always also a repeat. A full day therefore shows "You can add only 4 readings per day."

### Design decisions

- The database repeats the key rules (unique user/date/slot, value range), so two simultaneous requests cannot create a duplicate.
- Another user's reading returns 404, not 403, so its existence is not revealed.
- SQL is written by hand with parameterised queries; the app is too small to need an ORM.

### What I would improve with more time

- Keep the login token in an httpOnly cookie instead of `localStorage`, which scripts on the page can read.
- Rate-limit login and registration, and add password reset.
- Use versioned database migrations instead of one `schema.sql`.
- Store each user's time zone.
- Add end-to-end tests and run all tests in CI.
- Remaining bonus tasks: Redis caching, BullMQ reminders and a doctor role.
