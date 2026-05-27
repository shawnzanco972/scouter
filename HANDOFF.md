# Scouter — Handoff Doc

You're taking over an in-progress build of **Scouter**, an agentic product-discovery platform for e-commerce. This file is the fastest path to getting productive: read it once, then start.

---

## What Scouter is

A self-hosted Next.js + SQLite app that acts as a **data hub** for AI agents. Scrapers push products in. A human triages them on a dashboard (table + kanban + bulk actions). Approved products get **dispatched** to downstream agents (copywriting, media, landing-page builders), which write their work back as **artifacts** attached to the product.

Agent orchestration itself lives in **Paperclip** (`paperclip.ing`) — bundled in this repo as a zip, run as a co-located process. Scouter and Paperclip talk over HTTP. If Paperclip isn't running, Scouter falls back to user-defined **outbound webhooks** (Zapier/Make/n8n/custom).

The original product spec is in [`docs/project_overview.md`](docs/project_overview.md), [`docs/data_schema.md`](docs/data_schema.md), and [`docs/agent_integration.md`](docs/agent_integration.md). Read those before changing anything substantial.

---

## Architecture in one diagram

```
┌──────────────────────────────┐         ┌─────────────────────────────┐
│   Scouter — :3000            │         │   Paperclip — :3100         │
│   Next.js 16 (App Router)    │ ──HTTP→ │   pnpm workspace            │
│   Prisma 7 + SQLite          │  POST   │   Embedded Postgres         │
│   shadcn/ui + Tailwind v4    │  issue  │   Org chart, agents,        │
│                              │         │   heartbeats, costs         │
│   /dashboard  (table+kanban) │ ←──     │                             │
│   /settings   (webhooks +    │  PATCH  │   Agents call back into     │
│                paperclip)    │ product │   Scouter via /api/products │
└──────────────────────────────┘         └─────────────────────────────┘
```

Scouter is the only thing you must run. Paperclip is optional (the zip is committed; one command unpacks it).

---

## Where the work lives

```
src/
├── app/
│   ├── dashboard/
│   │   ├── page.tsx              ← server component, reads filters from URL
│   │   └── actions.ts            ← all server actions (create/update/delete/sendToAgent/bulk*/artifacts)
│   ├── settings/
│   │   ├── page.tsx              ← Paperclip status + webhook CRUD
│   │   └── actions.ts            ← webhook server actions
│   ├── api/
│   │   ├── products/
│   │   │   ├── route.ts          ← GET list
│   │   │   ├── ingest/route.ts   ← POST (single OR array) — API-key guarded
│   │   │   └── [id]/
│   │   │       ├── route.ts      ← PATCH + DELETE — API-key guarded
│   │   │       └── artifacts/route.ts  ← POST + GET artifacts
│   │   └── ...
│   └── layout.tsx, page.tsx (→ /dashboard redirect)
├── components/
│   ├── products-view.tsx         ← THE client glue: filters + table/kanban + bulk + sheet
│   ├── product-table.tsx         ← table with checkbox column, inline selects, Send to Agent dropdown
│   ├── product-kanban.tsx        ← native HTML5 drag-and-drop kanban
│   ├── product-detail-sheet.tsx  ← right-side edit drawer (also handles "create" mode)
│   ├── product-artifacts.tsx     ← artifacts list + add form inside the sheet
│   ├── product-filters.tsx       ← URL-driven filter bar
│   ├── view-toggle.tsx           ← Table | Kanban switcher (URL-driven)
│   ├── bulk-action-bar.tsx       ← sticky bar when ≥1 row selected
│   ├── agent-activity.tsx        ← server component; reads from Paperclip
│   ├── webhook-list.tsx          ← settings CRUD
│   ├── kpi-cards.tsx             ← dashboard KPI strip
│   └── ui/                       ← shadcn primitives (button, card, sheet, select, etc.)
├── lib/
│   ├── db.ts                     ← Prisma client + better-sqlite3 adapter
│   ├── product-schema.ts         ← Zod schemas: ProductIngest, ProductUpdate, Artifact, Webhook, enums
│   ├── margin.ts                 ← computeNetMargin (retail − cogs − cpa), formatCurrency
│   ├── badges.ts                 ← all color/tone helpers — REUSE these, don't recreate
│   ├── paperclip.ts              ← typed client for Paperclip REST API
│   └── webhooks.ts               ← dispatchWebhook (fallback path)
└── generated/prisma/             ← generated Prisma client (do not edit; `npx prisma generate`)
prisma/
├── schema.prisma                 ← Product, Webhook, Artifact models
├── migrations/                   ← applied migrations
├── seed.ts                       ← `npm run db:seed` populates 5 mock products
└── dev.db                        ← SQLite file (not committed)
scripts/
├── setup-paperclip.mjs           ← idempotent: unzip + pnpm install + db migrate
└── dev-all.mjs                   ← spawn Scouter + Paperclip together with prefixed logs
examples/
├── scrape-and-ingest.mjs         ← demo: batch-ingest products
├── copy-agent-writeback.mjs      ← demo: agent posts artifact + PATCHes status
└── README.md
docs/                             ← original product spec (DO NOT delete)
paperclip-master.zip              ← committed Paperclip source (~17 MB)
paperclip/                        ← extracted by setup script (gitignored)
.env                              ← DATABASE_URL, INGEST_API_KEY, PAPERCLIP_* (not committed)
```

