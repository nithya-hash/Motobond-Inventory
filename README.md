# Motobond Industries — Automotive Tape Inventory Management System

A full-stack MERN (MongoDB, Express, React, Node.js) B2B company website and roll-level Inventory Management System built for **Motobond Industries**, a supplier of precision automotive adhesive tapes to Tier 1 and Tier 2 automotive manufacturers.

The application unifies three sections in a single codebase:
1. **Company Website (`/`)** — Public B2B showcase of automotive adhesive tape categories, industries served, roll-converting capabilities, technical SEO metadata, and an enquiry form.
2. **Employee Portal (`/employee`)** — Direct-access operational workspace for viewing stock, receiving tape rolls, cutting exact lengths from individual rolls, and reviewing stock history.
3. **Admin Portal (`/admin`)** — Direct-access management console with KPI dashboard, low-stock alerts, roll adjustments and damage logging, product CRUD, vendor management with purchase history, and customer enquiry triage.

---

## Screenshots

> Add screenshots of the running application before submission:

| View | Placeholder |
|---|---|
| Company Landing Page (`/`) | `docs/screenshots/landing-page.png` *(pending)* |
| Employee Portal — Inventory & Roll Detail (`/employee/inventory`) | `docs/screenshots/employee-inventory.png` *(pending)* |
| Employee Portal — Cut Tape (`/employee/cut-tape`) | `docs/screenshots/employee-cut-tape.png` *(pending)* |
| Admin Portal — Dashboard & Low-Stock Alerts (`/admin/dashboard`) | `docs/screenshots/admin-dashboard.png` *(pending)* |

---

## Features Mapped to the PRD

### A. Company Landing Page (`/` and public routes)
- **Company Overview (`/`)**: B2B introduction, quality approach, and summary cards linking to dedicated subpages.
- **Products & Tape Categories (`/products`)**: Static showcase of 12 automotive adhesive tape categories (Double-Sided Foam, Double-Sided Acrylic, Masking, PET Film, Aluminium Foil, Reflective, PVC Insulation, Cloth Gaffer, Surface Protection Film, Transfer, Kapton Polyimide, and Cloth Harness).
- **Industries Served (`/industries`)**: Tier 1 and Tier 2 automotive suppliers, OEM branding/badging, aftermarket stickering, wiring harness assembly, and interior trim.
- **Capabilities (`/capabilities`)**: Bulk roll supply, custom length cutting, multi-width and thickness availability, roll-level traceability, and multi-vendor sourcing.
- **Contact & Enquiry (`/contact`)**: Company contact details (configurable in `client/src/config/site.js`) and a validated enquiry form (`POST /api/enquiries`) with a hidden honeypot field and per-IP rate limiting.
- **Navigation & Footer**: Responsive header with mobile drawer, active route states, direct links to Employee and Admin portals, and a structured footer with sitemap link.

### B. Employee Portal (`/employee/*`)
Directly accessible without login credentials (per PRD Note 3):
- **Inventory View (`/employee/inventory`)**: Paginated table of active products (`GET /api/products`) with debounced name/SKU search, category/brand dropdowns (`GET /api/products/filters`), stock filter (`all`, `in`, `low`, `out`), available roll count, total available metres, and a click-through modal displaying individual available rolls (`rollId`, vendor, purchase date, original vs. remaining length, and progress bar).
- **Add New Stock (`/employee/add-stock`)**: Multi-line stock receipt form (`POST /api/stock/receive`) with active vendor selection, invoice number, purchase date (cannot be in the future), searchable active product selector, roll count (`1–500`), length per roll, optional price per roll (defaults to `purchasePrice × length`), optional batch number, live order summary, and created roll IDs readout.
- **Tape Cutting / Stock Reduction (`/employee/cut-tape`)**: Select a stocked product (`stock=in`) and an available roll (or enter a `rollId` directly), enter cut length (`>= 0.01 m`), preview live remaining length (`remaining - cut` rounded to 2 decimals), block invalid/over-cut quantities inline, confirm, and submit (`POST /api/rolls/:rollId/cut`).
- **Stock History (`/employee/history`)**: Filterable audit table (`GET /api/transactions`) with tabs (`All`, `Received`, `Consumed`, `Adjustments`, `Damaged`), product/roll search, date range filters, signed quantity (`+` / `-`), `lengthBefore -> lengthAfter`, and timestamps.

