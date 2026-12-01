# Motobond Industries — Design Research & System Notes

> **Purpose:** Grounded design research from inspecting the three PRD reference sites (`adobe.com`, `paypal.com/us/home`, `adyen.com`) in Chrome across desktop (`1440×900`) and mobile (`390×844`) viewports, followed by the concrete design system tokens and architectural decisions for **Motobond Industries**.

---

## 1. Reference Design Research

### 1.1 Adobe (`https://www.adobe.com/`)
**Pages inspected (HTTP 200, desktop `1440×900` & mobile `390×844`):**
- Homepage (`https://www.adobe.com/`)
- Product detail (`https://www.adobe.com/creativecloud.html`)
- Product catalog (`https://www.adobe.com/products/catalog.html`)

**What makes it feel premium (concrete observations):**
- **Typography scale:** High-impact, tightly tracked display sans (`80px` H1/H2 on homepage hero, `76px` line-height, `-3.2px` letter-spacing, weight `900`; `48px` H3 with `48px` line-height, `-1.44px` tracking). Body copy sits at `16px / 20px` line-height, with hero subheads at `20px / 24px`. On `390px` mobile, H1 scales cleanly to `40px` on the homepage (`44px` on `/creativecloud.html`, `28px` on `/products/catalog.html`).
- **Colour use:** Saturated, full-bleed campaign hero surfaces (crimson `#EB1000`–`#CC0000` gradient or deep `#000000` dark canvas) paired with pure `#FFFFFF` headlines, contrasted against clean `#FFFFFF` inner pages with `#2C2C2C` (`rgb(44, 44, 44)`) body text. The catalog page uses a soft pastel gradient header band (`#D7E6FF` → `#F9D8FF`) to separate promotional framing from the white product grid.
- **Navigation & hero rhythm:** `80px` transparent top header overlaid on the hero. The homepage hero pairs left-aligned display copy + a single pill CTA with a bottom horizontal strip of 6 quick-switch category cards (translucent dark glass `rgba(0,0,0,0.45)` when inactive; solid `#FFFFFF` with a red bottom progress bar when active), plus an explicit pause/play motion control (`||`). On mobile, the bottom strip becomes horizontally scrollable.
- **Buttons:** Full-pill (`border-radius: 999px`), `40px` height, `24px` horizontal padding, `14px` bold (`700`) labels (`#FFFFFF` fill with `#000000` text on dark heroes; `#1473E6` / `#3B63FB` cobalt blue or `#FFFFFF` ghost outline on inner pages).

---

### 1.2 PayPal (`https://www.paypal.com/us/home`)
**Pages inspected:**
- Homepage (`https://www.paypal.com/us/home`) — **Desktop `1440×900` loaded cleanly (HTTP 200)**.
- **Blocked / Anti-Bot Note:** Subsequent requests to `https://www.paypal.com/us/business` (desktop & mobile) and a fresh `390×844` mobile load of `https://www.paypal.com/us/home` returned **HTTP 403** with PayPal's *"Confirm you're human"* slider challenge. Per research rules, no observations are invented for the blocked inner/mobile views.

**What makes it feel premium (concrete observations from desktop homepage):**
- **Typography scale:** Bold, centered geometric display headings (`67.1px` H1/H2, `73.8px` line-height, `-2.01px` letter-spacing, weight `900`, `#000000`) paired with `17.86px` (`26.8px` line-height, `-0.27px` tracking) lead copy and `16px` base body text.
- **Colour use:** Crisp `#FFFFFF` canvas, `#000000` high-contrast primary typography and primary CTAs, deep navy (`#001C64` / `#003087`) top utility announcement bar, and subtle cool-blue-tinted surfaces (`rgba(5, 55, 130, 0.08)`) for secondary pills and segmented controls.
- **Navigation & controls:** A slim top announcement bar sits above a clean navigation bar featuring a `Personal | Business` pill toggle (`40px` height, `rgba(5, 55, 130, 0.08)` track, `#FFFFFF` active pill) and right-aligned utility actions (`Help`, soft-tinted `Log In` pill, solid `#000000` `Sign Up` pill).
- **Buttons & section rhythm:** Oversized pill buttons (`48px` height, `12px 20px` padding, `16px` bold `700`, `border-radius: 1000px`) with generous vertical breathing room above full-bleed lifestyle photography.

---

### 1.3 Adyen (`https://www.adyen.com/`)
**Pages inspected (HTTP 200, desktop `1440×900` & mobile `390×844`):**
- Homepage (`https://www.adyen.com/`)
- Pricing & payment methods (`https://www.adyen.com/pricing`)
- Enterprise sales contact (`https://www.adyen.com/contact/sales`)

