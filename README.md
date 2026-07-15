# PostForge

A multi-platform social media post composer & scheduler — MERN stack.

## Structure

```
postforge/
  server/   Node.js + Express + Mongoose API, JWT auth, node-cron scheduler
  client/   React + React Query + Tailwind CSS SPA
```

## Features delivered (by phase)

1. **Data models** — `server/src/models`: `User`, `Post` (embeds platform
   `variants`, references `Media`), `Media`. Compound indexes on
   `{userId, status, createdAt}`, `{status, scheduledDate}`,
   `{userId, scheduledDate}`.
2. **Auth** — JWT-based, bcrypt password hashing, rate-limited auth routes,
   `express-validator` input validation.
3. **Post CRUD** — full REST API including draft autosave
   (`PATCH /posts/:id/autosave`), calendar-range fetch, mocked immediate
   publish, and drag-reschedule endpoint.
4. **Scheduler** — `node-cron` job (`server/src/jobs/scheduler.js`) sweeps
   every minute for `scheduled` posts whose `scheduledDate` has passed,
   atomically claims them (`scheduled` → transient `publishing` →
   `published`/`failed`) to avoid double-publish races.
5. **Analytics** — `GET /api/analytics/overview` runs three aggregation
   pipelines (status counts, posts-per-ISO-week, platform counts via
   `$unwind` on the embedded variants) plus a totals summary.
6. **Composer UI** — `PostComposer.jsx`: master draft + per-platform
   variant editors with live character-limit feedback, debounced
   autosave, schedule/draft/publish actions.
7. **Dashboard & Calendar** — Recharts-based analytics dashboard and a
   custom month-grid calendar with native HTML5 drag-and-drop
   rescheduling (time-of-day preserved).

## Running locally

### Backend
```bash
cd server
cp .env.example .env   # edit JWT_SECRET, MONGO_URI as needed
npm install
npm run dev             # nodemon, http://localhost:4000
```
Requires a running MongoDB instance (local or Atlas) at `MONGO_URI`.

### Frontend
```bash
cd client
npm install
npm run dev              # http://localhost:5173, proxies /api -> :4000
```

### Try it
1. Register a user at `/register`.
2. Create a post in the Composer — toggle platforms, watch character
   limits update live.
3. Save as a draft (autosaves as you type), or schedule it a minute or
   two in the future.
4. Watch the scheduler flip it to `published` on its next sweep
   (`SCHEDULER_CRON`, default every minute).
5. Check the Dashboard for aggregated analytics, and the Calendar to
   drag it to a new day.

## Notes on design decisions

- **Embedding vs. referencing**: platform variants are embedded in `Post`
  because they share the post's lifecycle and are always read/written
  together. `Media` is referenced because assets are reused across posts
  and shouldn't bloat every post read.
- **Autosave** skips full Mongoose validation (`runValidators: false`) so
  users can type past a platform's character limit mid-sentence and see a
  warning in the UI, rather than have the save silently fail.
- **Publishing is mocked** — no real Twitter/LinkedIn/Instagram API calls;
  `publish` and the scheduler just flip status/timestamp fields, which is
  what the spec asked for.
- **Scheduler race safety**: the sweep uses a `findOneAndUpdate` with a
  status guard (`scheduled` → `publishing`) so if you ever run more than
  one server instance, a post can't be published twice.

## What's stubbed / left for production hardening

- Media upload (S3/Cloudinary) — the `Media` model and `mediaIds` wiring
  exist, but there's no file upload endpoint in this deliverable.
- Real platform OAuth + publishing APIs.
- Refresh tokens (currently a single long-lived JWT).
- Tests (unit/integration) and CI config.
