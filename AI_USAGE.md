

---

## Phase 1 – Server scaffold & Mongoose models

**Date:** 2026-11-30  
**Prompt submitted to AI:**

> Read docs/PRD.md fully and follow it. This is a MERN-stack Inventory
> Management System for "Motobond Industries". Never use the name
> "the former name" anywhere.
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
- `server/package.json`
- `server/.env.example`
- `server/.gitignore`
- `server/src/config/db.js`
- `server/src/app.js`
- `server/src/server.js`
- `server/src/models/Counter.js`
- `server/src/models/Product.js`
- `server/src/models/Vendor.js`
- `server/src/models/Purchase.js`
- `server/src/models/Roll.js`
- `server/src/models/Transaction.js`
- `client/` (empty placeholder)

---

## Phase 2 – Backend APIs and inventory business logic

**Date:** 2026-11-30  
**Prompt submitted to AI:**

> Read docs/PRD.md (Sections 2B, 2C, 3, 4) and follow it. Company is "Motobond Industries". Never use the name "the former name".
>
> Phase 2 only: backend APIs and inventory business logic. No frontend and no seed script yet. Keep code simple and readable, with short comments on business logic. Lightweight dependencies only (add just `zod`). The machine has 8 GB RAM.
>
> 0. FIRST review the Phase 1 models and fix gaps: Roll must have a `purchase` ref and `pricePerMetre`. Product purchasePrice and sellingPrice are PER METRE. Product.minStockLevel is in METRES (total available length). Do NOT rely on pre-save hooks for cutting (hooks do not run on findOneAndUpdate). Status changes must happen inside the update.
>
> 1. Structure: routes/, controllers/, services/, middleware/. Put ALL stock logic in services/stockService.js (receiveStock, cutRoll, adjustRoll, markDamaged) so it is easy to read and explain.
>
> 2. Conventions: Responses: { success: true, data, meta? } or { success: false, message, errors? }. Central error handler: zod/Mongoose validation -> 400, invalid ObjectId -> 400, not found -> 404, duplicate key (SKU) -> 409, business-rule violation -> 409 with a clear message, else 500. List endpoints accept page and limit (default 20, max 100) and return meta { total, page, pages }. Search uses case-insensitive regex on name and sku with user input ESCAPED. Round all lengths and money to 2 decimals. CORS origin from CLIENT_ORIGIN env. No authentication.
>
> [... full prompt items 3-11 as provided by user ...]

**Files generated/modified:**
- `server/src/models/Product.js` ← purchasePrice/sellingPrice now per metre; minStockLevel in metres
- `server/src/models/Roll.js` ← removed pre-save status hook; purchase + pricePerMetre confirmed
- `server/src/app.js` ← wired all routes; CORS from CLIENT_ORIGIN; replaced error handler
- `server/src/middleware/errorHandler.js` ← Zod/Mongoose/CastError/11000/status/500
- `server/src/middleware/validate.js` ← Zod schema middleware factory
- `server/src/middleware/helpers.js` ← appError, escapeRegex, round2, parsePagination
- `server/src/services/stockService.js` ← receiveStock, cutRoll, adjustRoll, markDamaged
- `server/src/controllers/productController.js`
- `server/src/controllers/vendorController.js`
- `server/src/controllers/purchaseController.js`
- `server/src/controllers/rollController.js`
- `server/src/controllers/transactionController.js`
- `server/src/controllers/dashboardController.js`
- `server/src/routes/productRoutes.js`
- `server/src/routes/vendorRoutes.js`
- `server/src/routes/purchaseRoutes.js`
- `server/src/routes/stockRoutes.js`
- `server/src/routes/rollRoutes.js`
- `server/src/routes/transactionRoutes.js`
- `server/src/routes/dashboardRoutes.js`
- `server/tests/inventory.test.js`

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
- `server/src/services/stockService.js`
- `server/src/models/Roll.js`
- `server/tests/inventory.test.js` (4 new test suites / tests added)

- **2026-11-30 (Phase 2.1 follow-up):** Guarded `markDamaged` rollback in `server/src/services/stockService.js` with `status: 'damaged'`, verified `dashboardController.js` `totalInventoryValue`, `Roll.js` `pricePerMetre`, and all 4 tests in `server/tests/inventory.test.js`, and ran `npm test`.

