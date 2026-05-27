# Scouter

An agentic product discovery platform for e-commerce. Scouter is the **data hub** (products, margins, supplier intel, generated artifacts); **Paperclip** (bundled in this repo) is the **agent control plane** (org chart, heartbeats, costs, governance).

```
Scouter (:3000)  ◄──HTTP──►  Paperclip (:3100)
  Next.js + SQLite             pnpm workspace + Postgres
```

## Quickstart

```bash
# 1. Install Scouter deps
npm install

# 2. Bundle Paperclip from the committed zip (one-time)
npm run setup:paperclip

# 3. Apply Scouter DB migrations & seed sample data
npx prisma migrate dev
npm run db:seed

# 4. Start both servers
npm run dev:all
```

- **Scouter dashboard:** http://localhost:3000/dashboard
- **Paperclip UI:**       http://localhost:3100

Then in Paperclip, create the `Scouter Operations` company + your agents (copy-agent, media-agent, landing-page-agent), and paste the resulting credentials into Scouter's `.env`:

```env
PAPERCLIP_BASE_URL="http://localhost:3100/api"
PAPERCLIP_COMPANY_ID="<from Paperclip UI>"
PAPERCLIP_API_KEY="<from Paperclip UI>"
PAPERCLIP_AGENT_MAP_JSON='{"Sent_To_Copy_Agent":"copy-agent","Sent_To_Media_Agent":"media-agent","Storefront_Built":"landing-page-agent"}'
```

Confirm the wire-up at http://localhost:3000/settings — the orchestrator card should read **Reachable**.

## What's in here

| Path | Purpose |
|------|---------|
| `src/`                  | Scouter Next.js app (App Router, Tailwind, shadcn/ui) |
| `prisma/`               | SQLite schema, migrations, seed |
| `docs/`                 | Product spec + agent integration contract |
| `paperclip-master.zip`  | Committed Paperclip source — extracted by `setup:paperclip` |
| `paperclip/`            | Extracted Paperclip workspace *(gitignored)* |
| `scripts/`              | Cross-process helpers (`setup-paperclip.mjs`, `dev-all.mjs`) |

## Without Paperclip

You don't *have* to run Paperclip. Without it, configure **outbound webhooks** in `/settings` for each handoff status (e.g. point `Sent_To_Copy_Agent` at Make.com / Zapier / your own endpoint). Scouter prefers Paperclip when configured and falls back to the webhook otherwise.

Webhook receivers get the product JSON, a one-shot `writebackUrl`, and the `INGEST_API_KEY` so they can `PATCH` results back to Scouter and `POST` artifacts. See `docs/agent_integration.md`.

## Useful scripts

```bash
npm run dev          # Scouter only
npm run dev:all      # Scouter + Paperclip
npm run db:studio    # Prisma Studio
npm run db:seed      # reseed mock products
```
