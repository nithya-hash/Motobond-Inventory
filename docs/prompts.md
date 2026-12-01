# Prompt Archive — Motobond Industries Inventory System

This file archives the phase-by-phase prompts submitted during development. For the concise summary of AI tools, workflow, mistakes caught, and verification, see [AI_USAGE.md](../AI_USAGE.md).

---

## Phase 1 – Server scaffold & Mongoose models

**Date:** 2026-11-30  
**Prompt submitted to AI:**

> Read docs/PRD.md fully and follow it. This is a MERN-stack Inventory
> Management System for "Motobond Industries". Never use "the former name"
> anywhere.
>
> Phase 1 only. Do not build APIs or frontend yet.
>
> 1. Create folders: server/ (Express + Mongoose) and client/ (empty for now).
> 2. In server/: package.json, .env.example (MONGODB_URI, PORT=5001),
>    .gitignore (include .env and node_modules), src/config/db.js,
>    src/app.js, src/server.js, using cors, dotenv, helmet, morgan,
>    plus a GET /api/health route.
> 3. Mongoose models in server/src/models/:
>    - Product: name, sku (unique, uppercase), category, brand, width (mm),
>      thickness (microns), standardRollLength (m), purchasePrice,
>      sellingPrice, minStockLevel, isActive (default true).
>      Text index on name + sku; indexes on category, brand, isActive.
>    - Vendor: name, contactPerson, email, phone, address, isActive.
>    - Purchase: vendor (ref), invoiceNumber, purchaseDate,
>      items [{ product (ref), rollCount, lengthPerRoll, pricePerRoll }],
>      totalAmount, notes. Supports vendor-wise purchase history.
>    - Roll: rollId (unique, human-readable e.g. "R-000123", generated via
>      a Counter collection), product (ref), vendor (ref), purchase (ref),
>      originalLength, remainingLength, pricePerMetre
>      (= pricePerRoll / originalLength), status enum
>      [available, depleted, damaged], purchaseDate, batchNo.
>      Validate 0 <= remainingLength <= originalLength.
>      Index on product + status.
>    - Transaction: type enum [receipt, cut, adjustment, damage], product,
>      roll, vendor (optional), quantityMetres, lengthBefore, lengthAfter,
>      notes, createdAt. Indexes on createdAt (desc) and product.
>    - Counter: for auto-incrementing rollId.
> 4. Add clear validation messages on required fields.
> 5. Damaged and depleted rolls are excluded from available stock by
>    status and are never deleted.
>
> When done, tell me how to run it and confirm it connects to MongoDB
> Atlas. Append this prompt to AI_USAGE.md.

**Files generated:**
- `server/package.json`, `server/.env.example`, `server/.gitignore`
- `server/src/config/db.js`, `server/src/app.js`, `server/src/server.js`
- `server/src/models/Counter.js`, `Product.js`, `Vendor.js`, `Purchase.js`, `Roll.js`, `Transaction.js`
- `client/` (empty placeholder)

---

## Phase 2 – Backend APIs and inventory business logic

**Date:** 2026-11-30  
**Prompt submitted to AI:**

> Read docs/PRD.md (Sections 2B, 2C, 3, 4) and follow it. Company is "Motobond Industries". Never use "the former name".
>
> Phase 2 only: backend APIs and inventory business logic. No frontend and no seed script yet. Keep code simple and readable, with short comments on business logic. Lightweight dependencies only (add just `zod`). The machine has 8 GB RAM.
>
> 0. FIRST review the Phase 1 models and fix gaps: Roll must have a `purchase` ref and `pricePerMetre`. Product purchasePrice and sellingPrice are PER METRE. Product.minStockLevel is in METRES (total available length). Do NOT rely on pre-save hooks for cutting (hooks do not run on findOneAndUpdate). Status changes must happen inside the update.
>
> 1. Structure: routes/, controllers/, services/, middleware/. Put ALL stock logic in services/stockService.js (receiveStock, cutRoll, adjustRoll, markDamaged) so it is easy to read and explain.
>
> 2. Conventions: Responses: { success: true, data, meta? } or { success: false, message, errors? }. Central error handler: zod/Mongoose validation -> 400, invalid ObjectId -> 400, not found -> 404, duplicate key (SKU) -> 409, business-rule violation -> 409 with a clear message, else 500. List endpoints accept page and limit (default 20, max 100) and return meta { total, page, pages }. Search uses case-insensitive regex on name and sku with user input ESCAPED. Round all lengths and money to 2 decimals. CORS origin from CLIENT_ORIGIN env. No authentication.
>
> [... full endpoint specifications for products, vendors, purchases, stock/rolls, transactions, dashboard, and integration tests ...]

