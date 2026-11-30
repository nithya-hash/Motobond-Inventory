

---

## Phase 1 – Server scaffold & Mongoose models

**Date:** 2026-11-30  
**Prompt submitted to AI:**

> Read docs/PRD.md fully and follow it. This is a MERN-stack Inventory
> Management System for "Motobond Industries". Never use the name
> "Softrate" anywhere.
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