### C. Admin Portal (`/admin/*`)
Directly accessible without login credentials (per PRD Note 3); shares the four inventory pages (`portal="admin"`) and adds:
- **Dashboard (`/admin/dashboard`)**: KPI cards for active products, available rolls, total available metres, and total inventory value (`GET /api/dashboard`), a low-stock alert banner and panel with quick `Edit minimum` action, and the latest 10 stock movements. Dashboard roll, metre, and value totals count all `available` rolls—including rolls of deactivated products, since the physical stock still exists.
- **Admin Roll Actions (on `/admin/inventory`)**: Inside the product detail modal, admins can **Adjust length** (`POST /api/rolls/:rollId/adjust` with required reason) and **Mark damaged** (`POST /api/rolls/:rollId/damage` with confirmation dialog and required reason).
- **Product Management (`/admin/products`)**: Full CRUD (`POST /api/products`, `PUT /api/products/:id`, `PATCH /api/products/:id/status`) maintaining name, unique uppercase SKU, category, brand, width (mm), thickness (microns, with mm hint), standard roll length (m), purchase & selling price per metre (warns if selling < purchase), minimum stock level (m), and active/inactive toggle (never deletes products).
- **Vendor Management (`/admin/vendors`, `/admin/vendors/:id`)**: Search, active filter, add/edit/deactivate/reactivate vendors, and a vendor detail page showing purchase history (`GET /api/vendors/:id/purchases`) and products purchased (`GET /api/vendors/:id/products`).
- **Low-Stock Alerts**: Surfaced on the Admin Dashboard alert banner/panel (`minStockLevel` in metres) and via the `?stock=low` filter on Inventory; low-stock alerts cover active products only.
- **Enquiries (`/admin/enquiries`)**: Table of inbound website enquiries with status filter (`all`, `new`, `contacted`, `closed`), search, unread (`new`) count badge in the sidebar, and status transitions (`PATCH /api/enquiries/:id/status`).

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Database** | MongoDB (Mongoose `^8.4.1`) |
| **Backend** | Node.js, Express (`^4.19.2`), Zod (`^4.6.7`), Helmet, CORS, Morgan, Dotenv |
| **Frontend** | React (`^18.3.1`), React Router (`^6.28.0`), React Helmet Async (`^2.0.5`), Lucide React (`^0.460.0`), Vite (`^5.4.11`) |
| **Testing** | Node.js built-in test runner (`node:test`) + native `fetch` |
| **Styling** | Custom CSS design system (`tokens.css`, `base.css`, `components.css`, `public.css`) with `Plus Jakarta Sans` and `Inter` |

---

## Requirements

- **Node.js**: v18.0+ or v20.0+ recommended (verified with `v22.17.0` and `npm 10.9.2`)
- **MongoDB**: MongoDB Atlas (free M0 tier supported), a replica set, or a standalone local MongoDB server (`mongod`). `stockService.js` automatically detects topology on first use: it uses multi-document ACID **transactions** on Atlas / replica sets and falls back to single-document atomic operations with compensating reversals on standalone servers.

---

## Step-by-Step Setup

### 1. Clone the repository
```bash
git clone <repository-url>
cd inventory
```

### 2. Install all dependencies
```bash
npm run install:all
```

### 3. Configure environment variables
Copy the example files and fill in your values:

```bash
# Server
cp server/.env.example server/.env

# Client
cp client/.env.example client/.env
```
*(On Windows PowerShell, use `Copy-Item server\.env.example server\.env` and `Copy-Item client\.env.example client\.env`.)*

Set `MONGODB_URI` in `server/.env` to your MongoDB Atlas connection string or local MongoDB URI (for example `mongodb://127.0.0.1:27017/Motobond`).

### 4. Populate sample data
Choose **either** option below:

