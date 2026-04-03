# FinanceOS — Backend

Finance Data Processing and Access Control API built with Node.js, Express, PostgreSQL, and Prisma. Submitted as part of the Zorvyn Backend Developer Intern assignment.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js |
| Framework | Express.js |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT (access + refresh tokens) |
| Validation | Zod |
| API Docs | Swagger UI (`/api/docs`) |
| Rate Limiting | express-rate-limit |
| AI Integration | Groq API (llama3-70b-8192) |
| Security | Helmet, CORS, bcryptjs |
| Logging | Morgan + correlation IDs (x-request-id) |

---

## Project Structure

```
finance-backend/
├── prisma/
│   ├── schema.prisma        # DB schema — User, FinancialRecord, RefreshToken, AuditLog
│   └── seed.js              # Seeds 3 role users + 20 financial records
├── src/
│   ├── config/
│   │   ├── db.js            # Prisma client singleton
│   │   ├── groq.js          # Groq SDK setup
│   │   └── swagger.js       # Swagger spec builder
│   ├── middleware/
│   │   ├── auth.js          # JWT verification, user attachment
│   │   ├── rbac.js          # permit(...roles) factory + forbidden attempt logging
│   │   ├── validate.js      # Zod schema middleware
│   │   ├── rateLimiter.js   # Auth, API, write, dashboard limiters
│   │   └── errorHandler.js  # Global error handler + Prisma error mapping
│   ├── modules/
│   │   ├── auth/            # Login, register, refresh, logout, /me
│   │   ├── users/           # User CRUD, role change, status toggle
│   │   ├── records/         # Financial records CRUD + filtering
│   │   ├── dashboard/       # Summary, trends, AI summary, AI chat
│   │   └── audit/           # Audit log listing (Admin only)
│   ├── utils/
│   │   ├── response.js      # Standardized success/error response helpers
│   │   ├── audit.js         # createAuditLog utility
│   │   ├── pagination.js    # skip/take + pagination metadata
│   │   └── tokens.js        # JWT sign/verify + refresh token hashing
│   └── app.js               # Express app entry point
├── .env.example
└── README.md
```

---

## Local Setup

### Prerequisites

- Node.js 18+
- PostgreSQL running locally
- Groq API key (free at console.groq.com)

### Steps

```bash
# 1. Clone and install
git clone <repo-url>
cd finance-backend
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your values (see Environment Variables below)

# 3. Run migrations
npx prisma migrate dev --name init

# 4. Seed the database
npx prisma db seed

# 5. Start development server
npm run dev
```

Server starts at `http://localhost:3000`

Swagger docs available at `http://localhost:3000/api/docs`

---

## Environment Variables

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/financedb
JWT_SECRET=your_jwt_secret_here
JWT_REFRESH_SECRET=your_refresh_secret_here
GROQ_API_KEY=your_groq_api_key_here
PORT=3000
NODE_ENV=development
```

---

## Seeded Test Accounts

| Role | Email | Password |
|---|---|---|
| Admin | admin@finance.dev | Admin@123 |
| Analyst | analyst@finance.dev | Analyst@123 |
| Viewer | viewer@finance.dev | Viewer@123 |

The seed also creates 20 randomized financial records across categories: Salary, Rent, Food, Transport, Utilities, Freelance, Investment, and Misc — spread across the last 6 months.

---

## Role Permission Matrix

| Action | Viewer | Analyst | Admin |
|---|---|---|---|
| Login / Refresh / Logout | ✓ | ✓ | ✓ |
| View own profile | ✓ | ✓ | ✓ |
| View financial records | ✓ | ✓ | ✓ |
| Filter / search records | ✓ | ✓ | ✓ |
| Create financial records | ✗ | ✓ | ✓ |
| Edit financial records | ✗ | Own only | ✓ |
| Soft delete records | ✗ | ✗ | ✓ |
| View dashboard summaries | ✗ | ✓ | ✓ |
| View trends | ✗ | ✓ | ✓ |
| AI financial summary | ✗ | ✓ | ✓ |
| AI finance chatbot | ✓ | ✓ | ✓ |
| List all users | ✗ | ✗ | ✓ |
| Create user | ✗ | ✗ | ✓ |
| Update user info | ✗ | ✗ | ✓ |
| Change user role | ✗ | ✗ | ✓ |
| Toggle user active status | ✗ | ✗ | ✓ |
| View audit logs | ✗ | ✗ | ✓ |

---

## API Reference

### Auth

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | /api/auth/register | None | Register new user (defaults to VIEWER) |
| POST | /api/auth/login | None | Login, returns access + refresh tokens |
| POST | /api/auth/refresh | None | Rotate refresh token |
| POST | /api/auth/logout | Bearer | Invalidate refresh token |
| GET | /api/auth/me | Bearer | Get current user profile |

### Records

| Method | Path | Auth | Role |
|---|---|---|---|
| GET | /api/records | Bearer | All |
| GET | /api/records/:id | Bearer | All |
| POST | /api/records | Bearer | Analyst, Admin |
| PATCH | /api/records/:id | Bearer | Analyst (own), Admin |
| DELETE | /api/records/:id | Bearer | Admin |

**GET /api/records query params:** `page`, `limit`, `type` (INCOME/EXPENSE), `category`, `search`, `from`, `to`

### Dashboard

| Method | Path | Auth | Role |
|---|---|---|---|
| GET | /api/dashboard/summary | Bearer | Analyst, Admin |
| GET | /api/dashboard/trends | Bearer | Analyst, Admin |
| GET | /api/dashboard/ai-summary | Bearer | Analyst, Admin |
| POST | /api/dashboard/chat | Bearer | All |

**GET /api/dashboard/trends query params:** `period` (monthly / weekly)

### Users

| Method | Path | Auth | Role |
|---|---|---|---|
| GET | /api/users | Bearer | Admin |
| POST | /api/users | Bearer | Admin |
| GET | /api/users/:id | Bearer | Admin |
| PATCH | /api/users/:id | Bearer | Admin |
| PATCH | /api/users/:id/role | Bearer | Admin |
| PATCH | /api/users/:id/status | Bearer | Admin |

### Audit

| Method | Path | Auth | Role |
|---|---|---|---|
| GET | /api/audit-logs | Bearer | Admin |

**GET /api/audit-logs query params:** `page`, `limit`, `action`, `entityType`, `userId`

---

## Standardized Response Format

All responses follow this structure:

```json
// Success
{
  "success": true,
  "message": "...",
  "data": { }
}