**What makes it feel premium (concrete observations):**
- **Typography scale:** Restrained, engineered enterprise scale. Homepage hero H1 is `32px` (`37.8px` line-height, weight `484`) over dark editorial photography, while inner pages step up for clarity: `/pricing` uses a `63.9px` H1 (`73.9px` line-height, weight `500`, scaling to `48.4px` on mobile) and `/contact/sales` uses a `49.3px` H1 (`59.3px` line-height, scaling to `40.3px` on mobile). Body text is `16.56px` (`26.56px` line-height) in deep navy-ink `#001222`.
- **Colour use:** Deepest ink `#001222` (`rgb(0, 18, 34)`) for primary text and dark structural bands/footer; alternating `#FFFFFF` and cool slate `#F3F6F9` section backgrounds; signature emerald green `#0ABF53` reserved strictly for primary CTAs (`Contact us`, `Talk to our team`), inline action links (`Get in touch >`), and crisp `1.5px`-stroke line icons.
- **Navigation & footer:** `72px` header (`position: absolute` transparent on homepage hero; solid `#FFFFFF` on inner pages). On scroll, the desktop nav collapses into a compact floating `#FFFFFF` pill (`logo | =`) at top-left while keeping the `#0ABF53` `Contact us` button pinned top-right. Mobile uses a clean floating white bar with a minimal `=` menu trigger. The footer is full-bleed `#001222` with uppercase monospace micro-labels (`ABOUT`, `PRODUCTS`, `RESOURCES`, `PLATFORM`), a 2×2 link grid, and a subtle dotted-globe background motif.
- **Buttons, inner layouts & data presentation:** Sharp-yet-approachable `6px` border-radius buttons (avoiding overly playful full pills). Inner pages use 50/50 split layouts (`#F3F6F9` left value proposition with checkmarks + `#FFFFFF` right form) and 4-column icon+text grids above filterable pricing/method tables with clean dropdown filters (`Location`, `Region`).

---

## 2. Motobond Industries Design System Decisions

> **Originality & Branding:** All assets, copy, SVG motifs, and code are original to **Motobond Industries**. Typography uses **Google Fonts** only. Light theme only; all text meets WCAG AA (≥ 4.5:1 contrast).

### 2.1 Font Pairing (Google Fonts)
- **Display / Headings:** `Plus Jakarta Sans` (`600`, `700`)
  - *Why:* Geometric authority and tight negative tracking (`-0.03em` on hero display) inspired by Adobe and PayPal's bold headings, without feeling consumer-playful.
- **Body / UI:** `Inter` (`400`, `600`)
  - *Why:* Exceptional legibility at `14px–16px` across long B2B copy and dense portal forms. Numerical data (roll lengths, counts, SKUs, prices) uses `font-variant-numeric: tabular-nums` in `Inter`.

### 2.2 Colour Tokens (Hex Values)
| Token | Hex | Usage |
|---|---|---|
| `--bg-canvas` | `#FFFFFF` | Primary page & portal card surface |
| `--bg-subtle` | `#F4F6F9` | Alternating landing sections, portal app shell, table headers |
| `--bg-muted` | `#E8EDF3` | Secondary pill/segment tracks, hover fills |
| `--bg-ink` | `#0B192E` | Motobond ink navy — hero structural band, global footer |
| `--text-primary` | `#0B192E` | Headings and primary data values (16.4:1 on `#FFFFFF`) |
| `--text-secondary` | `#475569` | Body copy, descriptions, table secondary text (7.5:1 on `#FFFFFF`) |
| `--text-muted` | `#526075` | Captions, timestamps, inactive labels (5.9:1 on `#FFFFFF`, 5.4:1 on `#F4F6F9`) |
| `--text-inverse` | `#FFFFFF` | Text on `#0B192E` and primary cobalt buttons |
| `--accent-primary` | `#0052CC` | Industrial Cobalt — ONLY brand/CTA colour, focus rings, active nav (7.0:1 with `#FFFFFF`) |
| `--accent-primary-hover` | `#003E99` | Hover state for cobalt CTAs |
| `--status-success` | `#166534` | Status text ONLY (In Stock / Available / Active) on `#DCFCE7` badge bg (6.3:1) |
| `--status-success-bg` | `#DCFCE7` | Light tint background for success status badges |
| `--status-warning` | `#92400E` | Status text ONLY (Low Stock) on `#FEF3C7` badge bg (6.8:1) |
| `--status-warning-bg` | `#FEF3C7` | Light tint background for low-stock status badges |
| `--status-danger` | `#B91C1C` | Status text ONLY (Damaged / Errors) on `#FEE2E2` badge bg (5.9:1) |
| `--status-danger-bg` | `#FEE2E2` | Light tint background for danger/damaged status badges |
| `--border-subtle` | `#E2E8F0` | Hairline card, table, and input borders |
| `--border-strong` | `#CBD5E1` | Active input borders and dividers |

> **Rule:** Green, amber, and red are **status colours only** (in stock, low stock, damaged / validation errors) — never used for CTAs or brand accents. Cobalt `#0052CC` is the sole brand and CTA colour.