**Files generated/modified:**
- `server/src/models/Product.js`, `server/src/models/Roll.js`
- `server/src/app.js`, `server/src/middleware/errorHandler.js`, `validate.js`, `helpers.js`
- `server/src/services/stockService.js`
- `server/src/controllers/*`, `server/src/routes/*`, `server/tests/inventory.test.js`

---

## Phase 2.1 – Targeted fixes: stockService & Roll model

**Date:** 2026-11-30  
**Prompt submitted to AI:**

> Read docs/PRD.md Section 3. Targeted fixes in server/src/services/stockService.js and Roll model only. Keep code simple. Company is "Motobond Industries", never "the former name".
>
> 1. adjustRoll: remove read-then-write. Do one findOneAndUpdate with filter { rollId, status: { $ne: "damaged" }, originalLength: { $gte: len } }, new: false, so the returned (old) document gives the true lengthBefore. If no match, a second lookup only picks the error (404 / 409 damaged / 400 out of range). If the Transaction insert fails, restore the old remainingLength and status.
> 2. markDamaged: if the Transaction insert fails, set status back to "available" and return an error.
> 3. cutRoll reversal: add the length back and set status "available" only if the current status is "depleted"; otherwise leave status as is.
> 4. Store pricePerMetre with 4 decimal places (not 2). Round only the final inventory value to 2 decimals in the dashboard.
> 5. receiveStock: build all Roll and receipt Transaction documents in memory (pre-generate ObjectIds) and use insertMany for each. Keep the one-$inc ID reservation and the best-effort cleanup. Make sure Roll's auto-ID hook does not run when rollId is already set.
> 6. Use findOneAndUpdate({ _id: "rollId" }, ...) for the Counter; remove the no-op try/catch around Purchase.create; pass zod/validation errors through as 400, not 500.
> 7. Add tests: adjust with a bad length -> 400; adjust on a damaged roll -> 409; receiving 2 batches gives consecutive roll IDs; pricePerMetre keeps 4 decimals for a 1.234/m tape.

**Files modified:**
- `server/src/services/stockService.js`, `server/src/models/Roll.js`, `server/tests/inventory.test.js`

---

## Phase 3 – Seed data & database export/import

**Date:** 2026-11-30  
**Prompt submitted to AI:**

