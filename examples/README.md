# Example Agent Scripts

Two minimal scripts that demonstrate the **plug-and-play** contract:

| Script | What it does |
|--------|--------------|
| [`scrape-and-ingest.mjs`](./scrape-and-ingest.mjs) | Acts as a scraper. Pushes a batch of products into Scouter via `POST /api/products/ingest`. |
| [`copy-agent-writeback.mjs`](./copy-agent-writeback.mjs) | Acts as a copywriting agent. Reads a product, generates fake ad copy, posts it as an artifact, then flips the product's handoff status to `Live`. |

Both speak plain JSON over HTTP with the `x-api-key` header — no SDK, no Paperclip required. Drop your real LLM/scraper logic in where the comments say "this is where you'd call your LLM".

## Run

Make sure Scouter is running (`npm run dev`), then:

```bash
# Batch-ingest two mock products
INGEST_API_KEY=dev-local-key-change-me node examples/scrape-and-ingest.mjs

# Simulate a copy agent writing results back to a specific product
INGEST_API_KEY=dev-local-key-change-me \
PRODUCT_ID=<copy-from-dashboard> \
  node examples/copy-agent-writeback.mjs
```

Refresh `/dashboard` — the new products and artifacts appear immediately.