- **Option A — Import the committed snapshot from `database/` (fastest, includes 220 products, 8 vendors, ~60 purchases, ~800 rolls, ~2,000+ transactions, and sample enquiries):**
  ```bash
  npm run db:import
  ```
  *(If the target database already has data, run `node server/src/seed/dbImport.js --reset` to drop app collections and re-import.)*

- **Option B — Generate deterministic sample data from scratch:**
  ```bash
  npm run seed
  ```
  *(Use `npm run seed:reset` to drop app collections and reseed from scratch, which automatically runs `seed:verify` at the end.)*

### 5. Start both development servers
Open two terminals at the repository root:

```bash
# Terminal 1 — Express API (http://localhost:5001)
npm run dev:server

# Terminal 2 — Vite React App (http://localhost:5173)
npm run dev:client
```

Vite proxies `/api/*` requests to `http://localhost:5001` automatically when `VITE_API_URL` is empty.

---

## Application URLs

| Section | URL | Notes |
|---|---|---|
| **Company Home** | `http://localhost:5173/` | Public, SEO-indexed |
| **Products** | `http://localhost:5173/products` | 12 automotive tape categories |
| **Industries** | `http://localhost:5173/industries` | Automotive applications |
| **Capabilities** | `http://localhost:5173/capabilities` | Supply & converting |
| **Contact / Quote** | `http://localhost:5173/contact` | Public enquiry form |
| **Employee Portal** | `http://localhost:5173/employee` | Redirects to `/employee/inventory` (`noindex`) |
| **Admin Portal** | `http://localhost:5173/admin` | Redirects to `/admin/dashboard` (`noindex`) |
| **API Health** | `http://localhost:5001/api/health` | JSON health & DB status |

---

## Running Tests & Verification

- **Server integration tests** (runs `node --test tests/inventory.test.js` in `server/`):
  ```bash
  npm test
  ```
  > **Test Database Isolation:** Tests never touch the main database. `inventory.test.js` automatically derives `<dbName>_test` from `MONGODB_URI` (or uses `MONGODB_URI_TEST` if set in `server/.env`), refuses to start if the resolved database name does not end with `_test`, prints the active test database name at startup, and deletes only records created during the test run (`TEST-` SKUs/enquiries, `TEST-VENDOR` vendors, and their linked purchases/rolls/transactions).

- **Database integrity verification**:
  ```bash
  npm run seed:verify
  ```

- **Brand check** (confirms 0 occurrences of the forbidden former name across filenames and source/docs/database files):
  ```bash
  npm run check:brand
  ```

- **Production client build** (Vite build + static SEO post-build):
  ```bash
  npm run build
  ```

---

## Environment Variables

### `server/.env`

| Variable | Required | Default | Description |
|---|---|---|---|
| `MONGODB_URI` | Yes | — | MongoDB connection string including database name (e.g. `.../Motobond`) |
| `MONGODB_URI_TEST` | No | `<dbName>_test` | Optional MongoDB connection string for tests (database name must end with `_test`) |
| `PORT` | No | `5001` | HTTP port for Express server |
| `NODE_ENV` | No | `development` | Set to `production` behind reverse proxies (`trust proxy` = `1`) |
| `CLIENT_ORIGIN` | No | `http://localhost:5173` | Allowed CORS origin(s); supports comma-separated URLs |

### `client/.env`

| Variable | Required | Default | Description |
|---|---|---|---|
| `VITE_API_URL` | No | `""` | Backend base URL in production (leave empty in dev to use Vite `/api` proxy) |
| `VITE_SITE_URL` | No | `http://localhost:5173` | Canonical origin used for `<link rel="canonical">`, Open Graph tags, `sitemap.xml`, and `robots.txt` |
| `VITE_GA_ID` | No | `""` | Optional Google Analytics 4 measurement ID (e.g. `G-XXXXXXXXXX`) |
| `VITE_GSC_VERIFICATION` | No | `""` | Optional Google Search Console HTML meta verification code |

---

## Inventory Business Rules

