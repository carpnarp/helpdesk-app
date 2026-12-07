# Help Desk — full-stack ticketing app

A working IT help-desk / service-desk ticketing system: sign in, open tickets, triage them across a status board, assign priority, and comment. Built as a **full-stack TypeScript** app — React front end, Express API, SQLite database, JWT auth.

## Stack
| Layer | Tech |
|---|---|
| Front end | **React 18 + TypeScript** (Vite), responsive status board, modal workflows |
| API | **Node + Express + TypeScript**, REST endpoints |
| Database | **SQLite** (`node:sqlite`, no native build) with seeded demo data |
| Auth | **JWT** (bcrypt-hashed passwords), token-protected routes |

## Features
- Register / login with hashed passwords and JWT sessions.
- Ticket board grouped by status (Open → In Progress → Resolved → Closed) with priority tags.
- Create tickets, change status, and add comments.
- Seeded demo accounts and sample tickets so it runs out of the box.

## Run it
**1. API** (port 4000):
```bash
cd server
npm install
npm run dev        # builds + starts the API
```
**2. Front end** (port 5173, proxies /api to the server):
```bash
cd client
npm install
npm run dev
```
Open http://localhost:5173 and sign in with the demo account:
```
agent@demo.io  /  demo1234
```

## API (REST)
| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/register` · `/api/auth/login` | auth → returns JWT |
| GET | `/api/tickets` | list tickets (with creator/assignee) |
| POST | `/api/tickets` | create a ticket |
| GET | `/api/tickets/:id` | ticket + comments |
| PATCH | `/api/tickets/:id` | update status / priority / assignee |
| POST | `/api/tickets/:id/comments` | add a comment |

All ticket routes require a `Bearer` token.

## Project layout
```
helpdesk-app/
  server/   Express + TypeScript API, SQLite schema + seed
  client/   React + TypeScript (Vite) single-page app
```

## Notes
- Server state lives in `server/helpdesk.db` (git-ignored; regenerates on first run).
- Deploy target (next step): API on Render/Railway, front end on Vercel/Netlify with `VITE_API_URL` pointed at the API.
- Screenshots: *to add* — status board + ticket modal.