---

## Phase 3 – Seed data & database export/import

**Date:** 2026-11-30  
**Prompt submitted to AI:**

> Read docs/PRD.md (Sections 2, 3, 4, 5, 6) and follow it. Company is "Motobond Industries". Never use the name "the former name" anywhere, including sample data. Phase 3 only: seed data and database export. No frontend. Keep code simple and readable. Add no new dependencies (no faker). The machine has 8 GB RAM, so use insertMany in batches. Do NOT rewrite existing services or controllers.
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
>    - no text "the former name" in any collection
>    - dashboard totals (rolls, metres, value) computed with the same aggregation the dashboard endpoint uses
> 4. "db:export" and "db:import" scripts writing/reading one JSON file per collection in a top-level database/ folder, using Mongoose only (no mongodump), keeping ObjectId references and dates intact. db:import refuses to run on a non-empty database unless --reset is passed. Keep exported files small.
> 5. Append this prompt to AI_USAGE.md. When done, show the seed:verify output and the collection counts.

**Files generated/modified:**
- `server/src/seed/seed.js`
- `server/src/seed/verify.js`
- `server/src/seed/ejson.js`
- `server/src/seed/dbExport.js`
- `server/src/seed/dbImport.js`
- `server/package.json`
- `database/*.json` (exported collection snapshots)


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
> Then continue with Phase 4. Read docs/PRD.md (Sections 2, 4, 6) and follow it. Company is "Motobond Industries". Never use the name "the former name". Phase 4 only: frontend foundation. Do NOT change anything in server/. No real feature pages yet. Keep code simple and readable. The machine has 8 GB RAM, so use few lightweight dependencies.
>
> [... full prompt items 1-9: Vite + React client/, CSS variables design system, reusable UI components, API layer + useFetch + resource modules, formatting helpers, lazy-loaded routing + PublicLayout + PortalLayout + Employee Inventory proof of integration, SEO base, build & bundle report, client/README.md ...]

**Files generated/modified:**
- `docs/DESIGN_NOTES.md` (updated Section 2)
- `client/package.json`, `client/vite.config.js`, `client/.env.example`, `client/.gitignore`, `client/index.html`, `client/public/favicon.svg`, `client/README.md`
- `client/src/styles/tokens.css`, `client/src/styles/base.css`, `client/src/styles/components.css`
- `client/src/components/ui/*` (Button, FormFields, Card, Badge, StatCard, DataTable, Pagination, SearchInput, Modal, ConfirmDialog, Toast, Skeleton, States, PageHeader)
- `client/src/api/*` (client, useFetch, formErrors, products, vendors, rolls, stock, purchases, transactions, dashboard)
- `client/src/utils/format.js`
- `client/src/components/Seo.jsx`, `client/src/components/BrandMark.jsx`
- `client/src/layouts/PublicLayout.jsx`, `client/src/layouts/PortalLayout.jsx`
- `client/src/pages/LandingPage.jsx`, `client/src/pages/EmployeeInventoryPage.jsx`, `client/src/pages/PortalPlaceholderPage.jsx`, `client/src/pages/NotFoundPage.jsx`
- `client/src/App.jsx`, `client/src/main.jsx`


---

## Phase 5 – Employee Portal & Shared Inventory Pages

**Date:** 2026-12-01  
**Prompt submitted to AI:**