1. **Per-Roll Identity & Length Tracking**: Every physical roll receives an auto-incremented unique ID (`R-000001`, reserved via an atomic `Counter` `$inc`) and tracks both `originalLength` and `remainingLength` (with `0 <= remainingLength <= originalLength`).
2. **Atomic Cutting (`cutRoll`)**: Cuts execute in a single MongoDB `findOneAndUpdate` aggregation pipeline matching `{ rollId, status: 'available', remainingLength: { $gte: cut } }`, subtracting and rounding to 2 decimals, and flipping `status` to `'depleted'` if `remainingLength === 0`.
3. **No Over-Cut**: Requests with `cut < 0.01 m` (after 2-decimal rounding) return `400`; cuts exceeding `remainingLength` or targeting `depleted`/`damaged` rolls are rejected atomically with `409`.
4. **Full Audit Trail & Atomicity Modes (`runAtomically`)**: Every stock receipt (`receipt`), cut (`cut`), manual length adjustment (`adjustment`), and damage event (`damage`) writes a `Transaction` document with `lengthBefore`, `lengthAfter`, `quantityMetres`, timestamp, and notes. `server/src/services/stockService.js` detects connection capabilities once and caches the result:
   - **Transactions mode** (MongoDB Atlas or replica set): wraps roll/purchase mutations and their `Transaction` ledger writes in `session.withTransaction(...)` so they commit or abort together, with automatic retries on transient write conflicts (roll-ID `Counter` increments stay outside the transaction so receipts never serialise on the counter).
   - **Fallback mode** (standalone `mongod`): executes single-document atomic updates and restores/deletes partial records via compensating reversals if logging the `Transaction` fails.
5. **Damaged Stock Excluded**: Marking a roll as `'damaged'` removes it permanently from available roll counts, available metres, inventory valuation, and future cut/adjust operations; records are never deleted.

---

## API Endpoint Summary

All responses follow `{ success: true, data, meta? }` or `{ success: false, message, errors? }`.

| Group | Method & Path | Purpose |
|---|---|---|
| **Health** | `GET /api/health` | Server uptime & MongoDB connection state |
| **Products** | `GET /api/products` | List products with `search`, `category`, `brand`, `isActive` (`true`/`false`/`all`), `stock` (`low`/`out`/`in`), `page`, `limit` |
| | `GET /api/products/filters` | Distinct active categories and brands |
| | `GET /api/products/:id` | Product summary + its available rolls |
| | `POST /api/products` | Create a product (SKU uppercase, unique) |
| | `PUT /api/products/:id` | Update product fields |
| | `PATCH /api/products/:id/status` | Activate or deactivate product (`{ isActive }`) |
| **Vendors** | `GET /api/vendors` | List vendors (`search`, `isActive`, `page`, `limit`) |
| | `GET /api/vendors/:id` | Get single vendor |
| | `POST /api/vendors` | Create vendor |
| | `PUT /api/vendors/:id` | Update vendor |
| | `PATCH /api/vendors/:id/status` | Activate or deactivate vendor (`{ isActive }`) |
| | `GET /api/vendors/:id/purchases` | Vendor purchase history (newest first) |
| | `GET /api/vendors/:id/products` | Distinct products bought from vendor + totals |
| **Purchases** | `GET /api/purchases` | List purchases (`vendor`, `from`, `to`, `page`, `limit`) |
| **Stock / Rolls** | `POST /api/stock/receive` | Receive batch of rolls (`Purchase` + `Roll[]` + `receipt` `Transaction[]`) |
| | `GET /api/rolls` | List rolls (`product`, `vendor`, `status`, `search`, `page`, `limit`) |
| | `GET /api/rolls/:rollId` | Get roll details and transaction history |
| | `POST /api/rolls/:rollId/cut` | Atomically cut `lengthMetres` from an available roll |
| | `POST /api/rolls/:rollId/adjust` | Adjust roll length (`newLength`, `reason`) |
| | `POST /api/rolls/:rollId/damage` | Mark available roll as damaged (`reason`) |
| **Transactions** | `GET /api/transactions` | List audit transactions (`type`, `product`, `roll`, `vendor`, `from`, `to`, `search`, `page`, `limit`) |
| **Dashboard** | `GET /api/dashboard` | KPIs (`totalProducts`, `totalAvailableRolls`, `totalAvailableMetres`, `totalInventoryValue`), `lowStockProducts`, `recentMovements` |
| **Enquiries** | `POST /api/enquiries` | Public enquiry submission (Zod validation, honeypot check, 5 req / 15 min / IP limit) |
| | `GET /api/enquiries` | List enquiries (`status`, `search`, `page`, `limit`, `meta.newCount`) |
| | `PATCH /api/enquiries/:id/status` | Update enquiry status (`new`, `contacted`, `closed`) |