> Read docs/PRD.md (Sections 2, 3, 4, 5, 6) and follow it. Company is "Motobond Industries". Never use "the former name" anywhere, including sample data. Phase 3 only: seed data and database export. No frontend. Keep code simple and readable. Add no new dependencies (no faker). The machine has 8 GB RAM, so use insertMany in batches. Do NOT rewrite existing services or controllers.
>
> 0. In Roll.js remove the redundant rollSchema.index({ rollId: 1 }) if unique: true already exists on rollId (removes the duplicate-index warning).
> 1. Create server/src/seed/seed.js with npm scripts:
>    - "seed": adds sample data. If the database already has products it must STOP with a clear message unless run with --reset.
>    - "seed:reset": drops and reseeds only this app's collections (products, vendors, purchases, rolls, transactions, counters).
>    Print the database name before changing anything. Use a small seeded pseudo-random function so every run produces the same data.
> 2. Sample data:
>    - Vendors: 8 fictional tape suppliers (realistic contact person, phone, email @example.com, address); 7 active, 1 inactive.
>    - Products: exactly 220 distinct automotive tape products. Categories such as Double-Sided Foam Tape, Double-Sided Acrylic Tape, Masking Tape, PET Film Tape, Aluminium Foil Tape, Reflective Tape, PVC Insulation Tape, Cloth (Gaffer) Tape, Surface Protection Film, Transfer Tape, Kapton (Polyimide) Tape, Cloth Harness Tape. Names built from category + width + thickness (e.g. "Double-Sided Foam Tape 19mm x 1.0mm"). Names and SKUs unique. SKU format MB-<CAT>-<0001>. Brands may be real tape manufacturers. standardRollLength 25/33/50/66/100 m, widths 6-50 mm, thickness in microns, purchasePrice and sellingPrice PER METRE (selling above purchase), minStockLevel in METRES.
>    - Distribution: about 190 products in healthy stock, 15 low-stock (total available metres below minStockLevel), 8 with zero rolls, 7 inactive.
>    - Purchases: about 60 over the last 120 days (today is 2026-11-30), each from one active vendor, 1-6 product lines, unique invoice numbers "INV-2026-0001"..., totalAmount matching the items. Every stocked product bought from 1-3 different vendors.
>    - Rolls: about 800, each linked to product, vendor and purchase, with batchNo, pricePerMetre = pricePerRoll / originalLength ROUNDED TO 4 DECIMALS (same as stockService), rollId in production format (R-000001 ...). Remaining lengths: ~40% untouched, ~45% partly used, ~10% depleted (0 m, status "depleted"), ~5% damaged. Low-stock and zero-roll products must really end up that way after depleted and damaged rolls are excluded.
>    - Transactions: one "receipt" per roll; for each used roll 1-4 "cut" transactions whose lengthBefore/lengthAfter chain exactly, so originalLength minus the sum of cuts = remainingLength. Cuts dated AFTER the receipt. Each damaged roll gets a "damage" transaction; add about 5 "adjustment" transactions with reasons. Spread createdAt across the date range and make sure createdAt is saved as given (Mongoose timestamps can overwrite it, so insert with timestamps disabled or use the raw collection).
>    - After seeding, set the Counter so the next real roll continues after the last seeded roll ID.
> 3. "npm run seed:verify" (also run at the end of seed). Print PASS/FAIL:
>    - products >= 200, SKUs unique
>    - no roll with remainingLength < 0 or > originalLength
>    - for every roll: originalLength - sum(cuts) +/- adjustments = remainingLength
>    - counts of low-stock, zero-roll, inactive products and damaged rolls
>    - no former company name in any collection
>    - dashboard totals (rolls, metres, value) computed with the same aggregation the dashboard endpoint uses
> 4. "db:export" and "db:import" scripts writing/reading one JSON file per collection in a top-level database/ folder, using Mongoose only (no mongodump), keeping ObjectId references and dates intact. db:import refuses to run on a non-empty database unless --reset is passed. Keep exported files small.
> 5. Append this prompt to AI_USAGE.md. When done, show the seed:verify output and the collection counts.

**Files generated/modified:**
- `server/src/seed/seed.js`, `verify.js`, `ejson.js`, `dbExport.js`, `dbImport.js`
- `server/package.json`, `database/*.json`

---

## Phase 4 – Frontend foundation & design system

**Date:** 2026-12-01  
**Prompt submitted to AI:**

> Before building, update docs/DESIGN_NOTES.md section 2 and use the result for the design system:
> 1. Replace #0ABF53 and #001222 with Motobond's own colours (new ink navy; keep cobalt #0052CC as the ONLY brand/CTA colour). Green, amber and red are STATUS colours only (in stock, low stock, damaged), never CTAs.
> 2. All text must meet WCAG AA (4.5:1). Use darker amber/green text shades on light backgrounds, and light backgrounds for badges.
> 3. Fonts: Plus Jakarta Sans (headings) and Inter (body) only, max 2 weights each. Use tabular-nums for numbers. No JetBrains Mono.
> 4. Remove the Landing|Employee|Admin switcher from portals. Portals get only a "Back to website" link. Remove dark-mode tokens.
> 5. "Low-Stock Alerts" is a filter on Inventory plus a dashboard panel, not a separate route.
>
> Then continue with Phase 4. Read docs/PRD.md (Sections 2, 4, 6) and follow it. Company is "Motobond Industries". Never use "the former name". Phase 4 only: frontend foundation. Do NOT change anything in server/. No real feature pages yet. Keep code simple and readable. The machine has 8 GB RAM, so use few lightweight dependencies.
>
> [... Vite + React client/, CSS variables design system, reusable UI components, API layer + useFetch + resource modules, formatting helpers, lazy-loaded routing + PublicLayout + PortalLayout + Employee Inventory proof of integration, SEO base, build & bundle report, client/README.md ...]