> Read docs/PRD.md (Section 2B and Section 4) and follow it. Company is
> "Motobond Industries". Never use the name "the former name". Phase 5 only:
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
> 1. Inventory
>    - Table from GET /api/products: SKU, name, category, brand, width x
>      thickness, available rolls, total length (formatMetres), status
>      badge (In stock / Low stock / Out of stock using isLowStock and
>      zero rolls).
>    - Debounced search (name or SKU), category and brand filters (from
>      GET /api/products/filters), stock filter (all / low / out / in),
>      pagination with page size 20, filters kept in the URL query.
>      Loading skeletons, empty state, error state with retry.
>    - Click a row to open a detail panel (Modal or drawer) using
>      GET /api/products/:id: product summary, and a list of its AVAILABLE
>      rolls: rollId, vendor, purchase date, original length, remaining
>      length, and a progress bar of remaining / original. Show "No rolls
>      in stock" when empty.
>
> 2. Add Stock (POST /api/stock/receive)
>    - Fields: vendor (select from active vendors), invoice number,
>      purchase date (default today, cannot be in the future), notes, and
>      one or more item lines: product (searchable select of active
>      products), number of rolls (integer 1-500), length per roll in
>      metres (> 0, default to the product's standardRollLength), price
>      per roll (optional, prefilled as purchasePrice x length), batch
>      number (optional). Allow adding and removing lines.
>    - Show a live summary: total rolls, total metres, total amount.
>    - Validate on the client with the same rules as the server, and map
>      server errors (errors[].field, e.g. items.0.rollCount) onto the
>      right fields. Disable the submit button while submitting.
>    - On success: toast, and a result panel listing the created roll IDs
>      with a button to add more stock. Reset the form.
>
> 3. Cut Tape (POST /api/rolls/:rollId/cut)
>    - Step 1: pick a product (searchable select limited to products with
>      stock, using stock=in). Step 2: show that product's available rolls
>      from GET /api/rolls?product=<id>&status=available as selectable
>      cards (rollId, remaining, original, vendor, purchase date, progress
>      bar). Also let the user type a roll ID directly.
>    - Step 3: enter the cut length in metres. Show the remaining length
>      AUTOMATICALLY as the user types (remaining minus cut, 2 decimals).
>      Block submission and show an inline error when the cut is empty, <=
>      0 or greater than the remaining length. Optional notes.
>    - A confirm step before submitting. On success: toast, show the new
>      remaining length (and "Roll fully used" if depleted), refresh the
>      roll list. On a 409 or 404 from the server (for example another
>      employee cut the roll first), refresh the rolls and show the
>      server message.
>    - Use the same 2-decimal rounding as the server to avoid
>      floating-point errors such as 0.1 + 0.2.
>
> 4. Stock History (GET /api/transactions)
>    - Table: date and time (formatDateTime), type badge (Received / Cut
>      / Adjustment / Damage), product name and SKU, roll ID, vendor,
>      quantity (shown as +received or -consumed), length before ->
>      after, notes.
>    - Tabs: All, Received (type=receipt), Consumed (type=cut). Filters:
>      search (product or roll ID), date range (from, to). Pagination.
>      Newest first. Same loading, empty and error states.
>
> 5. General: responsive at 390 px, 768 px and desktop; every form field
>    has a label and an error message; keyboard accessible; page titles
>    through the Seo component. Format all numbers with the existing
>    helpers.
>
> 6. Run npm run build and report the sizes. List any assumptions. Append
>    this prompt to AI_USAGE.md.

**Files generated/modified:**
- `client/src/layouts/PublicLayout.jsx` (SEO safeguard on `/`)
- `client/src/utils/format.js` (`round2`, `getTodayDateInput`)
- `client/src/api/products.js` (`listAllProducts` paginated helper)
- `client/src/components/ui/Card.jsx`, `DataTable.jsx`, `Modal.jsx`, `SearchInput.jsx`, `ProgressBar.jsx`, `SearchableSelect.jsx`, `index.js`
- `client/src/styles/components.css` (progress bar, combobox, tabs, filter bar, roll cards, form grids)
- `client/src/pages/inventory/InventoryPage.jsx`
- `client/src/pages/inventory/AddStockPage.jsx`
- `client/src/pages/inventory/CutTapePage.jsx`
- `client/src/pages/inventory/StockHistoryPage.jsx`
- `client/src/pages/inventory/index.js`
- `client/src/App.jsx` (wired `/employee/*` to shared pages; removed `client/src/pages/EmployeeInventoryPage.jsx`)

- **2026-12-01:** Fixed `GET /api/products` in `server/src/controllers/productController.js` to filter, aggregate available rolls, compute `isLowStock`, apply `stock=low|out|in`, and paginate via `$facet` in one MongoDB pipeline, with regression tests in `server/tests/inventory.test.js`.
- **2026-12-01:** Updated `client/src/pages/inventory/InventoryPage.jsx` and `client/src/styles/components.css` for non-wrapping SKUs, `mm`/`µm` thickness formatting (`>= 1000 µm`), last-column right padding, updated stock dropdown labels, and 390 px mobile stacked card spacing/wrapping.


---

## Phase 6 – Admin Portal

**Date:** 2026-12-01  
**Prompt submitted to AI:**

> Read docs/PRD.md (Section 2C, Section 3 and Section 4) and follow it.
> Company is "Motobond Industries". Never use the name "the former name". Phase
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
>
> 2. Dashboard (GET /api/dashboard)
>    - Stat cards: total active products, total available rolls, total
>      available inventory in metres, total inventory value (formatCurrency).
>    - Low-stock panel: products below their minimum (name, SKU, current
>      metres vs minimum metres, a small progress bar), a visible alert
>      banner with the count when any exist, a "View all" link to
>      /admin/inventory?stock=low, and a quick "Edit minimum" action per
>      row (PUT /api/products/:id with only minStockLevel).
>    - Recent stock movements: latest 10 with type badge, product, roll ID,
>      quantity (+ received / - consumed), date and time, and a link to
>      Stock History.
>    - Skeletons, error state with retry, refetch on page open.
>
> 3. Admin extras on the shared Inventory page (portal="admin" only)
>    - In the product detail modal, each available roll gets "Adjust
>      length" (POST /api/rolls/:rollId/adjust: new length between 0 and
>      the original length, reason REQUIRED) and "Mark damaged"
>      (POST /api/rolls/:rollId/damage, reason REQUIRED, with a
>      ConfirmDialog explaining damaged stock is excluded from available
>      inventory). Refresh the data afterwards and map server errors.
>    - Adjustments and damage must appear in Stock History with their
>      badges and reasons.
>
> 4. Products (full CRUD with the existing API)
>    - List: search (name or SKU), category and brand filters, an
>      Active / Inactive switch (use only what the server supports),
>      pagination, status badge, available metres and low-stock badge.
>    - Add and Edit form (Modal or page): name, SKU (uppercase, unique;
>      map a 409 duplicate error to the SKU field), category (existing or
>      new), brand/manufacturer, width in mm, thickness in microns (hint
>      the mm equivalent), standard roll length in metres, purchase price
>      PER METRE, selling price PER METRE (warn on the client when the
>      selling price is below the purchase price, do not block), minimum
>      stock level in METRES (label it clearly). Client validation matching
>      the server and errors[].field mapping.
>    - Deactivate and Reactivate with ConfirmDialog (PATCH
>      /api/products/:id/status). Never delete. Explain that existing
>      stock history is kept.
>
> 5. Vendors
>    - List: search, active filter, contact person, phone, email, status,
>      "Add vendor" button.
>    - Add and Edit form: name, contact person, email, phone, address,
>      with validation; deactivate and reactivate with ConfirmDialog.
>    - Vendor detail page (/admin/vendors/:id): contact card, a "Purchase
>      history" table from GET /api/vendors/:id/purchases (date, invoice,
>      lines, total amount, newest first), and a "Products purchased"
>      table from GET /api/vendors/:id/products (product, total rolls,
>      total metres, last purchase date).
>
> 6. General: responsive at 390 px, 768 px and desktop; labels and
>    errors on every field; keyboard accessible; Seo titles; use the
>    existing format helpers.
>
> 7. Run npm run build and report the sizes. List assumptions and any
>    server gap you found. Append this prompt to AI_USAGE.md.