---

## Project Structure

```text
inventory/
├── package.json                  # Root orchestration scripts (npm --prefix)
├── README.md                     # Setup, architecture, API, and deployment guide
├── AI_USAGE.md                   # Concise AI usage log, mistakes & fixes
├── .gitignore
├── database/                     # Exported EJSON snapshots for db:import / db:export
│   ├── counters.json
│   ├── enquiries.json
│   ├── products.json
│   ├── purchases.json
│   ├── rolls.json
│   ├── transactions.json
│   └── vendors.json
├── docs/
│   ├── PRD.md                    # Product Requirements Document
│   ├── DESIGN_NOTES.md           # Design research & Motobond design tokens
│   └── prompts.md                # Full prompt archive across all phases
├── server/
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   ├── src/
│   │   ├── app.js                # Express setup, CORS, helmet, routes, error handler
│   │   ├── server.js             # Entry point & DB connection
│   │   ├── config/db.js          # Mongoose connection helper
│   │   ├── controllers/          # Route handlers
│   │   ├── middleware/           # errorHandler, validate (Zod), helpers
│   │   ├── models/               # Product, Vendor, Purchase, Roll, Transaction, Counter, Enquiry
│   │   ├── routes/               # Express routers
│   │   ├── seed/                 # seed.js, verify.js, ejson.js, dbExport.js, dbImport.js
│   │   └── services/             # stockService.js (core inventory logic)
│   └── tests/
│       └── inventory.test.js     # Integration test suite (node:test)
└── client/
    ├── .env.example
    ├── .gitignore
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── vercel.json               # SPA rewrite rules for Vercel
    ├── public/                   # _redirects (Netlify), favicon.svg, og-image.png
    ├── scripts/
    │   ├── seo-postbuild.mjs     # Static head tags, sitemap.xml, robots.txt generator
    │   └── check-brand.mjs       # Repo-wide check against forbidden former name
    └── src/
        ├── App.jsx               # Lazy-loaded routes for Public, Employee, Admin
        ├── main.jsx              # Entry point & optional GA4 initialization
        ├── api/                  # Fetch wrapper, useFetch, error mapper, resource APIs
        ├── components/           # BrandMark, Seo, public sections, reusable UI primitives
        ├── config/               # site.js, catalog.js, routesSeo.js
        ├── layouts/              # PublicLayout, PortalLayout
        ├── pages/                # Public pages, shared inventory/, admin/ pages
        ├── styles/               # tokens.css, base.css, components.css, public.css
        └── utils/                # analytics.js, format.js
```

---

## SEO & Analytics Setup

- **Static Meta Injection**: `npm run build` runs `vite build` followed by `client/scripts/seo-postbuild.mjs`, which reads `client/src/config/routesSeo.js` and `client/src/config/site.js` to write pre-rendered `<head>` tags (title, description, canonical, Open Graph, Twitter Card, and Organization JSON-LD on `/`) into `dist/index.html`, `dist/products/index.html`, `dist/industries/index.html`, `dist/capabilities/index.html`, and `dist/contact/index.html`.
- **Sitemap & Robots**: The same script generates `dist/sitemap.xml` (public routes only) and `dist/robots.txt` (disallowing `/admin` and `/employee`, pointing to `Sitemap: <VITE_SITE_URL>/sitemap.xml`).
- **Google Analytics (GA4)**: Set `VITE_GA_ID=G-XXXXXXXXXX` in `client/.env` (or static host build env). Both `client/src/utils/analytics.js` and `seo-postbuild.mjs` load GA4 **only** when `VITE_GA_ID` is non-empty.
- **Google Search Console**: Set `VITE_GSC_VERIFICATION=<token>` in `client/.env` to inject `<meta name="google-site-verification" ... />` on public pages.