### 2.3 Spacing Scale (`8px` Base Grid)
- `--space-1`: `4px` | `--space-2`: `8px` | `--space-3`: `12px` | `--space-4`: `16px`
- `--space-6`: `24px` | `--space-8`: `32px` | `--space-12`: `48px` | `--space-16`: `64px`
- `--space-24`: `96px` | `--space-32`: `128px`
- **Landing Page Rhythm:** `96px–128px` vertical section padding on desktop (`64px` on mobile), `1200px` max-width container.
- **Portal Rhythm:** `16px–24px` grid gaps and card padding, `1440px` fluid max-width workspace.

### 2.4 Hero Style (Landing Page)
- Full-bleed `#0B192E` Motobond ink-navy canvas with subtle architectural grid lines and an original geometric SVG adhesive-roll cross-section motif.
- `12px` uppercase `Inter` (`600`) eyebrow (`PRECISION AUTOMOTIVE ADHESIVE SYSTEMS`), `56px` (`36px` mobile) `Plus Jakarta Sans` headline (`-0.03em` tracking), `18px` lead paragraph in `#CBD5E1`, and dual CTAs (`8px` radius `#0052CC` primary cobalt + `#FFFFFF` ghost outline).
- Bottom 4-card quick-jump strip (inspired by Adobe's hero switcher) linking to **Tape Categories**, **Industries Served**, **Slitting & Capabilities**, and **Direct Portal Access**.

### 2.5 Navigation Style
- **Landing Page:** `72px` sticky header (`rgba(255, 255, 255, 0.94)` with `backdrop-filter: blur(12px)` and `1px solid #E2E8F0` border), custom Motobond geometric mark + wordmark, concise anchor links (`Products`, `Industries`, `Capabilities`, `Contact`), and right-aligned direct entry buttons (`Employee Portal` outline + `Admin Portal` solid `#0052CC`). Collapses to a clean hamburger drawer on mobile (`< 640px`).
- **Portals:** Persistent `240px` left sidebar on desktop (collapsible drawer on mobile) with clear section links (`Inventory`, `Add Stock`, `Cut Tape`, `Stock History`, plus Admin `Dashboard`, `Products`, `Vendors` — with `Low-Stock Alerts` as a filter on Inventory and a panel on the Admin Dashboard, not a separate route). The `56px` top header displays **Motobond Industries**, the distinct portal badge (`Employee Portal` vs `Admin Portal`), and a single **Back to website** link (no cross-portal switcher).

### 2.6 Card & Table Style
- **Landing Cards:** `#FFFFFF` or `#F4F6F9` surfaces, `12px` border-radius, `1px solid #E2E8F0`, `28px` padding, subtle `translateY(-2px)` + `#CBD5E1` border-color transition on hover (zero heavy drop shadows).
- **Portal KPI Cards:** `#FFFFFF` surface, `8px` radius, `1px solid #E2E8F0`, `20px` padding, `12px` uppercase `Inter` (`600`) label, `28px` `Plus Jakarta Sans` bold `tabular-nums` figure, and subtle semantic status indicator.
- **Portal Data Tables:** `#FFFFFF` container with `8px` radius and `1px solid #E2E8F0`; `#F4F6F9` sticky header (`12px` uppercase `Inter` `600`); `44px–48px` row height with `#F4F6F9` hover; `tabular-nums` alignment for roll counts, metres remaining, and prices; inline remaining-length progress bars on individual rolls (`Remaining / Original`); and light-tinted semantic status badges (`In Stock` `#166534` on `#DCFCE7`, `Low Stock` `#92400E` on `#FEF3C7`, `Damaged` `#B91C1C` on `#FEE2E2`). Real `<table>` on desktop, stacked cards on mobile (`< 640px`).

### 2.7 How the Portals Differ from the Landing Page
| Dimension | Company Landing Page (`/`) | Employee & Admin Portals (`/employee/*`, `/admin/*`) |
|---|---|---|
| **Goal** | Brand credibility, product discovery, B2B enquiry | High-speed operational accuracy (receiving, cutting, auditing) |
| **Layout** | Centered `1200px` marketing sections, `96px` vertical rhythm | `240px` sidebar + `56px` top bar, fluid `1440px` workspace |
| **Typography** | Expressive `56px` hero, `36px` section H2s, `18px` leads | Compact `24px` view titles, `14px` UI labels, `tabular-nums` data |
| **Surface** | Alternating `#FFFFFF`, `#F4F6F9`, and `#0B192E` bands | Consistent `#F4F6F9` app canvas with crisp `#FFFFFF` data panels |
| **Controls** | `8px`–`10px` cobalt CTAs, category cards, enquiry form | Instant SKU search, status filters, roll-cutting calculator, modal/inline forms |
| **Footer** | Full `#0B192E` 4-column B2B footer | None (maximizes vertical space for tables and forms) |