The plan file with everything we built and the reasoning is at
`%USERPROFILE%\.claude\plans\i-want-to-build-radiant-yao.md` on the previous machine.
On the new machine it won't exist — that's fine, this HANDOFF.md is the canonical summary.

---

## Bootstrap on the new machine

```bash
# 1. Install Scouter deps
npm install

# 2. Re-extract Paperclip from the committed zip (optional — only if you want orchestration)
npm run setup:paperclip

# 3. Recreate the .env file (see "Environment variables" below)

# 4. Apply migrations and seed mock data
npx prisma migrate dev          # creates prisma/dev.db
npx prisma generate             # generates src/generated/prisma/
npm run db:seed                 # 5 mock products

# 5. Run
npm run dev                     # Scouter only, http://localhost:3000
# OR
npm run dev:all                 # Scouter + Paperclip together (3000 + 3100)
```

**Heads up:** the previous machine's `npm run dev` script binds port **3001** (likely a local conflict). Check `package.json` — if you see `next dev -p 3001`, change it to `next dev` to use the default port 3000, or keep 3001 if you prefer. Same for `start`.

If you skip step 2, the dashboard still works end-to-end; agent dispatch falls back to webhooks (set them up at `/settings`).

---

## Environment variables (`.env`)

```env
# Required
DATABASE_URL="file:./dev.db"
INGEST_API_KEY="dev-local-key-change-me"     # ← self-chosen, see note below
SCOUTER_BASE_URL="http://localhost:3000"

# Optional — only fill these in AFTER running `npm run setup:paperclip`
# and creating a company + agents inside Paperclip's UI. Skip otherwise.
PAPERCLIP_BASE_URL="http://localhost:3100/api"
PAPERCLIP_COMPANY_ID="<from Paperclip UI>"
PAPERCLIP_API_KEY="<from Paperclip UI>"
PAPERCLIP_AGENT_MAP_JSON='{"Sent_To_Copy_Agent":"copy-agent","Sent_To_Media_Agent":"media-agent","Storefront_Built":"landing-page-agent"}'
```

### About `INGEST_API_KEY`

This is **not** an external API key from any service. It's a string **you pick** to gate Scouter's own API against its own callers. The flow is:

1. You set `INGEST_API_KEY` to any random string (or keep the dev placeholder).
2. Scrapers, agents, and webhook receivers send that same string back in the `x-api-key` header when they call Scouter's mutating routes (`POST /api/products/ingest`, `PATCH /api/products/:id`, `POST /api/products/:id/artifacts`, `DELETE …`).
3. The dashboard UI doesn't use this key — server actions call Prisma directly server-side.

There is **nothing external** to coordinate. Rotate by editing `.env` and restarting `npm run dev`. The dev placeholder `dev-local-key-change-me` works locally; change it before exposing Scouter beyond localhost.

---

## Important conventions