---

## Deployment

### Backend on a Node Host (Render, Railway, Fly.io, or VPS)
1. Set root/working directory to `server` (or run `npm --prefix server install` and `npm --prefix server start`).
2. Configure environment variables:
   - `MONGODB_URI`: Your MongoDB Atlas connection string (ensure the database name is included, e.g. `/Motobond`).
   - `PORT`: Provided by host or `5001`.
   - `NODE_ENV=production` (enables `app.set('trust proxy', 1)` so rate limiting uses real client IPs).
   - `CLIENT_ORIGIN`: Your deployed frontend URL (comma-separated if multiple, e.g. `https://motobond.example.com,https://www.motobond.example.com`).
3. Verify `GET https://<your-api-host>/api/health` returns `{ "success": true, "db": "connected" }`.
4. Seed or import data once from a machine with `MONGODB_URI` configured (`npm run db:import` or `npm run seed`).

### Frontend on a Static Host (Vercel, Netlify, or Cloudflare Pages)
1. Set root directory to `client` (or build command `npm --prefix client run build` and publish directory `client/dist`).
2. Configure build-time environment variables:
   - `VITE_API_URL=https://<your-api-host>` (origin only, without a trailing `/api`, since API modules call `/api/...` paths)
   - `VITE_SITE_URL=https://<your-frontend-domain>`
   - Optional: `VITE_GA_ID`, `VITE_GSC_VERIFICATION`
3. SPA fallback routing is already included via `client/public/_redirects` (Netlify/Cloudflare) and `client/vercel.json` (Vercel), both copied into `client/dist/`.

---

## Known Limitations & Assumptions

- **No Authentication by Design**: Per PRD Section 6 Note 3, `/employee` and `/admin` are directly accessible without login or role enforcement for evaluation ease. Add authentication/RBAC before exposing portals on a public network.
- **Prices Are Per Metre**: `Product.purchasePrice` and `Product.sellingPrice` are stored per metre. On stock receipt, `pricePerRoll` defaults to `purchasePrice × lengthPerRoll`, while `Roll.pricePerMetre` is stored to 4 decimal places (`round4`) to preserve valuation accuracy.
- **Minimum Stock Level Is in Metres**: `Product.minStockLevel` represents the minimum total available length in metres across all `status: 'available'` rolls for that product.
- **In-Memory Rate Limiter**: `POST /api/enquiries` uses a per-process in-memory `Map` (5 requests per 15 minutes per IP). Limits reset on server restart and are not shared across multiple server instances.
- **Static Public Product Showcase**: Public website `/products` displays the 12 core tape categories statically (`client/src/config/catalog.js`) rather than querying the internal 220-SKU warehouse catalog.
- **Placeholder Business Contact Info**: Address, phone, email, and social URLs in `client/src/config/site.js` are placeholders to be replaced by the business owner.

---

## Troubleshooting

- **MongoDB Atlas IP Access Blocked (`MongooseServerSelectionError`)**:
  In MongoDB Atlas -> *Network Access*, add your current public IP address (or `0.0.0.0/0` for dynamic cloud hosts) and wait ~1 minute for propagation.
- **Paused Atlas Cluster**:
  Free-tier (`M0`) Atlas clusters pause after inactivity. Log into Atlas and click **Resume** on the cluster before running `dev:server`, `seed`, or `db:import`.
- **Wrong Database Name / Empty Portal After Seeding**:
  Ensure `MONGODB_URI` includes the database name after the host (e.g. `.../Motobond?retryWrites=true&w=majority`). Without a database name in the URI, MongoDB defaults to `test`. Check the `Target database: ...` line printed by `seed` and `db:import`.
- **Port Already in Use (`EADDRINUSE` on `5001` or `5173`)**:
  Stop the existing Node/Vite process, or set a different `PORT` in `server/.env` (and update `client/vite.config.js` proxy target or `VITE_API_URL` accordingly).
