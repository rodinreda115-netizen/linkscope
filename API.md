# LinkScope — API Documentation

**Base URL (production):** `https://linkscope-iota.vercel.app`
**Stack:** Next.js App Router route handlers · Prisma 7 · PostgreSQL (Neon)
**Content type:** every request and response body is JSON, except the redirect route and the HTML error pages it returns.

---

## 1. Conventions

### Authentication
The API authenticates with a session cookie, not a bearer token.

| Item | Value |
| --- | --- |
| Cookie name | `ls_session` |
| Flags | `HttpOnly`, `SameSite=Lax`, `Secure` in production, `Path=/` |
| Lifetime | 30 days |
| What is stored | the raw token lives only in the browser; the database keeps its SHA-256 in `sessions.tokenHash` |

A protected endpoint answers `401 UNAUTHORIZED` when the cookie is missing, unknown, or expired. An expired session row is deleted on the way out.

### Error shape
One shape for the whole API, so a client never has to guess:

```json
{ "error": { "code": "SLUG_TAKEN", "message": "That short code is already in use" } }
```

`code` is stable and safe to branch on. `message` is written for a human. No stack traces and no database text ever leave the server.

### Status codes used
| Code | Meaning here |
| --- | --- |
| 200 | OK |
| 201 | Created |
| 307 | Redirect (`/r/:slug`) |
| 401 | Not signed in |
| 404 | Not found, or not yours |
| 409 | Conflict (email or slug already taken) |
| 410 | Link disabled or expired |
| 422 | Validation failed |
| 429 | Rate limited |
| 500 | Unexpected server error |
| 503 | Database unreachable (`/api/health`) |

### Rate limits
In-memory fixed window, keyed by client IP. Enough for a person, not for a script.

| Endpoint | Limit |
| --- | --- |
| `POST /api/auth/signup` | 5 per IP per 10 minutes |
| `POST /api/auth/login` | 10 per IP per 10 minutes |
| `POST /api/links` | 30 per IP per 10 minutes |

Exceeding a limit returns `429 RATE_LIMITED`.

---

## 2. Authentication

### POST `/api/auth/signup`
Creates an account and signs the caller in immediately (the response also sets the session cookie).

**Body**
```json
{ "name": "Rodina Reda", "email": "rodina@example.com", "password": "at-least-8-chars" }
```

**Validation:** `name` 2–120 characters · `email` valid, lowercased, max 320 · `password` 8–72 characters.

**201**
```json
{ "user": { "id": "clx…", "email": "rodina@example.com", "name": "Rodina Reda", "role": "USER" } }
```

**Errors:** `422 INVALID_INPUT` · `409 EMAIL_TAKEN` (enforced by the unique index on `users.email`, not by a pre-check) · `429 RATE_LIMITED`.

**Side effects:** the password is hashed with bcrypt (cost 12), a session row is created, and a `USER_SIGNUP` row is written to `audit_logs` with a hashed IP.

---

### POST `/api/auth/login`
**Body**
```json
{ "email": "rodina@example.com", "password": "…" }
```

**200**
```json
{ "user": { "id": "clx…", "email": "rodina@example.com", "name": "Rodina Reda", "role": "USER" } }
```

**Errors:** `422 INVALID_INPUT` · `401 INVALID_CREDENTIALS` · `429 RATE_LIMITED`.

A wrong password and an unknown email return the **same** `401 INVALID_CREDENTIALS`. Telling them apart would hand an attacker a list of registered addresses. Both cases are still audited (`USER_LOGIN_FAILED`).

---

### POST `/api/auth/logout`
Deletes the session row for the presented cookie and clears the cookie.

**200** `{ "ok": true }`

Because the row is deleted, the old cookie is dead everywhere at once, not just in this browser.

---

## 3. Health

### GET `/api/health`
Public. Not a liveness stub: it runs `SELECT 1` against PostgreSQL, because the database is the part that actually breaks.

**200**
```json
{ "status": "ok", "db": "up", "latencyMs": 4, "time": "2026-12-18T19:57:36.329Z" }
```

