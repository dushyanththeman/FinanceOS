# Finance Data Processing and Access Control Backend

## 1. Project overview

Production-oriented REST API for managing financial records with **role-based access control (RBAC)**, **JWT authentication** (short-lived access tokens + rotating refresh tokens), **soft deletes**, **dashboard analytics** (aggregates and PostgreSQL `DATE_TRUNC` trends), and an optional **Groq-powered AI summary** of financial health. The API follows a consistent JSON envelope for success and error responses and ships with **Swagger UI** at `/api/docs`.

## 2. Tech stack

| Layer | Choice |
|--------|--------|
| Runtime | Node.js (≥18) |
| Framework | Express.js |
| Database | PostgreSQL (e.g. Railway) |
| ORM | Prisma |
| Auth | JWT (access 15m, refresh 7d, stored in DB) |
| Validation | Zod |
| API docs | Swagger UI (`swagger-jsdoc`, `swagger-ui-express`) |
| Rate limiting | `express-rate-limit` |
| AI | Groq API (`llama3-70b-8192`) |
| Security / misc | `bcryptjs`, `cors`, `helmet`, `morgan`, `dotenv`, `uuid` |

## 3. Local setup

1. **Clone / enter the project**

   ```bash
   cd finance-backend
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Environment**

   Copy `.env.example` to `.env` and set:

   - `DATABASE_URL` — PostgreSQL connection string (local or Railway).
   - `JWT_SECRET` — secret for signing access tokens.
   - `JWT_REFRESH_SECRET` — separate secret for signing refresh tokens.
   - `GROQ_API_KEY` — optional for `/api/dashboard/ai-summary` (503 if missing or on failure).
   - `PORT` — default `3000`.
   - `NODE_ENV` — `development` or `production`.

4. **Database schema**

   ```bash
   npx prisma migrate dev --name init
   ```

5. **Seed data**

   ```bash
   npx prisma db seed
   ```

6. **Run the API**

   ```bash
   npm run dev
   ```

The server listens on `http://localhost:3000` (or `PORT`). Prisma Client is generated automatically during `migrate dev`; you can also run `npx prisma generate` explicitly.

## 4. Seeded test credentials

| Role    | Email               | Password    |
|---------|---------------------|-------------|
| ADMIN   | admin@finance.dev   | Admin@123   |
| ANALYST | analyst@finance.dev | Analyst@123 |
| VIEWER  | viewer@finance.dev  | Viewer@123  |

The seed also creates **20** non-deleted `FinancialRecord` rows across the listed categories with dates in the **last six months** (only if the table is empty).

## 5. API base URL

| Environment | Base URL |
|-------------|----------|
| Local       | `http://localhost:3000` |
| Deployed    | Set your Vercel project URL, e.g. `https://<your-app>.vercel.app` |

All API routes are prefixed with `/api` unless noted (e.g. `/health`).

## 6. Role permission summary

| Capability | VIEWER | ANALYST | ADMIN |
|------------|--------|---------|-------|
| Login / refresh / logout | ✅ | ✅ | ✅ |
| View own profile (`GET /api/auth/me`) | ✅ | ✅ | ✅ |
| List / view / filter records | ✅ | ✅ | ✅ |
| Create / update records | ❌ | ✅ | ✅ |
| Soft-delete records | ❌ | ❌ | ✅ |
| Dashboard summary / trends / AI summary | ❌ | ✅ | ✅ |
| User admin (list, create, update, role, status) | ❌ | ❌ | ✅ |

## 7. Endpoints

| Method | Path | Auth | Roles |
|--------|------|------|--------|
| POST | `/api/auth/register` | No | Public (creates VIEWER) |
| POST | `/api/auth/login` | No | Public |
| POST | `/api/auth/refresh` | No | Public (valid refresh token) |
| POST | `/api/auth/logout` | Bearer | All active users |
| GET | `/api/auth/me` | Bearer | All active users |
| GET | `/api/users` | Bearer | ADMIN |
| POST | `/api/users` | Bearer | ADMIN |
| GET | `/api/users/:id` | Bearer | ADMIN |
| PATCH | `/api/users/:id` | Bearer | ADMIN |
| PATCH | `/api/users/:id/role` | Bearer | ADMIN (not self) |
| PATCH | `/api/users/:id/status` | Bearer | ADMIN (not self) |
| GET | `/api/records` | Bearer | VIEWER, ANALYST, ADMIN |
| GET | `/api/records/:id` | Bearer | VIEWER, ANALYST, ADMIN |
| POST | `/api/records` | Bearer | ANALYST, ADMIN |
| PATCH | `/api/records/:id` | Bearer | ANALYST, ADMIN |
| DELETE | `/api/records/:id` | Bearer | ADMIN (soft delete) |
| GET | `/api/dashboard/summary` | Bearer | ANALYST, ADMIN |
| GET | `/api/dashboard/trends` | Bearer | ANALYST, ADMIN |
| GET | `/api/dashboard/ai-summary` | Bearer | ANALYST, ADMIN |

**Health check:** `GET /health` — no auth.

## 8. Swagger documentation

Interactive OpenAPI documentation (try-it-out depends on browser CORS and your deployment):

**`GET /api/docs`** — Swagger UI (OpenAPI 3), including tags **Auth**, **Users**, **Records**, **Dashboard**, `bearerAuth` security scheme, and documented status codes (200, 400, 401, 403, 404, 409, 500) where applicable.

## 9. Assumptions and tradeoffs

- **Pagination totals for records:** `GET /api/records` uses **one SQL query** with `COUNT(*) OVER()` so filters, pagination (`LIMIT`/`OFFSET`), and total count come from a single round-trip, as required.
- **Refresh tokens:** Stored as **JWTs** signed with `JWT_REFRESH_SECRET` and persisted in the `RefreshToken` table for revocation and rotation; rotation uses a **Prisma transaction** (delete old row, insert new row).
- **Groq:** The AI route returns **503** with a clear message if `GROQ_API_KEY` is missing or the Groq call fails.
- **Vercel:** The app exports the Express `app` from `src/app.js` and only calls `listen` when run directly (`require.main === module`), matching `vercel.json` serverless builds.
- **Passwords:** Never returned; Prisma `select` omits `password` on all user-shaped responses.

## 10. Deployment notes

- **PostgreSQL on Railway:** Create a Postgres plugin, copy `DATABASE_URL` into Vercel (and local `.env`). Run migrations against that URL from CI or your machine: `npx prisma migrate deploy`.
- **API on Vercel:** Connect the repo, set environment variables (`DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `GROQ_API_KEY`, `NODE_ENV=production`). Use `vercel.json` as provided; Prisma runs at build time if you add a `postinstall` such as `"postinstall": "prisma generate"` (optional but recommended for serverless).

---

For questions about models or business rules, refer to `prisma/schema.prisma` and the role matrix above.
