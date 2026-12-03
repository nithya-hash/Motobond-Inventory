# AI Usage Summary — Motobond Industries Inventory System

This document summarizes how AI tools were used to design, build, and verify the **Motobond Industries** MERN-stack website and Inventory Management System. The full phase-by-phase prompt archive is stored in [docs/prompts.md](docs/prompts.md).

---

## Tools Used

- **Google Antigravity** (coding agent running **Claude Sonnet** and **Gemini** models) for repository exploration, code generation, targeted bug fixes, test authoring, and command verification.
- **Claude (chat)** for upfront architecture planning, PRD alignment, prompt drafting, and code review across phases.

---

## Workflow

Development followed a gated, **phase-by-phase** workflow:

1. **Plan & Prompt**: Each phase was scoped to a single vertical slice (models, backend logic, seeding, frontend foundation, employee portal, admin portal, public website/SEO, final packaging) with strict constraints against rewriting working code or adding unnecessary dependencies.
2. **Execute**: The coding agent implemented only the requested phase files.
3. **Verify**: Every phase ended with manual review plus concrete automated checks (`npm test`, `npm run seed:verify`, `npm run build`, `npm run check:brand`, and browser/API inspection) before writing the prompt for the next phase.

---

## Phase Summary

| Phase | Goal | Result |
|---|---|---|
| **Phase 1** | Server scaffold & Mongoose models | Created Express app, MongoDB connection, `/api/health`, and `Product`, `Vendor`, `Purchase`, `Roll`, `Transaction`, `Counter` schemas. |
| **Phase 2 & 2.1** | Backend APIs & atomic stock service | Implemented REST endpoints, Zod validation, central error handler, `stockService.js` (`receiveStock`, `cutRoll`, `adjustRoll`, `markDamaged`), and integration tests. |
| **Phase 3** | Deterministic seeding & DB export/import | Seeded 8 vendors, 220 tape products, ~60 purchases, ~800 rolls, and chained transactions; added `seed:verify` and EJSON `db:export` / `db:import`. |
| **Phase 4** | Frontend foundation & design system | Updated `docs/DESIGN_NOTES.md`, built CSS token system, UI primitives, API client layer, lazy-loaded routes, and layouts. |
| **Phase 5** | Employee Portal & shared inventory pages | Built reusable `InventoryPage`, `AddStockPage`, `CutTapePage`, and `StockHistoryPage` in `client/src/pages/inventory/` wired to `/employee/*`. |
| **Phase 6** | Admin Portal | Added `/admin/dashboard`, product CRUD, vendor CRUD + detail pages, roll length adjustment, and damage marking reusing shared inventory pages. |
| **Phase 7** | Public website, Enquiries API & SEO | Built 5 public routes, 12-category static catalog, `Enquiry` API with honeypot + IP rate limit, `/admin/enquiries`, static SEO head injector, sitemap, robots.txt, and `check:brand`. |
| **Phase 8** | Finish, docs & final verification | Added root `package.json`, `.gitignore`, `README.md`, restructured `AI_USAGE.md` + `docs/prompts.md`, seeded sample enquiries, exported `database/`, and ran full checks. |

---

## Where the AI Was Wrong and How It Was Fixed

1. **Zod error shape crash**: In Zod v4, validation failures expose `err.issues` rather than `err.errors`. Checking `err.errors` or relying on `instanceof` caused validation errors to fall through to `500`. Fixed in `server/src/middleware/errorHandler.js` by checking `Array.isArray(err.issues)` and mapping `e.path.join('.')` to `400`.
2. **Pagination before the stock filter**: `GET /api/products` initially paginated `Product` documents before joining `Roll` stock totals and filtering by `stock=low|out|in`, causing inaccurate page counts and partial pages. Fixed in `server/src/controllers/productController.js` by aggregating available rolls, computing `isLowStock`, matching `stock`, and paginating with `$facet` in one MongoDB pipeline.
3. **Adjust race condition**: `adjustRoll` initially performed a separate read before writing `remainingLength`, risking stale `lengthBefore` values under concurrent edits. Fixed in `server/src/services/stockService.js` using a single `Roll.findOneAndUpdate(..., { new: false })` so the pre-update document provides the authoritative `lengthBefore`, with rollback if transaction logging fails.
4. **Same-length adjust and tiny cut 500s**: Adjusting a roll to its current `remainingLength` or submitting tiny cuts like `0.001 m` (which round to `0.00 m`) triggered edge-case failures. Fixed by adding `remainingLength: { $ne: len }` (`400`) in `adjustRoll` and enforcing `round2(v) >= 0.01` in both `cutRoll`'s Zod schema and `stockService.cutRoll`.
5. **Price rounding drift**: Rounding `pricePerMetre` to 2 decimals on receipt caused total inventory value drift across partial cuts. Fixed by storing `pricePerMetre` to 4 decimal places (`round4`) on `Roll` and rounding only the final `totalInventoryValue` to 2 decimals in `dashboardController.js`.
6. **Rate limit behind a reverse proxy**: In deployed environments behind a reverse proxy, `req.ip` resolved to the proxy IP instead of the client IP, causing all visitors to share one `POST /api/enquiries` rate-limit bucket. Fixed in `server/src/app.js` by setting `app.set('trust proxy', 1)` when `NODE_ENV === 'production'`.

