# FinanceOS — Frontend

Single-page React app for the Finance backend API: authentication, dashboard analytics, financial records, and admin user management.

## Stack

- React 18 (Vite)
- React Router v6
- Axios (JWT + refresh interceptor)
- Recharts (dashboard charts)
- Tailwind CSS (utilities) + CSS modules (component styles)

## Setup

```bash
cd finance-frontend
npm install
cp .env.example .env   # default VITE_API_URL=/api uses Vite proxy
```

Start the API on `http://localhost:3000`, then:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

`vite.config.js` proxies `/api` → `http://localhost:3000` so the browser calls same-origin `/api` and avoids CORS during development.

## Production API URL

Set `VITE_API_URL` to your deployed API origin (e.g. `https://your-api.vercel.app/api`) when building for production.

## Test checklist

1. Login with all three seeded roles (tabs on login page).
2. **Viewer:** dashboard redirects to Records with an info message; no create/edit/delete on records; no Users nav.
3. **Analyst:** dashboard and charts; create/edit records; no delete; no Users.
4. **Admin:** full access including soft-delete and Users.

## Project layout

See `src/` — `api/axios.js` (interceptors + `auth`, `records`, `users`, `dashboard` helpers), `context/AuthContext.jsx`, `context/ToastContext.jsx`, pages, and components as specified.
