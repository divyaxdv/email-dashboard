# BeyondChats – Email Integration Dashboard

A dashboard for BeyondChats' email integration: connect Gmail, sync emails by date range, view threads with formatting and attachments, and reply from the dashboard.

**Stack:** React (Vite) frontend · Laravel backend · Gmail API

---

## Assignment Requirements – Completion Checklist

| Requirement |
|-------------|
| Dashboard with integrations section for connecting Gmail |
| After connect: ask how many days of emails to sync |
| Backend fetches emails from Gmail and stores in DB |
| Chats section showing synced emails |
| Entire email thread with formatting preserved |
| Sender & receiver details |
| Attachments shown and downloadable |
| Reply to any email thread from dashboard |
| Frontend in ReactJS |
| Backend in Laravel  |
| Fully responsive (mobile-first) |

**Optional / Extras:** Search, pagination (Gmail-style “1–50 of N”), date/time on emails, auto-sync after reply.

---

## Local Setup Instructions

### Prerequisites

- **PHP** 8.2+ (with extensions: mbstring, xml, curl, json, openssl)
- **Composer**
- **Node.js** 18+ and **npm**
- **Google Cloud project** with Gmail API enabled and OAuth 2.0 credentials (Web application)

### 1. Backend (Laravel)

```bash
cd backend
cp .env.example .env
php artisan key:generate
```

Edit `backend/.env`:

- **Database:** Default is SQLite. Ensure `DB_CONNECTION=sqlite` and that `database/database.sqlite` exists (create if missing).
- **Sessions:** `SESSION_DRIVER=database` (default).
- **Gmail OAuth** (required):
  - `GOOGLE_CLIENT_ID=` (from Google Cloud Console)
  - `GOOGLE_CLIENT_SECRET=`
  - `GOOGLE_REDIRECT_URI=` (e.g. `http://localhost:8000/auth/google/callback` for local)

Create SQLite DB and run migrations:

```bash
touch database/database.sqlite
php artisan migrate
```

Start the API server:

```bash
php artisan serve
```

Backend runs at **<http://localhost:8000>**.

### 2. Google OAuth (Gmail)

1. In [Google Cloud Console](https://console.cloud.google.com/): create/select a project → enable **Gmail API**.
2. Create **OAuth 2.0 Client ID** (Web application).
3. Add **Authorized redirect URI**: `http://localhost:8000/auth/google/callback` (or your backend URL).
4. Copy Client ID and Client Secret into `backend/.env` as above.

### 3. Frontend (React)

```bash
cd frontend
npm install
```

Ensure the API base URL matches your backend. Default is `http://localhost:8000/api` in `frontend/src/service/api.jsx`.

Start the dev server:

```bash
npm run dev
```

Frontend runs at **<http://localhost:5173>** (or the port Vite shows).

### 4. Using the app

1. Open the frontend URL (e.g. <http://localhost:5173>).
2. Go to **Dashboard** and connect Gmail (you’ll be redirected to Google; after consent, you’ll be sent back with an auth key that the app exchanges for a session).
3. Choose **days to sync** (preset or custom) and click **Sync**.
4. Browse synced emails in the list, open threads, view attachments, and reply (with optional attachments).

---

## Data Flow / Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              FRONTEND (React / Vite)                         │
│  ┌─────────────┐  ┌──────────────┐  ┌─────────────┐  ┌──────────────────┐  │
│  │   Home      │  │  Dashboard   │  │  EmailList   │  │  EmailViewer     │  │
│  │   (landing) │  │  (sync days, │  │  (threads,   │  │  (thread, reply, │  │
│  │             │  │   search,    │  │   pagination)│  │   attachments)   │  │
│  │             │  │   layout)    │  │              │  │                  │  │
│  └──────┬──────┘  └──────┬───────┘  └──────┬───────┘  └────────┬─────────┘  │
│         │                │                 │                    │            │
│         └────────────────┴─────────────────┴────────────────────┘            │
│                                    │                                          │
│                         api.jsx (fetch: /api/*)                               │
└────────────────────────────────────┼──────────────────────────────────────────┘
                                     │ HTTP (JSON, cookies for session)
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              BACKEND (Laravel)                               │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │  Routes (api/*)                                                        │  │
│  │  auth/exchange-key │ sync-emails │ emails │ emails/{id} │ search │    │  │
│  │  reply │ attachments/{msg}/{att}                                        │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│  ┌─────────────────┐  ┌──────────────────┐  ┌─────────────────────────┐  │
│  │ GmailController │  │ EmailController   │  │  Models                   │  │
│  │ (OAuth, exchange│  │ (sync, list,      │  │  Email, Attachment        │  │
│  │  key)           │  │  thread, search,  │  │  (emails table +         │  │
│  │                 │  │  reply, attach)   │  │   attachments)           │  │
│  └────────┬────────┘  └────────┬─────────┘  └──────────────┬──────────────┘  │
│           │                    │                           │                 │
│           │                    │    Gmail API (read/send)  │                 │
│           └────────────────────┼──────────────────────────┘                 │
│                                ▼                           ▼                 │
│                    ┌─────────────────────┐    ┌─────────────────────┐       │
│                    │  Google Gmail API   │    │  SQLite (DB)         │       │
│                    │  (messages, threads,│    │  emails, attachments │       │
│                    │   send, attachments)│    │  sessions, cache     │       │
│                    └─────────────────────┘    └─────────────────────┘       │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Flow in short:**

1. **Auth:** User connects Gmail via OAuth; frontend exchanges key with `GET /api/auth/exchange-key`; backend stores token in session.
2. **Sync:** User picks days and clicks Sync → `POST /api/sync-emails` with `days`; backend uses Gmail `newer_than:Xd`, paginates, syncs threads into DB, then deletes emails older than selected days.
3. **List:** `GET /api/emails?page=&per_page=` returns paginated emails; frontend groups by thread and shows list with pagination (“1–50 of N”).
4. **Thread:** `GET /api/emails/{thread_id}` returns one thread with attachments; viewer shows body (HTML/plain), sender/receiver, dates, and attachment download links.
5. **Reply:** `POST /api/reply` (thread_id, to, subject, body, optional attachments); backend sends via Gmail API; frontend can trigger sync + refresh thread.
6. **Attachments:** Stored as metadata in DB; download via `GET /api/attachments/{message_id}/{attachment_id}` (backend fetches from Gmail on demand).

---

## Demo Video
https://drive.google.com/file/d/1cCEz7kxy4h2VeN7EsqIwyPkQKtLgOcE_/view?usp=sharing