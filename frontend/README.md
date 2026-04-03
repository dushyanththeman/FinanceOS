# FinanceOS — Frontend

React dashboard frontend for the FinanceOS finance data processing system. Built with Vite, React Router, Axios, and Recharts. Connects to the FinanceOS backend API.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 18 (Vite) |
| Routing | React Router v6 |
| HTTP Client | Axios (with JWT interceptor + auto-refresh) |
| Charts | Recharts |
| Styling | CSS variables + Space Grotesk / Space Mono fonts |
| State | React Context (AuthContext, ToastContext) |

---

## Project Structure

```
finance-frontend/
├── src/
│   ├── api/
│   │   └── axios.js           # Axios instance, interceptors, named API functions
│   ├── context/
│   │   ├── AuthContext.jsx    # Global user + token state
│   │   └── ToastContext.jsx   # Toast notification system
│   ├── hooks/
│   │   └── useAuth.js         # Consume AuthContext
│   ├── pages/
│   │   ├── Login.jsx          # Role-tab login with prefilled credentials
│   │   ├── Dashboard.jsx      # Summary cards, AI summary, charts, category breakdown
│   │   ├── Records.jsx        # Records table with filters, pagination, CRUD
│   │   ├── Users.jsx          # User management (Admin only)
│   │   └── Profile.jsx        # Current user info + permissions checklist
│   ├── components/
│   │   ├── Sidebar.jsx        # Role-aware navigation
│   │   ├── Topbar.jsx         # Page title + user chip
│   │   ├── StatCard.jsx       # Summary number cards
│   │   ├── RecordModal.jsx    # Create / edit record modal
│   │   ├── UserModal.jsx      # Create user modal
│   │   ├── ConfirmModal.jsx   # Destructive action confirmation
│   │   ├── Pagination.jsx     # Page controls
│   │   ├── RoleBadge.jsx      # Colored role pill
│   │   ├── Toast.jsx          # Toast notification renderer
│   │   ├── ChatBot.jsx        # Floating AI finance chatbot
│   │   └── ProtectedRoute.jsx # Route guard by role
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css              # Design system tokens + global styles
├── .env
└── README.md
```

---

## Local Setup

### Prerequisites

- Node.js 18+
- FinanceOS backend running at `http://localhost:3000`

### Steps

```bash
# 1. Clone and install
git clone <repo-url>
cd finance-frontend
npm install

# 2. Configure environment
echo "VITE_API_URL=http://localhost:3000/api" > .env

# 3. Start dev server
npm run dev
```

App runs at `http://localhost:5173`

Make sure the backend is running at `http://localhost:3000` before opening the frontend.

---

## Environment Variables

```env
VITE_API_URL=http://localhost:3000/api
```

---

## Test Accounts

| Role | Email | Password |
|---|---|---|
| Admin | admin@finance.dev | Admin@123 |
| Analyst | analyst@finance.dev | Analyst@123 |
| Viewer | viewer@finance.dev | Viewer@123 |

The login page has three role tabs (Admin / Analyst / Viewer) that prefill credentials automatically. This is an evaluation build — the tabs exist to make it easy to switch between roles and test access control behavior.

---

## Pages and Access

### Login (`/`)

Three role tabs pre-fill credentials for each role. Includes an evaluation notice explaining the purpose of the role tabs. On successful login, redirects to `/dashboard` (Analyst/Admin) or `/records` (Viewer).

### Dashboard (`/dashboard`)

Accessible by Analyst and Admin. Viewer is redirected to Records with an access message.

Shows:
- 4 stat cards — Total Income, Total Expenses, Net Balance, Total Records
- AI financial summary card with Regenerate button (calls Groq via backend)
- Monthly income vs expense bar chart (Recharts)
- Category breakdown with proportional bars
- Recent 5 records table

### Records (`/records`)

Accessible by all authenticated roles.

Features:
- Search by notes (debounced 400ms)
- Filter by category (separate input, debounced)
- Filter by type (Income / Expense / All)
- Date range filter (from / to)
- Pagination (10 per page)
- Analyst and Admin see a "+ New Record" button
- Edit button visible to Analyst (own records) and Admin (all records)
- Delete button visible to Admin only
- All amounts formatted as Indian rupees (₹X,XX,XXX.XX)
- Dates displayed as "2 Apr 2026" format

### Users (`/users`)

Admin only. Other roles see an access denied message.

Features:
- Search by name or email
- Filter by role and status
- Create user modal (name, email, password, role)
- Inline role change dropdown
- Activate / Deactivate toggle with confirmation
- Admin's own row shows disabled edit/deactivate (self-protection)

### Profile (`/profile`)

All authenticated roles.

Shows current user info, account metadata, and a permissions checklist showing what the current role can and cannot do.

---

## Role-Based UI Behavior

| UI Element | Viewer | Analyst | Admin |
|---|---|---|---|
| Dashboard page | Redirected | Visible | Visible |
| AI Summary card | — | Visible | Visible |
| Users page | Denied | Denied | Visible |
| + New Record button | Hidden | Visible | Visible |
| Edit record button | Hidden | Own records | All records |
| Delete record button | Hidden | Hidden | Visible |
| Chatbot | Visible | Visible | Visible |

Role-restricted buttons are not just disabled — they are not rendered in the DOM at all for unauthorized roles.

---

## Auth Flow

On login, the backend returns an `accessToken` (15 min) and `refreshToken` (7 days). Both are stored in `localStorage`.

The Axios instance attaches `Authorization: Bearer <token>` to every request. On a 401 response, it automatically calls `POST /api/auth/refresh`, stores the new tokens, and retries the original request. If refresh fails, the user is logged out and redirected to the login page.

On logout, `POST /api/auth/logout` is called with the refresh token to invalidate it server-side, then localStorage is cleared.

---

## AI Chatbot

A floating chat button sits fixed at the bottom-right of all authenticated pages. Clicking it opens a chat panel.

The chatbot calls `POST /api/dashboard/chat` with the conversation history. The backend injects the user's live financial summary as context and enforces a finance-only system prompt — off-topic questions are rejected server-side.

The chat panel shows:
- User messages (right-aligned, green background)
- Assistant messages (left-aligned, dark surface)
- Typing indicator while waiting for response
- Opening message on first load (no API call)

---

## Design System

The app uses a terminal-inspired dark theme with high contrast and monospace numbers throughout.

| Token | Value |
|---|---|
| Background | `#09090b` |
| Surface | `#18181b` |
| Border | `#27272a` |
| Primary text | `#ffffff` |
| Muted text | `#a1a1aa` |
| Accent | `#00ff94` (electric green) |
| Income color | `#00ff94` |
| Expense color | `#f87171` |
| Display font | Space Grotesk |
| Number font | Space Mono |

All colors are defined as CSS variables in `index.css`. Role pills use role-specific colors — Admin in green, Analyst in blue, Viewer in purple.

---

## Deployment

The frontend can be deployed to Vercel or Netlify as a static site.

```bash
npm run build
# Deploy the dist/ folder
```

Set `VITE_API_URL` to your deployed backend URL in the hosting platform's environment variables.

If deploying frontend and backend to different domains, ensure the backend `CORS` origin is updated to allow the frontend domain.