---

## How Output Was Verified

- **Backend Integration Tests (`npm test`)**: Verified CRUD, stock receipt batching, atomic cuts, over-cut/damaged rejections, adjustments, enquiries validation/honeypot/status updates, and edge-case status codes (`400`/`404`/`409`) against MongoDB via `node:test`.
- **Database Integrity (`npm run seed:verify`)**: Confirmed `>= 200` products, unique SKUs, roll bounds `[0, originalLength]`, exact per-roll transaction reconciliation, distribution counts, dashboard totals, and 0 forbidden-brand matches across all collections.
- **Brand & Build Checks (`npm run check:brand`, `npm run build`)**: Verified 0 matches for the forbidden former name across repository filenames and files, and verified Vite bundling plus post-build static SEO HTML, `sitemap.xml`, and `robots.txt` generation.
- **Manual Checks**: Reviewed API responses, mobile/desktop responsive layouts (`390 px`, `768 px`, desktop), and documentation accuracy against the codebase.

---

## Phase 8 Completion Note

- **Date:** 2026-12-01
- **Summary:** Finalized root orchestration (`package.json`), `.gitignore`, `README.md`, restructured `AI_USAGE.md` with archived prompts in `docs/prompts.md`, added 4 sample enquiries to `server/src/seed/seed.js`, refreshed `database/*.json` (`220` products, `8` vendors, `65` purchases, `812` rolls, `1945` transactions, `1` counter, `4` enquiries), and verified `npm run seed:verify` (PASS), `npm test` (`29/29` passed), `npm run build` (`vite` + SEO post-build), and `npm run check:brand` (`0` matches).
- **Test Isolation Follow-up:** Updated `server/tests/inventory.test.js` to isolate integration tests to `<name>_test` (or `MONGODB_URI_TEST`, refusing to run unless the database ends with `_test`), replaced unscoped `Purchase.deleteMany({})` with ID/prefix-scoped cleanup, verified two consecutive `npm test` runs (`29/29` passed on `Motobond_test`) left the main `Motobond` counts untouched, and documented `MONGODB_URI_TEST` in `server/.env.example` and `README.md`.
- **Stock Service Transaction Hardening:** Added `runAtomically(fn)` (with cached replica-set/Atlas detection and standalone compensating-reversal fallback) to `server/src/services/stockService.js` across `receiveStock`, `cutRoll`, `adjustRoll`, and `markDamaged`, keeping the roll-ID `Counter` `$inc` outside the transaction and post-abort error lookups outside `session.withTransaction` so parallel write conflicts retry cleanly and losers return `409`; added forced-ledger-failure and parallel mixed-operation tests in `server/tests/inventory.test.js` (`36/36` passed in `transactions` mode on `Motobond_test`) and documented both modes in `README.md`.
- **Damaged-Stock Ledger & Calculation Reconciliation Follow-up:** Updated `markDamaged` in `server/src/services/stockService.js` and `server/src/seed/seed.js` so `damage` transactions preserve physical length history (`lengthBefore = lengthAfter = remainingLength`, `quantityMetres = remainingLength`, `notes = reason`) while the roll keeps `remainingLength` and `status: "damaged"`; updated `server/src/seed/verify.js` and `assertRollLedgerConsistent` in `server/tests/inventory.test.js` to treat `damage` entries as zero physical-length change; added calculation and low-stock reconciliation tests across `receive`, `cut`, `adjust`, and `damage` in `server/tests/inventory.test.js` (`41/41` passed on `Motobond_test`); documented dashboard vs. low-stock product scope in `README.md`; and re-ran `seed:reset`, `seed:verify`, and `db:export` to refresh `database/`.
- **Client Pagination Standardization (2026-12-03):** Added shared `PAGE_SIZE = 10` in `client/src/utils/constants.js` and updated all paginated client tables (Inventory, Stock History, Admin Products, Admin Vendors, Vendor Detail Purchase History and Products Purchased, Admin Enquiries) to 10 rows per page while keeping `limit: 100` selector/card fetches unchanged; verified `npm run build`.
- **Public Website Scroll-Reveal & Polish (2026-12-03):** Added progressive-enhancement `Reveal` / `useReveal` (`IntersectionObserver`, `prefers-reduced-motion`, `.js-reveal-ready` guard, staggered grid delays) plus sticky navbar scroll shadow and card hover polish across public routes only (`PublicLayout` and `client/src/components/public/*`); verified `npm run build` and `npm run check:brand`.
- **Client Performance & Critical-Path Optimization (2026-12-03):** Eliminated the home-page chunk waterfall by making `PublicLayout` and `LandingPage` eager, lazy-loading below-the-fold sections with `React.lazy`/`Suspense` and reserved `min-height` placeholders, deferring scroll-reveal/header-scroll observers until after first paint, and configuring `manualChunks` (`vendor` + `shared`) in `client/vite.config.js`.
- **Main-Thread & DOM Reduction on Home Page (2026-12-03):** Consolidated `Reveal` and below-the-fold section mounting into shared `IntersectionObserver`s (300 px `rootMargin`, deferred via `requestAnimationFrame` + `requestIdleCallback`), switched header scroll state to a direct `classList.toggle`, removed footer `Reveal` wrappers, and deferred `initAnalytics()` until after first paint.
