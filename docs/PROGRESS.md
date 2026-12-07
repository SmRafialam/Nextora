# Nestora — implementation progress

Status key: ✅ done and verified · 🟡 in progress · ⬜ not started · ⛔ blocked (reason given)

## Phase 1 — Project audit ✅
Source design: `../nestora-site/` (12 static pages + `assets/`). Its runtime renders each page template with React 18, so every page already reads as a React component tree.

| Design piece | Interactions in the design | Next.js component |
|---|---|---|
| Announcement bar | — | `layout/Footer.tsx → AnnouncementBar` |
| Sticky header, wordmark | hover underline, mega menu (hover/click), search overlay with live results, mobile sheet, wishlist and bag counts | `layout/Header.tsx` |
| Hero | masked text reveal, CSS scene, scroll parallax (`animation-timeline`), scroll cue, quick-view chip | `home/Hero.tsx`, `home/QuickViewChip.tsx` |
| Shop by space | uneven grid, hover zoom, label lift, arrow reveal | `home/CategoryGrid.tsx` |
| Best sellers | swatches recolour the art, heart pop, quick view, add to bag, hover image swap | `shop/ProductCard.tsx` |
| Shop the Room | pulsing hotspots, floating card, add all | `home/ShopTheRoom.tsx` |
| Editorial | scroll reveal | `home/Editorial.tsx` |
| New arrivals | translate carousel, counter, progress bar | `home/NewArrivals.tsx`, `shop/ProductCard.tsx → ArrivalCard` |
| Journal gallery | uneven grid, slow zoom | `home/Inspiration.tsx` |
| Newsletter | validation, success state | `home/Newsletter.tsx` |
| Footer | big wordmark | `layout/Footer.tsx` |
| Bag drawer, quick view, toast | slide-in, ESC to close, scroll lock | `shop/Overlays.tsx` |
| Product illustration | 8 kinds, recolourable | `ProductArt.tsx` |

All motion is CSS (keyframes plus `animation-timeline` for scroll effects). GSAP isn't needed: nothing in the design depends on it, so adding it would only add bundle weight. Reduced motion is respected globally.

**Migration rules:** class names, tokens and keyframes are copied 1:1 into `src/app/globals.css`. Fonts load through `next/font` (Fraunces, Manrope). No shadcn defaults.

## Phase 2 — React / Next.js migration ✅ (all designed pages ported)
- ✅ App scaffold: Next.js 15 App Router, TypeScript, Tailwind v4, Zustand, Zod
- ✅ Design system ported (`globals.css`)
- ✅ Layout: header, mega menu, search, mobile menu, footer, bag drawer, quick view, toast
- ✅ Homepage: all 8 sections, checked in Chrome (desktop) and at 360px (no horizontal overflow)
- ✅ /shop, /shop/[category], /collections, /collections/[slug], /search: sticky toolbar, filter drawer (price band, colour family, new, sale), sort, 3/4-column density, empty state. Filters live in the URL, so every filtered view can be shared and server-rendered. Checked in Chrome, and at 360px with no overflow.
- ✅ /product/[slug]: 4-view gallery, colour, quantity, add to bag, wishlist, Dhaka/outside delivery estimate, details sections, "Complete the look", sticky add-to-bag bar on phones, Product and BreadcrumbList JSON-LD, canonical URLs. Checked in Chrome.
- ✅ /wishlist: saved pieces, remove, move to bag, move all, share (sends product links), "You may also love". Checked in Chrome.
- ✅ /cart: free-delivery progress, quantity, save for later, remove with Undo, promo code, order summary. Checked in Chrome.
- 🟡 /checkout: the 3-step design (contact and address with validation, delivery options, payment) is built and checked. **Placing an order is not switched on yet**: the button explains that nothing was placed or sent. Real orders arrive in Phase 6.
- 🟡 /order-confirmation/[orderId]: design built. Only `/order-confirmation/sample` exists (labelled as a sample); every other id returns 404 until Phase 6 loads real orders.
- 🟡 /login, /register: split-screen design, tabs (switch the URL), validation, show/hide password, strength hint, forgot-password view. **Submitting does nothing yet** and says so; accounts arrive in Phase 5.
- 🟡 /account, /account/orders, /account/orders/[id], /account/addresses, /account/profile: full design, clearly labelled **"Preview with sample data"**. Address and profile edits are not saved. "Buy again" adds the pieces to the real bag. Phase 5 swaps the sample data for the signed-in customer and protects these routes.
- ✅ /about: hero, beliefs, 4-step process (selectable), materials, showroom call to action.
- 🟡 /contact: topic pills (also `?topic=visit` from the About page), order-number and visit fields, validation, FAQ with FAQPage JSON-LD. **Messages are not sent yet** (needs an email provider); the success screen says so.
- ✅ /shipping-policy, /return-policy, /privacy-policy, /terms: no design existed, so they reuse the design's type, pills and accents (`components/PolicyPage.tsx`). ⚠️ The wording is a draft based on the delivery/returns facts already on the site; the owner must review it (and have privacy/terms checked legally) before launch.

All of the above checked in Chrome and at 360px with no horizontal overflow.

