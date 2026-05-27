#!/usr/bin/env node
/**
 * Example "copy agent" callback — simulates what a real agent does after a
 * webhook fires. It:
 *   1. Reads the product (you'd skip this if the webhook already gave you the JSON)
 *   2. "Generates" ad copy (this is where you'd call your LLM)
 *   3. POSTs the result as an artifact
 *   4. PATCHes the product's agentHandoffStatus to "Live"
 *
 * Run:
 *   SCOUTER_URL=http://localhost:3000 \
 *   INGEST_API_KEY=dev-local-key-change-me \
 *   PRODUCT_ID=<id-from-dashboard> \
 *   node examples/copy-agent-writeback.mjs
 */

const SCOUTER_URL = process.env.SCOUTER_URL ?? "http://localhost:3000";
const API_KEY = process.env.INGEST_API_KEY ?? "dev-local-key-change-me";
const PRODUCT_ID = process.env.PRODUCT_ID;

if (!PRODUCT_ID) {
  console.error("PRODUCT_ID env var required");
  process.exit(1);
}

const HEADERS = {
  "Content-Type": "application/json",
  "x-api-key": API_KEY,
};

async function main() {
  // 1. Fetch the product
  const productRes = await fetch(`${SCOUTER_URL}/api/products`);
  const all = await productRes.json();
  const product = all.products.find((p) => p.id === PRODUCT_ID);
  if (!product) {
    console.error(`Product ${PRODUCT_ID} not found`);
    process.exit(1);
  }
  console.log(`→ Generating copy for "${product.productName}"`);

  // 2. "Generate" ad copy (replace with your LLM call)
  const adCopy = [
    `${product.productName.toUpperCase()} — finally, the upgrade you didn't know you needed.`,
    "",
    `Built for ${product.category.toLowerCase()} buyers who refuse to compromise.`,
    `→ Ships in ${product.shippingTimeDays} days from ${product.supplierRegion.replace("_", " ")}`,
    `→ Only ${product.currency} ${product.targetRetailPrice.toFixed(2)}`,
  ].join("\n");

  // 3. POST the artifact
  const artifactRes = await fetch(
    `${SCOUTER_URL}/api/products/${PRODUCT_ID}/artifacts`,
    {
      method: "POST",
      headers: HEADERS,
      body: JSON.stringify({
        kind: "ad_copy",
        title: "Hook variant A",
        content: adCopy,
        agentSource: "copy-agent (example script)",
      }),
    },
  );
  if (!artifactRes.ok) {
    console.error("✗ artifact post failed", await artifactRes.text());
    process.exit(1);
  }
  const artifact = await artifactRes.json();
  console.log(`✓ artifact created: ${artifact.id}`);

  // 4. PATCH the product status
  const patchRes = await fetch(`${SCOUTER_URL}/api/products/${PRODUCT_ID}`, {
    method: "PATCH",
    headers: HEADERS,
    body: JSON.stringify({ agentHandoffStatus: "Live" }),
  });
  if (!patchRes.ok) {
    console.error("✗ patch failed", await patchRes.text());
    process.exit(1);
  }
  console.log(`✓ ${product.productName} → handoff status: Live`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
