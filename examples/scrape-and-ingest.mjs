#!/usr/bin/env node
/**
 * Example "scraper agent" — pushes a batch of mock products into Scouter via
 * POST /api/products/ingest. Replace the `MOCK_PRODUCTS` array with the output
 * of your actual scraper (Firecrawl, Apify, Python BeautifulSoup, etc).
 *
 * Run:
 *   SCOUTER_URL=http://localhost:3000 \
 *   INGEST_API_KEY=dev-local-key-change-me \
 *   node examples/scrape-and-ingest.mjs
 */

const SCOUTER_URL = process.env.SCOUTER_URL ?? "http://localhost:3000";
const API_KEY = process.env.INGEST_API_KEY ?? "dev-local-key-change-me";

const MOCK_PRODUCTS = [
  {
    productName: "Foldable LED Desk Lamp",
    category: "Home Office",
    description: "USB-powered, 3-tone color temp, viral on TikTok last week.",
    sourcingStrategy: "Fast_Dropship",
    supplierName: "Yiwu Brightline",
    supplierUrl: "https://example.com/brightline",
    supplierRegion: "CN_Overseas",
    packagingType: "Neutral_Outer_Packaging",
    packagingDetails: "Plain box, 25x10x5cm",
    unitWeightGrams: 320,
    moqThreshold: 0,
    shippingTimeDays: 11,
    costOfGoodsSold: 5.2,
    targetRetailPrice: 27.99,
    estimatedCPA: 7.5,
    competitorCount: 22,
    seasonality: "Evergreen",
    currency: "USD",
  },
  {
    productName: "Ceramic Pet Water Fountain",
    category: "Pet",
    description: "3L circulating fountain. Trending in pet communities.",
    sourcingStrategy: "MOQ_Required",
    supplierName: "Foshan Petsmart Mfg",
    supplierUrl: "https://example.com/petsmart-mfg",
    supplierRegion: "CN_Overseas",
    packagingType: "Custom_Branded",
    packagingDetails: "Custom retail box at 300+ MOQ",
    unitWeightGrams: 1800,
    moqThreshold: 300,
    shippingTimeDays: 25,
    costOfGoodsSold: 12.0,
    targetRetailPrice: 49.99,
    estimatedCPA: 10.5,
    competitorCount: 9,
    seasonality: "Evergreen",
    currency: "USD",
  },
];

async function main() {
  console.log(`→ POST ${SCOUTER_URL}/api/products/ingest (${MOCK_PRODUCTS.length} products)`);
  const res = await fetch(`${SCOUTER_URL}/api/products/ingest`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": API_KEY,
    },
    body: JSON.stringify(MOCK_PRODUCTS),
  });
  const body = await res.json();
  if (!res.ok) {
    console.error(`✗ ${res.status}`, body);
    process.exit(1);
  }
  console.log(`✓ created ${body.created} products`);
  for (const id of body.ids) console.log(`  - ${id}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