**Needs your input before launch:**
- Showroom address, phone and email are still the design's placeholders, in one file: `src/lib/site.ts`.
- Policy wording (see above).
- The bag's trust line says "bKash · Nagad · Cards · Cash on delivery"; only Cash on Delivery works until Phase 6. The Contact FAQ already says the others are coming.

**Fixes made during migration (no visual change on desktop):**
- Shop the Room on phones: `aspect-ratio: 16/9` plus `min-height` forced it to 746px wide and cut off the right-hand hotspots. Phones now use a fixed 460px height.
- `<body suppressHydrationWarning>`: browser extensions (Grammarly) inject attributes that caused a false hydration warning.

**Design changes (with reasons):**
- Checkout payment: the design's inline card-number fields are removed. Card payments will go through SSLCommerz's hosted page, so the site never handles card numbers (PCI scope). bKash, Nagad and card are shown but disabled until their sandbox credentials are configured; Cash on Delivery is the only selectable method.
- Wishlist "Share list" shares the product links, because the list itself is stored only in this browser until accounts sync it.

**Structure:** storefront routes live in the `src/app/(store)` route group (announcement bar, header, footer). `/checkout` has the design's minimal header and no footer; `/order-confirmation` has its own header plus the footer.

**Pricing rules** (`src/lib/pricing.ts`): free Dhaka standard delivery from ৳ 15,000 (otherwise ৳ 600), Express ৳ 1,200, outside Dhaka ৳ 1,500, coupon NESTORA10 = 10%. Phase 6 recomputes all totals on the server from these rules; the browser's totals are display only.

**Temporary:** Coupons are a hard-coded list until Phase 8.

## Phase 3 — Storefront functionality ⬜
## Phase 4 — Database and backend 🟡
- ✅ Schema (`prisma/schema.prisma`): categories, products, colour **variants with SKU, price and stock**, collections, users (roles), addresses, carts (user or guest token), wishlists, coupons, orders (unique `idempotencyKey`, price snapshots per line, status history), payments (unique provider reference), refunds, reviews (one per customer per product, moderation status), newsletter, audit log. Money is integer **paisa** everywhere.
- ✅ Seed (`npm run db:seed`): the 16 pieces, 8 categories, 4 collections and the NESTORA10 coupon from the design. Re-running never overwrites stock. Seed stock is a placeholder (6 for furniture ≥ ৳ 20,000, 24 otherwise) until real figures are entered in the admin.
- ✅ Storefront reads come from PostgreSQL (`src/server/catalog.ts`): home, shop, categories, filters, search, collections, product pages, related products. Filters (category, price band, colour family, new, sale, search) run as database queries. Product JSON-LD now reports real stock.
- ✅ Client components (bag, quick view, header search, wishlist, checkout summary) read the same catalogue through `CatalogProvider`, loaded once by the root layout.
- ✅ Local database: `docker-compose.yml` (PostgreSQL 16, bound to 127.0.0.1 only). Credentials live in `.env` (git-ignored); `.env.example` shows the shape.
- ✅ Verified: database running in Docker, migration `init` applied, seed loaded (8 categories, 16 products, 36 variants, 4 collections, 1 coupon); every storefront route returns 200, filters give the same results as before, bag and product JSON-LD checked in Chrome.
- ⬜ Server cart, server wishlist and server-side coupon checks: Phase 5/6, once customers can sign in.

**Run locally:** `npm run db:up` → `npx prisma migrate dev` → `npm run db:seed` → `npm run dev`.

## Phase 5 — Authentication ✅
- ✅ Auth.js v5, email + password (bcrypt, cost 12), JWT session in an httpOnly cookie (Secure on HTTPS). `/account/*` is guarded by middleware and again on the server; `/admin/*` requires the ADMIN role (admin UI is Phase 7).
- ✅ Register, sign in, sign out, "next" redirect back to the page you came from (same-site paths only).
- ✅ Forgot / reset password: one-time link (only a SHA-256 hash stored), expires in 1 hour, can't be reused. Resetting signs out every other session (`sessionVersion`). Same answer whether or not the email exists.
- ✅ Email verification: 24-hour link; confirming needs a button press, so email scanners can't use it up. Banner with "Resend link" until confirmed.
- ⛔ **Email sending is not configured.** Without `SMTP_*` in `.env`, links are printed to the dev-server console in development and no email is sent in production (reset then tells customers to contact you). Add SMTP details to switch it on.
- ✅ Rate limits: register 5/15 min per IP, sign-in 8/15 min per IP + email, reset 5/15 min, resend 3/hour. Per server process only; Redis in Phase 10.
- ✅ Account pages use real data: profile (name, mobile, preferences, newsletter opt-in), up to 10 addresses with all 64 districts and a default, orders and order detail (only your own orders; empty until Phase 6 creates them).
- ✅ Bag and wishlist saved to the account: guest items merge in once on first sign-in, every change is saved, quantities are capped at stock on the server, and signing out clears the bag on that device.
- ✅ Checked in Chrome: validation errors, register → account, guest bag merged, email confirmation, sign out clears bag, wrong password message, sign in restores bag and returns to the requested page, profile and addresses persist, password reset and link reuse rejected. No horizontal scroll at 360px.
- Not checked in a browser: that a reset signs out a *second* device (covered by the `sessionVersion` check in `src/auth.ts`).