**Files generated/modified:**
- `client/src/utils/format.js` (`TRANSACTION_TYPE_LABELS`, `formatSignedQuantity`, `formatThickness`)
- `client/src/components/ui/ConfirmDialog.jsx` (optional `children` support for reason inputs)
- `client/src/styles/components.css` (`.mb-alert--warning`, `.mb-stats-grid`, `.mb-admin-filter-row`, `.mb-form-grid--2`, `.mb-action-group`, `.mb-stack`)
- `client/src/pages/inventory/StockHistoryPage.jsx` (reused shared format helpers, added `Adjustments` & `Damaged` tabs)
- `client/src/pages/inventory/InventoryPage.jsx` (added `portal="admin"` roll `Adjust length` and `Mark damaged` modals & handlers)
- `client/src/pages/admin/AdminDashboardPage.jsx`
- `client/src/pages/admin/AdminProductsPage.jsx`
- `client/src/pages/admin/VendorFormModal.jsx`
- `client/src/pages/admin/AdminVendorsPage.jsx`
- `client/src/pages/admin/AdminVendorDetailPage.jsx`
- `client/src/App.jsx` (lazy-loaded `/admin/*` routes and mounted shared `inventory/` pages with `portal="admin"`)

- **2026-12-01 (Server targeted fixes):** Added atomic same-length guard in `adjustRoll` (400), enforced `>= 0.01 m` after 2-decimal rounding in `cutRoll` and its Zod schema, allowed clearing vendor `email` on edit while rejecting invalid emails, updated `PUT /api/products/:id` to read `req.validated`, and added tests in `server/tests/inventory.test.js` (24/24 passing).


