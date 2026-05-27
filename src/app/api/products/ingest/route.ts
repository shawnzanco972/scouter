import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { IngestPayload, ProductIngestInput } from "@/lib/product-schema";
import { computeNetMargin } from "@/lib/margin";

export const runtime = "nodejs";

function unauthorized() {
  return NextResponse.json({ error: "unauthorized" }, { status: 401 });
}

export async function POST(req: NextRequest) {
  const expectedKey = process.env.INGEST_API_KEY;
  if (!expectedKey) {
    return NextResponse.json(
      { error: "server misconfigured: INGEST_API_KEY not set" },
      { status: 500 },
    );
  }
  const presented = req.headers.get("x-api-key");
  if (presented !== expectedKey) return unauthorized();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const parsed = IngestPayload.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation failed", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const rows: ProductIngestInput[] = Array.isArray(parsed.data)
    ? parsed.data
    : [parsed.data];

  const created = await Promise.all(
    rows.map((row) =>
      prisma.product.create({
        data: {
          ...row,
          netMarginPotential:
            row.netMarginPotential ??
            computeNetMargin({
              targetRetailPrice: row.targetRetailPrice,
              costOfGoodsSold: row.costOfGoodsSold,
              estimatedCPA: row.estimatedCPA,
            }),
        },
        select: { id: true },
      }),
    ),
  );

  return NextResponse.json(
    { created: created.length, ids: created.map((c) => c.id) },
    { status: 201 },
  );
}