**503**
```json
{ "status": "degraded", "db": "down", "latencyMs": 812 }
```

---

## 4. Links

All link endpoints require a session. Ownership is part of every query, so another user's link is indistinguishable from a link that does not exist (`404`, never `403`).

### GET `/api/links`
Lists the signed-in user's links, newest first, 20 per page.

**Query parameters**
| Name | Type | Default | Notes |
| --- | --- | --- | --- |
| `q` | string | — | case-insensitive match on title, destination URL, slug or domain |
| `page` | integer | `1` | 1-based |

**200**
```json
{
  "links": [
    {
      "id": "clx…",
      "slug": "3MDqjtR",
      "title": null,
      "destinationUrl": "https://gemini.google.com/app",
      "domain": "gemini.google.com",
      "clickCount": 3,
      "isActive": true,
      "health": "UNKNOWN",
      "createdAt": "2026-12-18T18:12:04.000Z"
    }
  ],
  "total": 3,
  "page": 1,
  "pageCount": 1,
  "totalClicks": 1,
  "totalLinks": 3
}
```

Soft-deleted links never appear.

---

### POST `/api/links`
Creates a short link.

**Body**
```json
{ "destinationUrl": "https://example.com/some/long/path", "title": "Optional", "slug": "my-code" }
```
`title` and `slug` are optional. `destinationUrl` is 4–2048 characters.

**201**
```json
{ "link": { "id": "clx…", "slug": "3MDqjtR", "title": null, "destinationUrl": "https://example.com/some/long/path", "clickCount": 0 } }
```

**Behaviour worth knowing**
- **SSRF guard.** Before anything is written, the destination is parsed and checked: only `http`/`https`, no credentials in the URL, no private, loopback or link-local ranges, and the resolved DNS answers are checked too.
- **Custom slug rules.** 3–32 characters from `A-Z a-z 0-9 - _`, and not one of the app's own paths (`api`, `r`, `dashboard`, `admin`, `login`, `register`, `logout`, `health`, `links`, `settings`, `analytics`, `static`, `_next`).
- **Random slugs** are 7 characters from an alphabet with no `0/O/1/l/I`, because a short link gets read out loud. A collision is retried up to 5 times; the unique index is the real guard, not a prior existence check.

**Errors:** `422 BAD_DESTINATION` · `422 BAD_SLUG` · `409 SLUG_TAKEN` · `429 RATE_LIMITED`.

**Side effect:** a `LINK_CREATED` row in `audit_logs`.

---

### PATCH `/api/links/:id`
Updates a link. Send only the fields you want to change; at least one is required.

**Body (all optional)**
```json
{ "title": "New title", "destinationUrl": "https://…", "slug": "new-code", "isActive": false }
```

**200**
```json
{ "link": { "id": "clx…", "slug": "new-code", "title": "New title", "destinationUrl": "https://…", "isActive": false } }
```

Changing `destinationUrl` re-runs the SSRF check and resets `health` to `UNKNOWN`, because the old verdict said nothing about the new destination.

**Errors:** `404 NOT_FOUND` · `422 INVALID_INPUT` · `422 BAD_DESTINATION` · `422 BAD_SLUG` · `409 SLUG_TAKEN`.

**Side effect:** `LINK_UPDATED`, or `LINK_DISABLED` when `isActive` is set to `false`.

---

### DELETE `/api/links/:id`
Soft delete. The row stays (so the click history survives), `deletedAt` is stamped and `isActive` becomes `false`. The short link stops resolving immediately.

**200** `{ "ok": true }`

**Errors:** `404 NOT_FOUND`.

**Side effect:** `LINK_DELETED` in `audit_logs`.

---

## 5. Redirect

### GET `/r/:slug`
Resolves a short link, records the click, and answers `307` with `Location: <destination>`.

- `Cache-Control: no-store` so every visit comes back to the server and gets counted.
- `X-Robots-Tag: noindex`.
- The click is written **before** the redirect leaves, so a click is never lost to a slow response.

