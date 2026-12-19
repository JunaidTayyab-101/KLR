# KLR Law Publishers — Store + Admin Panel

Dynamic single-brand store for KLR Law Publishers (established 1982, Civil &
Criminal Law Publications), Design 2 "Ivory Minimal Luxury" (ivory / burgundy /
brass). React + Vite frontend, Node.js + Express backend API, Supabase
database/auth/storage, deployed on Vercel as two projects.

## Features

- Storefront: masthead + navbar with categories as separate items opening that
  category's products page directly (mobile shows the categories that fit plus
  "More"), search / filter / sort, book detail, compact equal-height cards,
  dark & light mode, cart, wishlist, Buy Now.
- Accounts: Supabase Auth sign-up/sign-in with persistent login. An account is
  required before an order can be placed.
- Checkout: Cash on Delivery; Online Payment shown disabled/"Coming soon"
  until Admin enables it (server refuses it while disabled). No coupon feature.
- Orders: confirmation with order number, My Orders, order history, tracking
  timeline, cancel with reason, return/refund request on delivered orders.
- Exact stock rule, enforced on the server and in the database RPC: running
  deduction (stock 5, order 3 → 2 left; next order of 3 refused; order of 2 →
  0; stock 0 takes no orders), duplicate cart lines aggregated, per-book
  "unlimited orders" toggle, cancel restores stock exactly once.
- Admin Panel (link only in the store footer): dashboard stats, books and
  categories CRUD with image upload, orders (forward status flow, cancel with
  reason, delivery estimate/message), return/refund approve/reject/mark paid,
  customers, CMS content (announcement, hero, heritage, environment, printing,
  footer, logo, store name), settings (contact details Admin adds, delivery
  charge / free-delivery threshold, COD and online payment on/off, password
  change).
- Demo catalogue: 10 categories / 50 demo books (Demo-tagged in Admin only,
  photos bundled in `client/src/assets/covers/`). Admin can edit or delete
  them and add real books.

## Architecture

```
client/    React + Vite (Vercel project root: client/)
server/    Node.js + Express API (Vercel project root: server/)
supabase/  schema.sql + seed.sql (run once in the Supabase SQL Editor)
```

The backend runs in two modes:

- **Supabase mode** (`SUPABASE_URL` + `SUPABASE_ANON_KEY` set): real database.
  Requests run as the signed-in user (anon/publishable key + their Supabase
  Auth JWT), so Row Level Security always applies. The `service_role` key is
  never used. Stock is enforced by the `place_order` RPC.
- **Demo mode** (no Supabase env): in-memory catalogue/orders/auth with the
  same stock rule, for trying the store locally. Data resets on restart.
  `GET /api/health` reports the mode.

## Setup

### 1. Supabase (separate project for KLR)

1. Create/open the KLR Supabase project.
2. Dashboard → SQL Editor → run `supabase/schema.sql`, then `supabase/seed.sql` for a new project. Apply the files in `supabase/migrations/` in order. For an existing project, apply only the pending migrations.
3. Authentication → Providers → Email: for instant sign-up without an email
   confirmation step, turn **Confirm email** OFF (otherwise customers/Admin
   must confirm by email before first sign-in).
4. Settings → API: copy the **Project URL** and the **anon / publishable
   client key** (`sb_publishable_...` or legacy anon key). Never use or share
   the `service_role` secret.

### 2. Environment variables

Client (`client/.env`, and the client Vercel project):

```
VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key
VITE_API_URL=https://klr-server.vercel.app
```

Server (`server/.env`, and the server Vercel project):

```
SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
SUPABASE_ANON_KEY=your-anon-or-publishable-key
CORS_ORIGIN=https://klr.vercel.app
PORT=4000
```

Real `.env` files are gitignored; only `.env.example` is committed.

### 3. Run locally

```
cd server && npm install && npm start     # API on :4000 (demo mode without env)
cd client && npm install && npm run dev   # store on :5173
cd server && npm test                     # stock-rule tests (demo mode)
```

### 4. First Admin account

Open the store → footer **Admin Panel**. While no Admin exists it shows
"Create Admin Account": enter the Admin email + password. That account becomes
the store Admin (the `claim_first_admin` RPC refuses once an Admin exists).
After that, Admin signs in with that email + password; the server verifies the
admin role on every Admin request. Then add contact details, delivery charge
and real books from the Admin Panel.

### 5. Deploy on Vercel (two projects from this repo)

1. **Server project** (e.g. `klr-server`): Root Directory `server`, framework
   preset Other. Env vars: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `CORS_ORIGIN`
   (the client URL). `server/vercel.json` routes all paths to the Express app.
2. **Client project** (e.g. `klr`): Root Directory `client`, framework preset
   Vite. Env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`,
   `VITE_API_URL` (the server project URL).
3. After the client URL is known, set the server project's `CORS_ORIGIN` to it
   and redeploy the server.
4. Verify: `https://klr-server.vercel.app/api/health` →
   `{"ok":true,"mode":"supabase"}`, then open the store, create the Admin
   account, and place a test order.

## API endpoints

Public: `GET /api/health`, `GET /api/store`, `GET /api/categories`,
`GET /api/books?search=&categoryId=&sort=`, `GET /api/books/:id`
Customer (Bearer JWT): `GET /api/me`, `GET /api/my-orders`, `POST /api/orders`,
`POST /api/orders/:id/cancel`, `POST /api/orders/:id/return`
Admin (Bearer JWT, admin role): `GET /api/admin/data`, `POST /api/admin/books`,
`DELETE /api/admin/books/:id`, `POST /api/admin/categories`,
`DELETE /api/admin/categories/:id`, `POST /api/admin/orders/:id`,
`POST /api/admin/returns/:id`, `POST /api/admin/content`,
`POST /api/admin/settings`, `POST /api/admin/upload-image` (demo mode;
Supabase mode uploads go to the `book-images` Storage bucket from the client)
Demo-mode auth only: `POST /api/auth/register|login|logout`,
`POST /api/admin/setup|login|logout|change-password`
(Supabase mode uses Supabase Auth directly from the client.)

Live: https://klr-three.vercel.app (API: https://klr-server.vercel.app)
