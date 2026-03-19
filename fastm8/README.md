# FastM8 — Fasting Tracker

Track your fasting journey and share progress with friends.

## Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18 + Vite |
| Styling | Tailwind CSS + Radix UI |
| Backend / DB | Supabase (PostgreSQL + Auth) |
| Auth | Magic Link (email, no password) |

---

## Getting Started

### 1. Create a Supabase project

Go to [supabase.com](https://supabase.com) and create a new project.

### 2. Run the database schema

In the Supabase **SQL Editor**, open and run:

```
supabase/schema.sql
```

This creates the `users`, `fasts`, `reactions`, and `follows` tables plus RLS policies.

### 3. Configure environment variables

```bash
cp .env.example .env
```

Fill in your values from **Project Settings → API**:

```
VITE_SUPABASE_URL=https://<project-id>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-anon-key>
```

### 4. Enable Magic Link auth

In Supabase Dashboard → **Authentication → Providers**, make sure **Email** is enabled with **Magic Link** (no password).

Set your **Site URL** and **Redirect URLs** under Authentication → URL Configuration.

### 5. Install and run

```bash
npm install
npm run dev
```

---

## Features

### Auth
- Magic Link sign-in (no password)
- Username setup on first login (3–20 chars, alphanumeric + underscores)
- Protected routes — redirect to `/login` if unauthenticated

### Fasting
- Six presets: `16:8`, `18:6`, `20:4`, `OMAD`, `36h`, `72h`
- Live countdown timer with circular progress indicator
- Only one active fast at a time (enforced at DB level via trigger + client-side check)
- Fast history with duration summary

### Social
- Follow / unfollow users
- Activity feed showing fasts from people you follow
- Reactions: 🔥 💪 🙌 on completed fasts
- User profiles with stats (total fasts, hours, followers/following)

---

## Project Structure

```
fastm8/
├── src/
│   ├── components/
│   │   ├── ui/          # Reusable UI primitives (Button, Input, Card, Toast)
│   │   ├── FastTimer.jsx
│   │   ├── FastCard.jsx
│   │   ├── StartFastModal.jsx
│   │   ├── UsernameSetup.jsx
│   │   └── Layout.jsx
│   ├── hooks/
│   │   ├── useAuth.jsx  # Auth context + helpers
│   │   └── useFast.js   # Active fast + fast history
│   ├── lib/
│   │   ├── supabase.js  # Supabase client
│   │   └── utils.js     # formatDuration, PRESETS, REACTIONS, etc.
│   ├── pages/
│   │   ├── LoginPage.jsx
│   │   ├── DashboardPage.jsx
│   │   ├── FeedPage.jsx
│   │   └── ProfilePage.jsx
│   ├── styles/
│   │   └── index.css
│   ├── App.jsx
│   └── main.jsx
├── supabase/
│   └── schema.sql
├── .env.example
├── index.html
├── package.json
├── tailwind.config.js
└── vite.config.js
```