**Failure pages** are small HTML pages, not JSON, because a browser is the client:
| Case | Status | Page |
| --- | --- | --- |
| unknown or deleted slug | 404 | "Link not found" |
| `isActive = false` | 410 | "Link disabled" |
| past `expiresAt` | 410 | "Link expired" |

### HEAD `/r/:slug`
Same headers, same status codes, **records nothing**. A check is not a visit.

### What counts as a click
| Rule | Why |
| --- | --- |
| `HEAD` requests are never counted | uptime checks are not readers |
| bot / HTTP-client user agents are stored with `isBot = true` and do not move the counter | crawlers and link scanners inflate numbers |
| the same visitor (hashed IP + user agent) on the same link inside 30 seconds counts once | a refresh is not a new reader |

Visitors are counted as **distinct hashed IPs**, not clicks: one person opening three links is one visitor and three clicks, and a dashboard that mixes those up lies.

---

## 6. Error code reference

| Code | Status | Where |
| --- | --- | --- |
| `INVALID_INPUT` | 422 | auth, links |
| `INVALID_CREDENTIALS` | 401 | login |
| `UNAUTHORIZED` | 401 | links |
| `EMAIL_TAKEN` | 409 | signup |
| `BAD_DESTINATION` | 422 | create / update link |
| `BAD_SLUG` | 422 | create / update link |
| `SLUG_TAKEN` | 409 | create / update link |
| `SLUG_RETRY` | 500 | create link (random slug exhausted its retries) |
| `NOT_FOUND` | 404 | update / delete link |
| `RATE_LIMITED` | 429 | signup, login, create link |
| `INTERNAL` | 500 | signup |

---

## 7. Data model

Twelve Prisma models and seven enums, defined in `prisma/schema.prisma`.

| Model | Purpose |
| --- | --- |
| `User` | account, bcrypt password hash, `role` (`USER` / `ADMIN`) |
| `Session` | hashed session token, user agent, hashed IP, expiry |
| `PasswordResetToken` | single-use reset tokens (table ready, endpoint not built yet) |
| `Collection` | groups of links |
| `Tag` / `LinkTag` | many-to-many tagging |
| `Link` | slug, destination, domain, click counter, `isActive`, `health`, `expiresAt`, `deletedAt` |
| `Note` | per-link notes |
| `Click` | one row per visit: hashed IP, user agent, referrer, `isBot`, source |
| `HealthCheck` | destination checks over time: method, status code, response time |
| `Report` | user reports on a link |
| `AuditLog` | every signup, login, failed login, logout and link mutation, with a hashed IP |

**Enums:** `Role`, `LinkHealth`, `CheckMethod`, `ClickSource`, `ReportReason`, `ReportStatus`, `AuditAction`.

**Indexes that matter:** `clicks (linkId, clickedAt)` for the daily analytics query, `links.slug` unique, `users.email` unique, `sessions.tokenHash` unique.

---

## 8. What is implemented, and what is designed but not wired

Stated plainly so a reviewer does not have to discover it.

**Working end to end**
- Signup, login, logout, session handling, protected routes, `ADMIN` role check on `/admin`
- Link create / list / search / edit / disable / delete, custom and random slugs
- Redirect with click recording, bot filtering and 30-second duplicate suppression
- Dashboard totals, 14-day activity chart, per-link 7-day sparkline, newest links
- SSRF protection, input validation, rate limiting, audit log, health check
- Deployment on Vercel with a real PostgreSQL database

**Schema ready, API and UI not built yet**
- Password reset (`PasswordResetToken` exists, no endpoint)
- Collections, tags, notes
- QR codes
- Page metadata extraction (title, description, preview image)
- Destination health checks and "last checked" (`HealthCheck`, `Link.health` exist)
- Dedicated analytics page (the sidebar shows it as coming soon)
- Admin management screens beyond the role-gated page
- Automated tests

---

*Base URL, cookie name, endpoints, limits, error codes and the click rules above are taken from the code in `src/`, not from the brief.*