## Phase 6 — Checkout and orders ⬜
Cash on Delivery will be fully working. SSLCommerz, bKash and Nagad are ⛔ until sandbox credentials are provided; they will be modular providers, and nothing will be marked paid without server-side verification.
## Phase 7 — Admin dashboard ⬜
## Phase 8 — Reviews, coupons, newsletter, SEO ⬜
## Phase 9 — Testing and optimisation ⬜
## Phase 10 — Production preparation ⬜

## Smart home line-up and "Glow" 3D gallery (homepage)
- ✅ New **Smart Home** category (now the big tile on the homepage grid) with 8 products: Lumo motion night light, Arc motion stair light, Halo smart lamp, Orbit colour bulb, Ribbon LED strip, Hum smart speaker, Pulse smart plug, Sense motion sensor; collection "Light that finds you". ⚠️ Prices, specs and copy are placeholders to replace with the real product data (`prisma/seed-data.ts`, or the admin later).
- ✅ Homepage opens with a dark, full-screen 3D gallery (`src/components/home/glow/`), inspired by the motionsites "lamp shop" reference but built for Nestora's own products: five glowing products modelled in Three.js (no photos or videos needed), real-time bloom and shadows, endless row you drag (with inertia), sideways-scroll or move with ← →. Clicking a piece plays the reveal: one full 360° turn, the row fades, a dark plaster room with an arched niche fades in, the piece glides onto an oak plinth, then its name and a frosted product card (finish, price, Add to bag, Details) appear. In the product view the room drifts away from the cursor. Close / Esc plays it back.
- Vertical scrolling still scrolls the page (the gallery does not trap it). Reduced motion: no spin or parallax. No WebGL: a simple text list of the products.
- Checked by rendering in headless Chrome at 1440×1000 and 390×844: row, reveal, product card and close. The previous 3D scroll hero (`hero3d/`, commit 05b9b3e) is no longer on the homepage; its files are kept.

## Speed, three new lights and rendered product images
- ✅ **Faster gallery:** draws only when something moves (row, reveal, cursor parallax) instead of every frame; products have no lights of their own (glow is emissive + bloom, one shared light in the reveal); shadows only in the reveal room; capped pixel ratio with automatic resolution drop on slow devices; hover hit-testing throttled.
- ✅ **Faster pages:** catalogue reads are cached for 5 minutes (tag `catalog`). After re-seeding, changes can take up to 5 minutes to appear (or restart the server).
- ✅ Development mode (`npm run dev`) is slow by design (it compiles pages on demand). Judge speed on the production build: `npm run build` then `npm start` — pages respond in about 0.02–0.09 s locally.
- ✅ **New lights:** Ember rechargeable lantern, Dune sunset lamp, Nova globe lamp (placeholder prices/specs). The gallery row now shows eight glowing pieces.
- ✅ **Rendered product images:** every product and colour (58 images, `public/renders`) is rendered from 3D models (`src/lib/three/models.ts`) in a soft warm studio light with natural shadows, and used across the shop, product pages, bag, checkout, wishlist, orders, categories, collections and editorial sections (served through Next.js image optimisation, about 7 KB per card image). The line drawings remain as a fallback.
- To re-render after changing a model or adding a product: run `npm run dev`, then `node scripts/render-products.mjs` (or `node scripts/render-products.mjs <productId>`). `/studio` exists only in development.
- These are CG renders, not photographs: replace with real product photos before launch where possible.

## Real product photography (placeholders)
- ✅ Every product now shows a real, styled photo from Unsplash (free for commercial use under the Unsplash License), chosen for a warm, calm, natural-light look: shop and category grids, product pages, bag, checkout, wishlist, orders, category tiles (with a soft gradient for readable labels), collections and homepage sections. Photos fill their frames edge to edge and are resized by Next.js (AVIF/WebP).
- ⚠️ They show similar pieces, **not your actual products**: replace them with real photos of your own products before selling. Mapping: `PHOTOS` in `src/lib/catalog.ts`; sources: `docs/photo-credits.md`. One photo per product (colour swatches don't change the photo).
- The 3D renders stay as a fallback for any product without a photo; the homepage 3D gallery is unchanged.

## Real photos in every section; broader 3D gallery
- ✅ Section photos (Unsplash, free licence) replace the drawn scenes: Shop the Room (markers pinned to the sofa, armchair, lamp and vase at any screen size), Our Philosophy, the Journal grid, the About hero and material close-ups (oak, linen, stoneware, rattan), and the sign-in panel. Sources: `docs/photo-credits.md`.
- ✅ The homepage 3D gallery now mixes lights with decor and smart devices (Halo lamp, Mira vase, Hum speaker, olive tree, Ember lantern, Orla armchair, Nova lamp, Sense sensor, Tala vase, Lumo light), each shown at a similar height; headline "A calmer, smarter home."

## How to run
```
npm install
npm run dev   # http://localhost:3000
```
