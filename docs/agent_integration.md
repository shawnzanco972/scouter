# Agent Integration & API Design

Scouter is the **product data hub**. Orchestration (agents, tickets, budgets, scheduling) lives in **Paperclip** (`paperclip.ing`), which Scouter talks to over HTTP. This split means Scouter stays small and focused while Paperclip handles the hard agent-coordination problems (atomic checkout, heartbeats, cost tracking, governance).

## Architecture

```
Scouter (port 3000)  ◄──HTTP──►  Paperclip (port 3100)
  - Products DB                    - Agents, Issues, Costs
  - /api/products/*                - Heartbeats, Routines
```

## Inbound: agents → Scouter

External agents (Paperclip-hosted or otherwise) push and update products via these REST endpoints. All require an `x-api-key` header that matches `INGEST_API_KEY` in `.env`.

### `POST /api/products/ingest`
Create one or more products.
- Body: a single product object **or** an array of them.
- Required fields: `productName`, `category`, `supplierName`, `costOfGoodsSold`, `targetRetailPrice`.
- All other fields default sensibly (see `src/lib/product-schema.ts`).
- `netMarginPotential` is auto-computed if omitted (`retail − cogs − cpa`).
- Returns `201 { created: n, ids: [...] }`.

### `PATCH /api/products/:id`
Update fields on an existing product. Use this from an agent after generating ad copy, media, or a landing page.
```bash
curl -X PATCH http://localhost:3000/api/products/<id> \
  -H "Content-Type: application/json" \
  -H "x-api-key: $INGEST_API_KEY" \
  -d '{"description": "<generated ad copy>", "agentHandoffStatus": "Live"}'
```
- Any subset of `ProductIngestSchema` fields is accepted.
- `netMarginPotential` is recomputed automatically if `targetRetailPrice`, `costOfGoodsSold`, or `estimatedCPA` change.

### `DELETE /api/products/:id`
Remove a product. Returns `{ deleted: id }`.

### `GET /api/products`
List all products. Open (no auth) so the dashboard can read them; do not expose this route publicly.

### `POST /api/products/:id/artifacts`
Append a generated artifact (ad copy, image, video, landing page, tagline) to a product. API-key guarded.
```bash
curl -X POST http://localhost:3000/api/products/<id>/artifacts \
  -H "Content-Type: application/json" \
  -H "x-api-key: $INGEST_API_KEY" \
  -d '{
    "kind": "ad_copy",
    "title": "Hook variant A",
    "content": "This $34 lamp transforms any room into a sunset…",
    "agentSource": "copy-agent"
  }'
```
- `kind` ∈ `ad_copy | image | video | landing_page | tagline | other`
- Must include at least one of `content` (text) or `url` (hosted asset)
- Optional: `title`, `meta` (object), `agentSource` (free-text label)
- Returns `201` with the created artifact

### `GET /api/products/:id/artifacts`
List all artifacts for a product, newest first. Open (no auth).

## Webhook payload (when Scouter falls back to a webhook)

If Paperclip isn't configured for a given handoff status, Scouter POSTs the following JSON to the configured webhook URL:

```json
{
  "event": "Sent_To_Copy_Agent",
  "product": { /* full product record */ },
  "writeback": {
    "productUrl": "http://localhost:3000/api/products/<id>",
    "artifactsUrl": "http://localhost:3000/api/products/<id>/artifacts",
    "apiKey": "<INGEST_API_KEY value>"
  },
  "scouterUrl": "http://localhost:3000",
  "timestamp": "2026-05-26T16:30:00.000Z"
}
```

The receiver uses `writeback.apiKey` in an `x-api-key` header when calling `productUrl` (PATCH) or `artifactsUrl` (POST). Webhooks are managed at `/settings`.

## Outbound: Scouter → Paperclip

When you click **Send to Agent** in the dashboard (or a future automation does), Scouter calls Paperclip's REST API to create an issue assigned to a specific agent. Configure the link in `.env`:

```
PAPERCLIP_BASE_URL="http://localhost:3100/api"
PAPERCLIP_COMPANY_ID="<from Paperclip UI>"
PAPERCLIP_API_KEY="<agent API key from Paperclip UI>"
PAPERCLIP_AGENT_MAP_JSON='{"Sent_To_Copy_Agent":"copy-agent","Sent_To_Media_Agent":"media-agent","Storefront_Built":"landing-page-agent"}'
```

The action (in `src/app/dashboard/actions.ts → sendToAgent`):
1. Looks up the agent shortname for the chosen handoff status.
2. POSTs to `POST {PAPERCLIP_BASE_URL}/companies/{companyId}/issues` with the product JSON in the issue description and a label `scouter:<productId>` for back-linking.
3. Updates the local product: sets `agentHandoffStatus` and appends the new issue ID to `paperclipIssueIds`.

The agent picks up the issue on its next heartbeat, does its work, then writes results back to Scouter via `PATCH /api/products/:id`.

## Round-trip example

1. Scraper agent (Paperclip-hosted, HTTP adapter) finds a product → `POST /api/products/ingest`.
2. You review on `/dashboard`, change status to `Approved_For_Testing` via the inline dropdown.
3. Click **Send to Agent → Send to Copy Agent**. Scouter creates a Paperclip issue assigned to `copy-agent` with the product JSON.
4. Paperclip wakes `copy-agent`. It generates ad copy and calls `PATCH /api/products/<id>` with `{ description: <copy>, agentHandoffStatus: "Live" }`.
5. The dashboard reflects the new copy and `Live` status. The Agent Activity panel inside the detail sheet shows the issue history.