// Paginated
{
  "success": true,
  "data": [ ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 45,
    "totalPages": 5
  }
}

// Error
{
  "success": false,
  "error": "...",
  "requestId": "uuid",
  "details": { }
}
```

---

## Features Implemented

### Core Requirements
- User and role management (create, update, role change, status toggle)
- Financial records CRUD with soft delete
- Record filtering by date range, category, type, and full-text search on notes and category
- Dashboard summary APIs — total income, expenses, net balance, category-wise totals, recent activity
- Monthly and weekly trend aggregation using PostgreSQL DATE_TRUNC
- Role-based access control enforced at middleware layer via `permit(...roles)`
- Input validation with Zod on all POST and PATCH endpoints
- Structured error responses with appropriate HTTP status codes
- PostgreSQL persistence with Prisma ORM

### Optional Enhancements
- JWT authentication with access token (15 min) and refresh token (7 days) rotation
- Refresh tokens hashed with SHA-256 before storage — plain tokens never persisted
- Pagination on all list endpoints
- Full-text search on records (notes + category, case-insensitive)
- Soft delete — records are never hard deleted, `isDeleted` flag used throughout
- Rate limiting — auth endpoints (10 req/15 min), general API (100 req/15 min), write endpoints (30 req/15 min), dashboard/AI endpoints (20 req/min)
- Swagger UI documentation at `/api/docs` with full request/response schemas
- Audit trail — every create, update, delete, role change, status change, and forbidden access attempt is logged to `AuditLog` table
- Correlation IDs — every request and response carries `x-request-id` header for tracing
- Groq AI integration — financial health summary and interactive finance chatbot (llama3-70b-8192)
- Production-safe error handling — internal error messages suppressed in production

---

## Assumptions and Tradeoffs

**Role definitions.** Analyst is modeled as an internal finance team member — they can create and edit records but cannot delete (preserves audit trail integrity) and cannot manage users (not their responsibility). Viewer is a read-only observer, suitable for clients or stakeholders.

**Soft delete over hard delete.** Financial records are never permanently removed. This is a deliberate choice — in any real finance system, deletion should be reversible and auditable. The `isDeleted` flag is filtered at the query level so deleted records never appear in normal API responses.

**Owner-based editing for Analyst.** Analysts can only edit records they created. This prevents one analyst from overwriting another's entries. Admins bypass this check and can edit any record.

**Refresh token hashing.** Refresh tokens are hashed with SHA-256 before storage. The raw token is returned to the client but never persisted. If the database is compromised, stolen hashes cannot be replayed.

**Audit logging as fire-and-forget.** Audit log writes are wrapped in try/catch and never block the main request. A failure to write an audit log does not cause the operation to fail.

**Groq for AI features.** Groq's llama3-70b-8192 was chosen for its free tier availability and low latency. The AI summary fetches live dashboard data and passes it as context, so the summary always reflects current state. The chatbot maintains conversation history client-side and enforces a finance-only system prompt server-side.

**PostgreSQL-specific trend query.** The `/api/dashboard/trends` endpoint uses `$queryRaw` with `DATE_TRUNC` which is PostgreSQL-specific. This is an acceptable tradeoff given that PostgreSQL is the fixed database for this project. The query uses constant strings with no user input interpolation, so there is no injection risk.

**Admin self-protection.** An admin cannot deactivate or demote their own account. This prevents accidental lockout.

---

## curl Examples

### Login as Admin
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@finance.dev", "password": "Admin@123"}'
```

### Get all records (with filters)
```bash
curl http://localhost:3000/api/records?type=EXPENSE&category=Transport&page=1&limit=10 \
  -H "Authorization: Bearer <token>"
```

### Create a record (Analyst or Admin)
```bash
curl -X POST http://localhost:3000/api/records \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"amount": 5000, "type": "INCOME", "category": "Salary", "date": "2026-04-01"}'
```

### Get dashboard summary
```bash
curl http://localhost:3000/api/dashboard/summary \
  -H "Authorization: Bearer <token>"
```

### Get audit logs (Admin)
```bash
curl http://localhost:3000/api/audit-logs?page=1&limit=20 \
  -H "Authorization: Bearer <token>"
```

---

## Deployment

**Database:** Railway PostgreSQL — provision a PostgreSQL service, copy the `DATABASE_URL` from Railway's environment variables.

**API:** Vercel — `vercel.json` is included. The app exports `module.exports = app` and starts the server conditionally so it works as both a Vercel serverless function and a standalone Node.js process.

```json
{
  "version": 2,
  "builds": [{ "src": "src/app.js", "use": "@vercel/node" }],
  "routes": [{ "src": "/(.*)", "dest": "src/app.js" }]
}
```

Set all `.env` variables in Vercel's environment variable settings before deploying.
