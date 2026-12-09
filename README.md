# Sweety – Blood Glucose Tracker

A small web app where a diabetes patient records up to 4 blood glucose readings a day and views daily and monthly reports.

**Stack:** React, Node.js + Express, PostgreSQL. Tests use Vitest, Supertest and React Testing Library.

## Features

- Sign up and log in; each user sees only their own readings.
- Add, edit and delete readings, with validation.
- Daily, month-to-date and previous-month reports.
- Bonus: pagination, monthly line chart, form tests and Docker setup.

Screenshots are in the [Screenshots](Screenshots) folder.

## Install
Requires Node.js 22.22.2 or newer and PostgreSQL 14 or newer.

```bash
cd server
npm install
cd ../client
npm install
cd ..
cp .env.example .env
```

Then set `JWT_SECRET` in `.env` to a long random string.

## Set up the database

Run these in pgAdmin or psql, one at a time:

```sql
CREATE ROLE sweety LOGIN PASSWORD 'sweety';
CREATE DATABASE sweety OWNER sweety;
CREATE DATABASE sweety_test OWNER sweety;
```

Create the tables and demo data:

```bash
cd server
npm run migrate
npm run seed
```

Demo login: `demo@sweety.app` / `Demo@1234`

## Run

Server (http://localhost:4000), from the project folder:

```bash
cd server
npm run dev
```

Client (http://localhost:5173), in a second terminal:

```bash
cd client
npm run dev
```

Tests, from the project folder:

```bash
cd server
npm test
cd ../client
npm test
```
## Run with Docker

Needs Docker Desktop, and `JWT_SECRET` set in `.env`.

```bash
docker compose up --build -d
docker compose exec app npm run seed
```

Open http://localhost:4000. Stop with `docker compose down`.

## Notes

### Assumptions

- "MERN + PostgreSQL" means PostgreSQL is used instead of MongoDB.
- "Today" follows `APP_TIMEZONE` (default `Asia/Kolkata`) on the server and the browser's clock in the app.
- "Monthly" means the whole calendar month before the selected date.
- Passwords need at least 8 characters.
- A full day shows "You can add only 4 readings per day" rather than the repeated-slot message.

### What I would improve with more time

- Store the login token in an httpOnly cookie instead of `localStorage`.
- Add rate limiting on login, and add password reset.
- Use versioned database migrations.
- Store each user's time zone.

##History reorganized into feature-based commits from the original development repo:https://github.com/anshikasri8304/glucose_tracker_sweety.git

