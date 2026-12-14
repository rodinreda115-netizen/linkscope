# LinkScope

Smart link intelligence platform: shorten links, read their metadata, measure real clicks and
monitor destinations. Built with Next.js (App Router), Prisma and PostgreSQL.

**Day 1** produced the research, the architecture and the database schema.
**Day 2** produced this working application: scaffold, database layer, full authentication.

## Requirements

- Node.js **22.12 or newer** (verified on Node 26.13.0)
- A PostgreSQL database. Neon's free tier works: <https://neon.tech>

## Run it locally

```bash
npm install
npx prisma generate
cp .env.example .env      # Windows: copy .env.example .env
# fill DATABASE_URL and DIRECT_URL in .env
npx prisma db push        # creates the tables
npm run dev               # http://localhost:3000
```

## Environment variables

| Variable | Used by | Notes |
| --- | --- | --- |
| `DATABASE_URL` | the app (runtime) | Neon **pooled** host, the one containing `-pooler` |
| `DIRECT_URL` | `prisma db push` / `migrate` / `studio` | Neon **direct** host, without `-pooler` |
| `IP_HASH_SALT` | login/signup audit rows | any long random string |

## What is in here

```
src/
  app/
    layout.tsx              header + shell (reads the session)
    page.tsx                landing page
    login/ register/        auth pages (server) + client form component
    dashboard/              protected page
    admin/                  protected + role check (ADMIN only)
    api/auth/signup|login|logout/route.ts
    api/health/route.ts     health check that touches the database
  components/               auth form, logout button
  lib/
    db.ts                   Prisma client + pg adapter, cached in dev
    password.ts             bcrypt hashing (cost 12)
    session.ts              create / read / destroy sessions
    validators.ts           zod schemas for every input
    rate-limit.ts           in-memory fixed window (per instance)
    audit.ts                audit_logs writer
    api.ts                  one JSON error shape
    request-meta.ts         daily-salted IP hash
  proxy.ts                  route protection before rendering
prisma/schema.prisma        12 models, 7 enums
prisma.config.ts            Prisma 7 connection config (the CLI reads this)
docs/DAY2-WALKTHROUGH.md    Arabic walkthrough: what each part does and why
```

## Authentication, in one paragraph

Signup hashes the password with bcrypt (cost 12) and stores a session row whose `tokenHash` is the
SHA-256 of a random 32-byte token. The raw token goes into an `httpOnly` cookie. Every protected page
reads the cookie, hashes it, and looks the session up; logging out deletes that row. `proxy.ts`
blocks unauthenticated requests before the page renders, and each protected page checks the session
again against the database.

## Deploy to Vercel

1. Push the repo to GitHub.
2. Import it in Vercel.
3. Add `DATABASE_URL`, `DIRECT_URL` and `IP_HASH_SALT` in Project → Settings → Environment Variables.
4. Deploy. The build runs `prisma generate && next build`.
5. Run `npx prisma db push` once against the Neon database (from your machine, with the same `.env`).