---

## Phase 7 – Public Website, Enquiries API & Technical SEO

**Date:** 2026-12-01  
**Prompt submitted to AI:**

> Read docs/PRD.md (Section 2A, Section 4 and Section 6) and docs/DESIGN_NOTES.md and follow them. Company is "Motobond Industries". Never use the name "the former name" anywhere. Phase 7 only: public website and SEO. Add no new dependencies. Keep code simple and readable. The machine has 8 GB RAM.
>
> 1. Site config: client/src/config/site.js holds company name, tagline, address, phone, email, social links, SITE_URL (from VITE_SITE_URL, default http://localhost:5173) and the contact details, all clearly placeholder values the owner can edit in one place. Do NOT invent certifications, awards, customer names, logos or statistics. Describe capabilities in general terms.
> 2. Routes with SEO-friendly URLs (lazy-loaded, public layout): "/", "/products", "/industries", "/capabilities", "/contact". The Home page summarises every section and links to the full pages; reuse the same section components on both. Each page has its own <Seo> title, meta description, canonical URL and Open Graph and Twitter tags. Unknown URLs show the NotFound page with noindex.
> 3. Content (written for Tier 1 and Tier 2 automotive suppliers, not for internal staff; do not mention inventory control in the hero):
>    - Hero: strong headline, one clear primary call to action ("Request a quote" to /contact) and a secondary one ("Explore tapes"). Remove the company name from the eyebrow.
>    - Company overview: who we are, what we supply, quality approach.
>    - Products: the 12 tape categories (Double-Sided Foam, Double-Sided Acrylic, Masking, PET Film, Aluminium Foil, Reflective, PVC Insulation, Cloth Gaffer, Surface Protection Film, Transfer, Kapton Polyimide, Cloth Harness), each with typical automotive branding and stickering uses. Static content, no API call.
>    - Industries: Tier 1 and Tier 2 automotive suppliers, OEM branding and badging, aftermarket stickering, wiring harness, interior trim, and similar uses.
>    - Capabilities: bulk roll supply, custom length cutting, wide range of widths and thicknesses, roll-level traceability, reliable availability, multi-vendor sourcing.
>    - Contact and enquiry: contact details, and a form (name, company, email, phone optional, tape interest optional, message) with client validation and error display. Include a hidden honeypot field. Show a clear success message.
>    - Navbar with active-link state and a mobile drawer, plus the two portal buttons. Footer with quick links, products, contact details, portal links, sitemap link and copyright.
>    Design follows DESIGN_NOTES.md: cobalt as the only brand colour, alternating light and navy bands, generous spacing, confident typography. Take inspiration from the references, never copy them.
> 4. Images and performance: no stock photos and no copied images. Make original lightweight visuals with inline SVG and CSS (for example an adhesive-roll illustration, abstract tape patterns). Any raster image must be optimised WebP with width and height attributes and lazy loading. Every image or icon has alt text or aria-hidden. Avoid layout shift. Keep the initial JS small.
> 5. Enquiries backend (server): Enquiry model (name, company, email, phone, interest, message, status new|contacted|closed, createdAt), POST /api/enquiries (zod validation, honeypot rejection, simple in-memory rate limit per IP such as 5 per 15 minutes, no new dependency), GET /api/enquiries (status, search, page, limit, newest first) and PATCH /api/enquiries/:id/status. Add tests (TEST- prefix, cleaned up): valid enquiry -> 201, invalid email -> 400, honeypot filled -> rejected, status update -> 200. Include the enquiries collection in db:export and db:import. Do not change existing endpoints.
>    Admin: add "Enquiries" (/admin/enquiries) to the Admin sidebar with a table, status filter, status change and an unread count badge on the dashboard or sidebar.
> 6. SEO technical (client):
>    - Build step (a plain Node script in client/scripts/, run after vite build) that, for each public route, writes dist/<route>/index.html from dist/index.html with that route's title, description, canonical, Open Graph and Twitter tags injected into the head, so crawlers and social scrapers that do not run JavaScript still see them. Portals stay noindex.
>    - The same script generates dist/sitemap.xml (public routes only, lastmod today) and dist/robots.txt (allow public pages, disallow /admin and /employee, and a Sitemap line), using VITE_SITE_URL.
>    - JSON-LD Organization (and ContactPoint) structured data on the home page, using the site config.
>    - Open Graph image: an original SVG-based 1200x630 image (public/og-image.png or .webp, small file size).
>    - Google Analytics (GA4) loaded ONLY when VITE_GA_ID is set, async, no-op otherwise. Google Search Console verification meta tag only when VITE_GSC_VERIFICATION is set. Add both variables to client/.env.example with comments. Do not hardcode fake IDs.
>    - One <h1> per page, semantic landmarks, descriptive link text.
> 7. Checks: a script or test confirming no "the former name" text appears in client/src, server/src, docs or database/ files. Run npm run build and report bundle sizes and the generated files (dist/products/index.html, sitemap.xml, robots.txt). Run npm test in server. List assumptions. Append this prompt to AI_USAGE.md.

**Files generated/modified:**
- `server/src/models/Enquiry.js`, `server/src/controllers/enquiryController.js`, `server/src/routes/enquiryRoutes.js`
- `server/src/app.js` (mounted `/api/enquiries`)
- `server/src/seed/ejson.js`, `server/src/seed/verify.js` (included `enquiries` collection in export/import and brand check)
- `server/tests/inventory.test.js` (added Enquiries API integration tests)
- `client/src/config/site.js`, `client/src/config/catalog.js`, `client/src/config/routesSeo.js`
- `client/src/utils/analytics.js`, `client/src/components/Seo.jsx`, `client/src/main.jsx`, `client/.env.example`, `client/index.html`
- `client/public/og-image.png` (1200×630 original SVG-rendered Open Graph image)
- `client/src/api/enquiries.js`, `client/src/api/index.js`, `client/src/components/ui/Badge.jsx`
- `client/src/components/public/*` (`TapeIllustration.jsx`, `CompanyOverviewSection.jsx`, `ProductsSection.jsx`, `IndustriesSection.jsx`, `CapabilitiesSection.jsx`, `ContactSection.jsx`)
- `client/src/styles/public.css`, `client/src/styles/components.css`
- `client/src/layouts/PublicLayout.jsx`, `client/src/layouts/PortalLayout.jsx`
- `client/src/pages/LandingPage.jsx`, `client/src/pages/ProductsPage.jsx`, `client/src/pages/IndustriesPage.jsx`, `client/src/pages/CapabilitiesPage.jsx`, `client/src/pages/ContactPage.jsx`
- `client/src/pages/admin/AdminEnquiriesPage.jsx`, `client/src/App.jsx`
- `client/scripts/seo-postbuild.mjs`, `client/scripts/check-brand.mjs`, `client/package.json`

- **2026-12-01 (Deployment & CORS polish):** Updated `server/src/app.js` to accept a comma-separated `CLIENT_ORIGIN` list and set `trust proxy` to `1` when `NODE_ENV=production`; documented both in `server/.env.example`; added `client/public/_redirects`, `client/vercel.json`, and post-build copying to `client/dist`; verified `npm test`, `npm run build`, and repo-wide brand check (0 matches for the former name).

