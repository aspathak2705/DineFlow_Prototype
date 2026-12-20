# TableFlow Pilot Prototype 0.1 — Project Status

## Status: COMPLETE & VERIFIED (Build + API Workflow Smoke Test)

## Architecture Decisions
- **Stack**: Next.js 15.5 App Router, React 19, TypeScript, Tailwind CSS v4, `lucide-react`, `qrcode.react`.
- **Fonts**: `Anton` (display, uppercase, condensed) + `DM Sans` (body, `tabular-nums`) via `next/font/google`.
- **Shared State**: Single JSON file store (`data/tableflow-store.json`) with atomic write-and-rename, async write queue mutex, seeded fallback, and `2.5s` client polling (pauses when tab hidden). Zero external credentials required; syncs across tabs and devices on same local Wi-Fi network.
- **Money**: Integer paise internally, formatted INR externally.
- **Design Tokens**: Oat Milk Foam `#FEF3C4`, Burnt Orange Espresso `#EA662C`, Dark Roast Green `#26422A`, Cocoa Bean `#42302D`.

## Completed
- Design system (`src/app/layout.tsx`, `src/app/globals.css`) with reduced-motion support.
- Core types, INR/time formatting, seeded **The Daily Roast** (6 tables, 6 categories, 14 menu items, 2 sample orders).
- Atomic JSON store + API routes: `/api/state`, `/api/orders`, `/api/orders/[id]`, `/api/restaurant`, `/api/menu`, `/api/reset`.
- Shared neo-brutalist primitives: `Button`, `StatusBadge`, `DietaryMark`, `TagPill`, `FoodImage` (with graceful fallback), `Modal` (sheet/dialog), `useTableFlow`.
- `/demo` launch hub (`/` redirects here) with live scannable QR code, table switcher (`T01`–`T06`), editable LAN IP host URL, reset button.
- `/menu/[restaurantSlug]/table/[tableCode]` mobile-first customer QR menu, modifiers sheet, cart drawer, duplicate-submit guard, live order tracker (`localStorage`-persisted order IDs per table).
- `/manager` operations dashboard (`DEMO ACCESS`): overview KPIs, order queue (accept/reject with reason/prep/ready/served), table occupancy grid, restaurant profile + category visibility + item availability & INR price editing.
- `/kitchen` high-contrast KDS (`DEMO ACCESS`): 3-column ticket board (`New`, `Preparing`, `Ready`) with mobile tab fallback, live 1s elapsed prep timers, role-scoped actions.

## Verification Passed
- `npm run typecheck` (`tsc --noEmit`): exited 0.
- `npm run build`: exited 0 (`First Load JS` shared `103 kB`; pages `112–119 kB`).
- Bounded API smoke test against `next start`: all 4 routes HTTP 200, order creation & exact paise total (`69000`), idempotent duplicate guard, kitchen transitions, role boundary `409`, manager `served`, unavailable item `409`, reset clean.
- Senior code review fixes verified:
  - `src/lib/store.ts`: `ENOENT`-only seeding + `lastKnownGood` fallback prevents transient read/parse races from wiping live orders.
  - `src/app/api/orders/route.ts`: deduplicates `modifierIds` (`24000` paise, no double charge) + validates `restaurantSlug` (`404`).
  - `src/hooks/useTableFlow.ts`: queues immediate follow-up refresh when `refresh()` called mid-poll.
  - Mobile polish: `min-h-[44px]` / `h-11 w-11` touch targets across category chips, manager filters, and cart qty/remove controls; `top-[63px]` sticky category rail; sold-out guard inside cart drawer; fresh `clientRequestId` on cart edit.
  - Disk persistence across full server restart (`PERSIST_ORDER=True`, `PERSIST_HOURS=7:30 AM - 10:30 PM`).
  - Reject reason validation (`400` empty, persisted when provided).
  - Concurrent HTTP writes (`3` parallel `POST /api/orders` -> `#TF-103`, `#TF-104`, `#TF-105`, `0` lost writes).
  - Static Tailwind mobile audit: zero `w-screen`, zero fixed `min-w-[300+]` overflow traps.

## Known Limitations
- Single-process local JSON store (not for serverless multi-instance deployment; swap `src/lib/store.ts` to Supabase/Postgres for cloud hosting).
- Automated headless/physical-device visual screenshot QA (`375px` / `1280px`) not run in this session.
- Payment is demo/unpaid only.