**Files generated/modified:**
- `docs/DESIGN_NOTES.md`, `client/package.json`, `client/vite.config.js`, `client/.env.example`, `client/.gitignore`, `client/index.html`, `client/public/favicon.svg`, `client/README.md`
- `client/src/styles/*`, `client/src/components/*`, `client/src/api/*`, `client/src/utils/format.js`, `client/src/layouts/*`, `client/src/pages/*`, `client/src/App.jsx`, `client/src/main.jsx`

---

## Phase 5 – Employee Portal & Shared Inventory Pages

**Date:** 2026-12-01  
**Prompt submitted to AI:**

> Read docs/PRD.md (Section 2B and Section 4) and follow it. Company is
> "Motobond Industries". Never use "the former name". Phase 5 only:
> Employee portal. Do NOT change server/. Use only the existing API and
> the existing UI components, API modules and design tokens. Add no new
> dependencies. Keep code simple and readable. The machine has 8 GB RAM.
>
> 0. Small fix first: the landing page "/" shows the title "Employee
>    Portal | Motobond Industries". Give "/" its own title and meta
>    description through the Seo component, and confirm portals keep
>    noindex and "/" does not have it.
>
> SHARED PAGES: build the four pages in client/src/pages/inventory/ so the
> Admin portal can mount the same components in Phase 6. Wire them into
> /employee/* now (Inventory, Add Stock, Cut Tape, Stock History). Replace
> the Phase 4 placeholder inventory page.
>
> 1. Inventory (GET /api/products, GET /api/products/filters, GET /api/products/:id)
> 2. Add Stock (POST /api/stock/receive)
> 3. Cut Tape (POST /api/rolls/:rollId/cut)
> 4. Stock History (GET /api/transactions)
> 5. General: responsive at 390 px, 768 px and desktop; accessible; Seo titles; formatting helpers.
> 6. Run npm run build and report the sizes. List any assumptions. Append this prompt to AI_USAGE.md.

**Files generated/modified:**
- `client/src/layouts/PublicLayout.jsx`, `client/src/utils/format.js`, `client/src/api/products.js`
- `client/src/components/ui/*`, `client/src/styles/components.css`
- `client/src/pages/inventory/*`, `client/src/App.jsx`
- Follow-up fix in `server/src/controllers/productController.js` (`$facet` pipeline so `stock=low|out|in` filters before pagination) + regression tests in `server/tests/inventory.test.js`.

---

## Phase 6 – Admin Portal

**Date:** 2026-12-01  
**Prompt submitted to AI:**

> Read docs/PRD.md (Section 2C, Section 3 and Section 4) and follow it.
> Company is "Motobond Industries". Never use "the former name". Phase
> 6 only: Admin portal. Do NOT change server/ unless you find a real gap;
> if you do, list the gap and the exact change BEFORE making it. Use only
> the existing API, UI components and design tokens. Add no new
> dependencies (no chart library). Keep code simple and readable. The
> machine has 8 GB RAM.
>
> 0. Before coding, read the server's product, vendor, roll and dashboard
>    controllers and list what each endpoint supports (for example
>    whether GET /api/products can return inactive products). Do not
>    invent endpoints or query values.
>
> 1. Admin routes under /admin/*, separate entry point, no login, noindex,
>    visibly "Admin Portal" header with a "Back to website" link only.
>    Sidebar: Dashboard, Inventory, Add Stock, Cut Tape, Stock History,
>    Products, Vendors. Mount the existing shared pages from
>    client/src/pages/inventory/ with portal="admin" (no copies). Lazy
>    load every route.
> 2. Dashboard (GET /api/dashboard)
> 3. Admin extras on the shared Inventory page (portal="admin" only): Adjust length & Mark damaged
> 4. Products (full CRUD with existing API)
> 5. Vendors (list, add/edit/toggle, vendor detail with purchase history & products purchased)
> 6. General: responsive, accessible, Seo titles, format helpers.
> 7. Run npm run build and report the sizes. List assumptions and any server gap you found. Append this prompt to AI_USAGE.md.

**Files generated/modified:**
- `client/src/utils/format.js`, `client/src/components/ui/ConfirmDialog.jsx`, `client/src/styles/components.css`
- `client/src/pages/inventory/StockHistoryPage.jsx`, `InventoryPage.jsx`
- `client/src/pages/admin/*`, `client/src/App.jsx`
- Server targeted fixes in `stockService.js`, `rollController.js`, `vendorController.js`, `productController.js`, and tests in `server/tests/inventory.test.js`.

---

## Phase 7 – Public Website, Enquiries API & Technical SEO

**Date:** 2026-12-01  
**Prompt submitted to AI:**

> Read docs/PRD.md (Section 2A, Section 4 and Section 6) and docs/DESIGN_NOTES.md and follow them. Company is "Motobond Industries". Never use "the former name" anywhere. Phase 7 only: public website and SEO. Add no new dependencies. Keep code simple and readable. The machine has 8 GB RAM.
>
> 1. Site config: client/src/config/site.js (VITE_SITE_URL, placeholder contact details).
> 2. Routes: "/", "/products", "/industries", "/capabilities", "/contact", plus NotFound with noindex.
> 3. Content for Tier 1 & Tier 2 automotive suppliers: Hero, Company overview, 12 tape categories, Industries, Capabilities, Contact & enquiry form (honeypot), Navbar, Footer.
> 4. Original SVG/CSS visuals, accessible, low JS footprint.
> 5. Enquiries backend (Enquiry model, POST /api/enquiries with Zod, honeypot, 5/15min IP rate limit; GET & PATCH status) + /admin/enquiries page.
> 6. Technical SEO: post-build script writing per-route HTML heads, sitemap.xml, robots.txt, JSON-LD on "/", 1200x630 OG image, conditional GA4 & GSC meta.
> 7. Brand check script, build report, server tests, append prompt to AI_USAGE.md.

**Files generated/modified:**
- `server/src/models/Enquiry.js`, `enquiryController.js`, `enquiryRoutes.js`, `app.js`, `ejson.js`, `verify.js`, `tests/inventory.test.js`
- `client/src/config/*`, `client/src/utils/analytics.js`, `client/src/components/public/*`, `client/src/pages/*`, `client/scripts/seo-postbuild.mjs`, `client/scripts/check-brand.mjs`, `client/public/og-image.png`, `client/public/_redirects`, `client/vercel.json`

---

## Phase 8 – Finish, Documentation, Data Export & Final Verification

**Date:** 2026-12-01  
**Prompt submitted to AI:**

> Read docs/PRD.md (Sections 5 and 6) and follow it. Company is "Motobond Industries". Phase 8 only: finish and ship. Do not add features or new dependencies. Do not rewrite working code. Never write the former name literally in any file or in your report.
>
> 1. Root package.json with scripts only (no dependencies): install:all, dev:server, dev:client, build, test, seed, seed:reset, seed:verify, db:export, db:import, check:brand, each using npm --prefix.
> 2. README.md in the root covering system overview, screenshots placeholder, PRD-mapped features, tech stack, requirements, setup, URLs, tests, env tables, inventory rules, API summary, project structure, SEO/analytics, deployment, limitations/assumptions, and troubleshooting.
> 3. AI_USAGE.md restructure (brief summary, tools, workflow, phase table, where AI was wrong and how fixed, verification, link to docs/prompts.md, single AI_USAGE.md file in root).
> 4. Final data: seed sample enquiries, run seed:reset, seed:verify, db:export, server npm test, client npm run build, check:brand, .gitignore/secret checks, and npm audit.
> 5. Report folder tree, test/build summaries, check:brand result, and append a short note to AI_USAGE.md.