1. **This is Next.js 16, not the Next.js in your training data.** APIs and file conventions have changed. The repo's [`AGENTS.md`](AGENTS.md) says to read `node_modules/next/dist/docs/` before writing new code that touches Next internals.
2. **`params` is a Promise** in route handlers: `{ params }: { params: Promise<{ id: string }> }` — always `await params` first.
3. **Server actions live next to the page** (`src/app/dashboard/actions.ts`, `src/app/settings/actions.ts`). They call `prisma` directly — no HTTP hop. After mutating, `revalidatePath("/dashboard")`.
4. **All enums are stored as strings** in SQLite (the provider doesn't support native enums). Zod schemas in [`src/lib/product-schema.ts`](src/lib/product-schema.ts) enforce the unions at the API boundary.
5. **Net margin is always computed**, never trusted from the client: `computeNetMargin({ retail, cogs, cpa })` in [`src/lib/margin.ts`](src/lib/margin.ts). Recomputed on every PATCH that touches a financial field.
6. **Badge colors live in [`src/lib/badges.ts`](src/lib/badges.ts)** — reuse, don't recreate. New status/strategy/region values need a tone added there.
7. **Prisma 7 uses the driver-adapter pattern**: see [`src/lib/db.ts`](src/lib/db.ts). The generated client outputs to `src/generated/prisma/` (Turbopack can't load .ts files from `node_modules/.prisma`).
8. **Tooltip + Dropdown triggers use `render={…}`** (base-ui-react), not `asChild`. See `product-table.tsx` for examples.

---

## What works today

- **Ingest API** — `POST /api/products/ingest` accepts a single object or array; required fields are `productName`, `category`, `supplierName`, `costOfGoodsSold`, `targetRetailPrice`. Everything else defaults.
- **Dashboard** — KPI strip + filter bar + table view + kanban view + detail sheet + bulk actions. URL-driven filters (`?status=Scaling&region=US_Domestic`).
- **Per-product CRUD** — inline status edits, full edit drawer, delete, create.
- **Bulk actions** — Approve / Reject / Mark Scaling / Send to Agent / Delete on multi-selected rows.
- **Drag-and-drop kanban** — drop a card in a different column → status updates in DB.
- **Send to Agent** — Paperclip-first, webhook-fallback router. Updates `agentHandoffStatus` and (for Paperclip) appends to `paperclipIssueIds`.
- **Artifacts** — agents POST ad copy / images / landing-page URLs; dashboard renders them inline in the detail sheet.
- **Settings page** — Paperclip status (Reachable / Unreachable / Not configured), agent handoff map preview, webhook CRUD with per-handoff routing.
- **Examples** — `examples/scrape-and-ingest.mjs` and `examples/copy-agent-writeback.mjs` show the plug-and-play HTTP contract.

---

## What's NOT done (intentional)

- **Paperclip onboarding** — the zip is there, the script is there, but `npm run setup:paperclip` has never been run on the prior machine. Run it whenever you want orchestration. Until then, `/settings` will show "Paperclip: Not configured" — that's expected.
- **Dashboard auth** — none. Localhost only. Mutating API routes require `INGEST_API_KEY`; the UI doesn't. Add real auth before exposing the URL anywhere public.
- **Multi-user / board users** — single-user assumption.
- **Real-time updates** — Next.js ISR with `revalidate: 15` on the agent-activity panel is the only "live" feature. No SSE/websockets.
- **Hosted file upload for artifacts** — artifacts only accept external URLs (`url:` field) or text (`content:`). No `<input type="file">` yet.
- **Phase 3+ deferred items** — see "Out of Scope" sections in the plan file (if it traveled with you).

---

## Smoke test (5 minutes after install)

```bash
# 1. boot
npm run dev

# 2. in another shell — ingest two products
INGEST_API_KEY=<your-key> \
SCOUTER_URL=http://localhost:3000 \
  node examples/scrape-and-ingest.mjs

# 3. browser
open http://localhost:3000/dashboard
# - See 5 seeded + 2 ingested = 7 products
# - Toggle Kanban view, drag a card across columns
# - Tick 2 row checkboxes, hit Approve in the bulk bar
# - Click a product name → detail sheet → Add artifact → ad_copy → save

# 4. simulate an agent writeback
INGEST_API_KEY=<your-key> \
SCOUTER_URL=http://localhost:3000 \
PRODUCT_ID=<copy-from-dashboard-url-or-api> \
  node examples/copy-agent-writeback.mjs
# Refresh → that product now has an artifact + handoff=Live
```

---

## When you change the schema

```bash
# 1. edit prisma/schema.prisma
# 2. add the migration
npx prisma migrate dev --name <descriptive_name>
# 3. regenerate types (migrate dev usually does this, but run explicitly if not)
npx prisma generate
# 4. if you added a new model used in UI, also update:
#    - src/lib/product-schema.ts (Zod schema)
#    - the relevant server actions + routes
#    - the components that read it
```

---

## Common gotchas

- **`paperclipIssueIds` is a JSON string, not a relation.** SQLite doesn't have arrays; it's stored as a serialized `string[]`. See `sendToAgent` in `actions.ts` for the parse/append/stringify pattern.
- **Currency is a 3-letter ISO 4217 code**, validated by Zod. Default `USD`.
- **The `INGEST_API_KEY` is sent unencrypted** in webhook payloads' `writeback.apiKey` field. That's intentional for localhost dev; for production, wire a proper one-shot token scheme.
- **`/api/products` (GET) is open**, no auth. The dashboard fetches from it as a server component. Don't expose this to the public internet without adding auth first.
- **Prisma 7 + Turbopack quirk:** if you ever see "Unknown module type" on a `.prisma/client/*.ts`, the generator output path is wrong. It should be `src/generated/prisma`, never `node_modules/.prisma/client`.

---

## Open questions / decisions left to make

- Whether to keep `INGEST_API_KEY` as the universal auth or move to per-agent tokens.
- Whether artifacts should support uploaded files (currently URL/text only).
- Whether to surface Paperclip cost data as a Scouter KPI.
- Whether to add a Kanban-view-friendly "Backlog" lane for products with `status=Pending_Review` AND `agentHandoffStatus=Not_Sent`.

None of these block you. Talk to the operator before making schema-changing decisions.
