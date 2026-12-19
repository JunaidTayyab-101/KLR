# KLR Law Publishers Store

A dynamic, single-brand online bookstore for **KLR Law Publishers** (established
1982) — civil & criminal law publications, law reports & journals, judicial
examination preparation, textbooks, eBooks, bare acts and reference books.

Design: Ivory Minimal Luxury — ivory paper, burgundy and brass, Cormorant
Garamond / Libre Baskerville / Libre Franklin type, sharp corners, light and
dark mode. Fully responsive (phone, tablet, desktop). On mobile the navbar
shows only the categories that fit in one line plus **More**; tapping More
reveals the rest. Clicking any category opens that category's products page
directly.

## Features

### Storefront
- Homepage: tight masthead under the navbar, hero, publisher facts strip,
  featured/latest books, shop-by-category index, heritage, environment,
  collection and in-house printing sections
- Catalogue with search, category filter, availability and price filters,
  sorting (newest, price, title)
- Book detail page: medium cover image, price/compare-at price, stock state,
  quantity picker capped by stock, Add to Cart, Buy Now, Wishlist
- Cart and checkout with order summary
- Customer accounts: register, sign in (persistent session), sign out
- Checkout requires an account before an order can be submitted
- Cash on Delivery; Online Payment shows disabled/"Coming soon" until Admin
  enables it in Settings (never selectable while not real)
- No coupon feature anywhere
- My Orders with order tracking timeline, cancel order (New/Processing, with
  reason), return/refund requests for delivered orders
- Wishlist
- Exact stock rule, enforced on the server with running deduction:
  stock 5, order 3 → 2 left; a further order of 3 is refused; order of 2 → 0;
  stock 0 takes no orders. A per-book "Unlimited orders" toggle exists only
  where Admin sets it. Cancelling restores stock exactly once.
- Prices in PKR (Rs.)

### Admin Panel / CMS
- Admin link appears only in the footer; Admin has its own shell/sidebar
- First open: create the Admin password, then password sign-in;
  password changeable in Settings
- Dashboard, Books (add/edit/delete, cover upload or image URL, price,
  compare-at price, stock, unlimited toggle, featured/latest, active),
  Categories (add/edit/delete), Orders (New/Processing/Shipped/Delivered/
  Cancelled, status updates, cancel with reason, delivery estimate/message),
  Returns/Refunds (approve/reject/refund paid), Customers
- CMS content editing: announcement, hero, heritage, environment, printing,
  footer, logo and store name — every change reflects on the storefront
  immediately
- Settings: contact details, delivery charge/threshold, payment methods on/off
- Demo data is tagged "Demo" in Admin only; Admin can rename, edit or delete
  demo books/categories and replace them with real ones

### Demo catalogue (seeded once)
On first load of an empty database the store seeds 10 categories and 50 demo
books (5 per category, author "KLR Editorial", varied Rs. prices and stock,
including low-stock and sold-out examples), each with its own book-cover photo
under `client/src/assets/covers/`. Seeding is guarded by a flag in the
settings table, so deleting demo books never reseeds them, and Admin data,
settings and password are never overwritten.

## Tech stack

- React 19 + TypeScript client (`client/`), Tailwind CSS v4
- Typed server actions (`server/src/actions.ts`) — the only client-to-server
  boundary; Drizzle schema in `server/src/schema.ts`
- SQLite database via Drizzle migrations (`drizzle/`)
- Bun package manager / bundler
- Built as a Muse web artifact ("space"): `space.json` describes the artifact,
  and `@hatch/space-sdk` provides the action runtime, database (`ctx.db`) and
  blob storage (`ctx.blobs`) for Admin-uploaded images

## Project structure

```
client/
  index.html            Entry page
  build.mjs             Client bundle script (SDK-owned bundling)
  tsconfig.json
  src/
    App.tsx             Storefront (home, catalogue, book, cart, checkout,
                        account, orders, wishlist)
    Admin.tsx           Admin Panel / CMS
    lib.tsx             Shared components and helpers
    api.ts              Typed RPC client for server actions
    theme.css           Design tokens (light + dark) and base styles
    main.tsx            React entry
    globals.d.ts        Asset module declarations
    assets/             Hero/section photos and 50 demo book covers
server/
  tsconfig.json
  src/
    actions.ts          All server actions + demo seed logic
    schema.ts           Drizzle database schema
drizzle/                SQL migrations (0001–0004) + journal
package.json            Dependencies and scripts
bun.lock                Bun lockfile
bunfig.toml             Bun install configuration
tsconfig.base.json      Shared TypeScript configuration
space.json              Muse web-artifact metadata
```

## Setup and run

This code runs inside the Muse web-artifact runtime, which provides the
server-action host, the SQLite database and blob storage. Inside that runtime:

```bash
bun install
bun run typecheck   # typecheck client + server
bun run build       # build server actions + client bundle
```

Notes for running outside the Muse runtime:

- `package.json` references `@hatch/space-sdk` and `lucide-react` as local
  `file:` tarballs supplied by the Muse runtime. Outside Muse, replace those
  two entries with installable equivalents (for example `lucide-react` from
  npm) and provide your own host for the action runtime, database and blob
  storage, or port `server/src/actions.ts` to your own backend. The client is
  a standard React + Vite-style SPA entry (`client/index.html` →
  `client/src/main.tsx`) and talks to the server only through the typed
  actions in `client/src/api.ts`.
- Apply the SQL files in `drizzle/` in order to create the database tables.
- No environment variables or secrets are required by the source; no database
  file, session, credential or customer/order record is included in this
  repository. Admin and customer passwords are created at runtime and stored
  only as salted hashes in the database.
- First run: open the store, use the Admin link in the footer, and create the
  Admin password. Then add contact details, real books and prices from the
  Admin Panel, and delete or edit the demo catalogue as needed.

## Data and privacy notes

- Only the store name (KLR Law Publishers / KLR Publication) is real. Demo
  book titles, prices and stock are placeholders for Admin to replace.
- Contact details are empty until Admin adds them in Settings
  ("Contact details will be added by Admin").
- The database (`app.db`), uploaded-image blobs, sessions and build output
  are intentionally not part of this repository — see `.gitignore`.
